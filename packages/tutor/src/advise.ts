import { type Card, type PlayerAction, type Schlag, type Trumpf } from '@schafkopf/core';
import {
  type Outcomes,
  createNormalBot,
  evaluateAnsage,
  evaluatePlaying,
  playCard,
  seatOf,
} from '@schafkopf/bots';
import { ruleHits, seenCards } from './rules';
import type {
  Advice,
  AskKind,
  Importance,
  OptionValue,
  Review,
  TutorInput,
  TutorOption,
  TutorOptions,
} from './types';

/**
 * Schwellen in erwarteten Punkten (eine Runde zählt 2 und mehr). Begründung in
 * docs/STRATEGIEN-WATTEN.md, „Didaktik“: Bei einer Runde um 2 entsprechen 0,2 Punkte etwa
 * 5 Prozentpunkten Gewinnchance, 0,5 Punkte etwa 12.
 */
export const THRESHOLDS = {
  /** Unterschiede darunter gelten als Gleichstand; dann entscheidet die Faustregel. */
  tie: 0.15,
  /** Verlust bis hier: „gut“. */
  good: 0.2,
  /** Verlust ab hier: „Fehler“ – nur dann spricht der Trainer es von selbst an. */
  mistake: 0.5,
  /** Einsatz ab hier: Wichtigkeit „mittel“. */
  medium: 0.4,
  /** Einsatz ab hier: Wichtigkeit „hoch“ – der Automatikmodus meldet sich. */
  high: 0.8,
} as const;

/** Ein Unterschied zählt erst ab so vielen Standardfehlern (gepaart über dieselben Verteilungen). */
export const SIGNIFICANCE = 2;

/** Verteilungen je Frage; im Browser begrenzt zusätzlich ein Zeitbudget. */
export const TUTOR_SAMPLES = 160;

export function optionKey(o: TutorOption): string {
  switch (o.type) {
    case 'schlag':
      return `schlag:${o.rank}`;
    case 'trumpf':
      return `trumpf:${o.suit}`;
    case 'card':
      return `card:${o.card}`;
    case 'respond':
      return `respond:${o.accept ? (o.raise ? 'raise' : 'yes') : 'no'}`;
    case 'bieten':
      return `bieten:${o.bid ? 'ja' : 'nein'}`;
    default:
      return o.type;
  }
}

const same = (a: TutorOption, b: TutorOption) => optionKey(a) === optionKey(b);

/** Welche Frage stellt sich dem Menschen gerade von selbst (für den Automatikmodus)? */
export function currentAsk({ view, seat }: TutorInput): AskKind | null {
  const actions = view.legalActions;
  if (view.question?.to.includes(seat) && actions.some((a) => a.type === 'respond')) {
    return 'respond';
  }
  if (actions.some((a) => a.type === 'schlag')) return 'schlag';
  if (actions.some((a) => a.type === 'trumpf')) return 'trumpf';
  if (actions.filter((a) => a.type === 'play').length > 1) return 'card';
  return null;
}

/** Die Möglichkeiten zur Frage, aus `legalActions`. */
function optionsFor({ view }: TutorInput, ask: AskKind): TutorOption[] {
  const actions = view.legalActions;
  switch (ask) {
    case 'schlag':
      return actions.flatMap((a) =>
        a.type === 'schlag' ? [{ type: 'schlag', rank: a.rank } as const] : [],
      );
    case 'trumpf':
      return actions.flatMap((a) =>
        a.type === 'trumpf' ? [{ type: 'trumpf', suit: a.suit } as const] : [],
      );
    case 'card':
      return actions.flatMap((a) =>
        a.type === 'play' ? [{ type: 'card', card: a.card } as const] : [],
      );
    case 'respond':
      return actions.flatMap((a) =>
        a.type === 'respond'
          ? [
              a.raise
                ? { type: 'respond', accept: a.accept, raise: true }
                : { type: 'respond', accept: a.accept },
            ]
          : [],
      ) as TutorOption[];
    case 'bieten':
      return actions.some((a) => a.type === 'bieten')
        ? [
            { type: 'bieten', bid: true },
            { type: 'bieten', bid: false },
          ]
        : [];
  }
}

/** Was „Normal“ hier täte – die Bauchentscheidung, für die Wichtigkeit. */
function gutFeeling(input: TutorInput, ask: AskKind): TutorOption | null {
  const a: PlayerAction = createNormalBot(1).decide(input.view, input.rules);
  switch (a.type) {
    case 'schlag':
      return ask === 'schlag' ? { type: 'schlag', rank: a.rank } : null;
    case 'trumpf':
      return ask === 'trumpf' ? { type: 'trumpf', suit: a.suit } : null;
    case 'play':
      return ask === 'card'
        ? { type: 'card', card: a.card }
        : ask === 'bieten'
          ? { type: 'bieten', bid: false }
          : null;
    case 'respond':
      return a.raise
        ? { type: 'respond', accept: a.accept, raise: true }
        : { type: 'respond', accept: a.accept };
    case 'bieten':
      return ask === 'bieten' ? { type: 'bieten', bid: true } : null;
    default:
      return null;
  }
}

/** Je Möglichkeit und Verteilung die Punkte für die eigene Partei; `null` = nicht gerechnet. */
function pointsTable(
  input: TutorInput,
  ask: AskKind,
  options: TutorOption[],
  o: TutorOptions,
): number[][] | null {
  const { view, rules, seat, history } = input;
  const evalOpts = {
    seed: o.seed ?? 1,
    samples: o.samples ?? TUTOR_SAMPLES,
    ...(o.now && o.budgetMs ? { now: o.now, budgetMs: o.budgetMs } : {}),
  };
  const value = view.bidding.value;
  const toPoints = (wins: boolean[], v: number) => wins.map((w) => (w ? v : -v));

  if (ask === 'schlag' || ask === 'trumpf') {
    const values = options.map((opt) =>
      opt.type === 'schlag' ? opt.rank : (opt as { suit: Trumpf }).suit,
    );
    const out: Outcomes<Schlag | Trumpf> = evaluateAnsage(view, rules, seat, ask, values, evalOpts);
    return out.wins.map((w) => toPoints(w, value));
  }
  // Ab hier braucht die Rechnung alle Stiche der Runde.
  if (history.length !== view.tricksWon[0] + view.tricksWon[1]) return null;
  const seen = seenCards(input);
  if (ask === 'card') {
    const cards = options.map((opt) => (opt as { card: Card }).card);
    const out = evaluatePlaying(
      view,
      rules,
      seat,
      seen,
      history,
      cards,
      (sim, c) => playCard(sim, c),
      evalOpts,
    );
    return out.wins.map((w) => toPoints(w, value));
  }
  const q = view.question;
  if (ask === 'respond' && q && q.kind !== 'gebot' && q.kind !== 'vier') return null;
  const base = evaluatePlaying(view, rules, seat, seen, history, [0], () => {}, evalOpts).wins[0]!;
  const p = base.filter(Boolean).length / Math.max(1, base.length);
  return options.map((opt) => {
    if (opt.type === 'respond' && q?.kind === 'gebot') {
      if (!opt.accept) return base.map(() => -(q.value - 1));
      return toPoints(base, opt.raise ? q.value + 1 : q.value);
    }
    if (opt.type === 'respond' && q?.kind === 'vier') {
      return opt.accept ? toPoints(base, q.value) : base.map(() => -rules.gestrichenDeclinePoints);
    }
    if (opt.type === 'bieten') {
      if (!opt.bid) return toPoints(base, value);
      // Der Gegner hält, wenn seine Chance über 1 / (2 · neuer Wert) liegt; sonst geht er.
      const oppHolds = 1 - p > 1 / (2 * (value + 1));
      return oppHolds ? toPoints(base, value + 1) : base.map(() => value);
    }
    return base.map(() => 0);
  });
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);

/** Ist der Unterschied zwischen zwei Möglichkeiten (gepaart) nur Rauschen? */
function isTie(a: number[], b: number[]): boolean {
  const d = a.map((x, i) => x - b[i]!);
  const m = mean(d);
  const sd = Math.sqrt(mean(d.map((x) => (x - m) ** 2)));
  const se = sd / Math.sqrt(Math.max(1, d.length));
  return Math.abs(m) < THRESHOLDS.tie || Math.abs(m) < SIGNIFICANCE * se;
}

export function importance(stakePoints: number): Importance {
  const level =
    stakePoints >= THRESHOLDS.high
      ? 'hoch'
      : stakePoints >= THRESHOLDS.medium
        ? 'mittel'
        : 'niedrig';
  return { stakePoints, level, auto: level === 'hoch' };
}

/** Rat zur Frage `ask`: Werte, Empfehlung, Faustregeln, Denkanstoß, Wichtigkeit. */
export function advise(input: TutorInput, ask: AskKind, o: TutorOptions = {}): Advice | null {
  const options = optionsFor(input, ask);
  if (options.length === 0) return null;
  const hits = ruleHits(input, ask);
  const table = pointsTable(input, ask, options, o);
  const gut = gutFeeling(input, ask);

  if (!table) {
    // Ohne Rechnung: die Faustregel, sonst die Bauchentscheidung von „Normal“.
    const recommended =
      hits.flatMap((h) => h.favored).find((f) => options.some((x) => same(x, f))) ??
      (gut && options.some((x) => same(x, gut)) ? gut : options[0]!);
    const reasons = hits.filter((h) => h.favored.some((f) => same(f, recommended))).slice(0, 2);
    return {
      ask,
      options: options.map((option) => ({ option, chance: null, points: null })),
      recommended,
      basis: 'faustregel',
      reasons,
      overruled: [],
      hint: {
        key: reasons[0] ? `denkanstoss.${reasons[0].id}` : `denkanstoss.${ask}`,
        params: reasons[0]?.params ?? {},
      },
      importance: importance(0),
    };
  }

  const means = table.map(mean);
  const value = (i: number) => means[i]!;
  let best = means.indexOf(Math.max(...means));
  // Bei Gleichstand gewinnt die Möglichkeit, für die eine Faustregel spricht.
  for (const h of hits) {
    const j = options.findIndex((x) => h.favored.some((f) => same(f, x)));
    if (j >= 0 && j !== best && isTie(table[j]!, table[best]!)) {
      best = j;
      break;
    }
  }
  const recommended = options[best]!;
  const chanceOf = (row: number[]) => {
    const pos = row.filter((x) => x > 0).length;
    return row.length === 0 ? null : pos / row.length;
  };
  const values: OptionValue[] = options
    .map((option, i) => ({ option, chance: chanceOf(table[i]!), points: value(i) }))
    .sort((a, b) =>
      same(a.option, recommended) ? -1 : same(b.option, recommended) ? 1 : b.points! - a.points!,
    );

  const reasons = hits.filter((h) => h.favored.some((f) => same(f, recommended))).slice(0, 2);
  const overruled = hits.filter((h) => {
    if (h.favored.some((f) => same(f, recommended))) return false;
    const j = options.findIndex((x) => h.favored.some((f) => same(f, x)));
    return j >= 0 && !isTie(table[j]!, table[best]!);
  });

  // Einsatz: was der teuerste naheliegende Fehlgriff kostet (Faustregel oder Bauch spricht dafür).
  const plausible = options
    .map((x, i) => ({ x, i }))
    .filter(
      ({ x }) =>
        hits.some((h) => h.favored.some((f) => same(f, x))) || (gut !== null && same(gut, x)),
    );
  const stake = Math.max(
    0,
    ...plausible
      .filter(({ i }) => !isTie(table[i]!, table[best]!))
      .map(({ i }) => value(best) - value(i)),
  );

  const hint = reasons[0]
    ? { key: `denkanstoss.${reasons[0].id}`, params: reasons[0].params }
    : overruled[0]
      ? { key: 'denkanstoss.ausnahme', params: overruled[0].params }
      : { key: `denkanstoss.${ask}`, params: {} };

  return {
    ask,
    options: values,
    recommended,
    basis: 'suche',
    reasons,
    overruled: overruled.slice(0, 1),
    hint,
    importance: importance(stake),
  };
}

/** Welche Frage gehört zu einem Zug? */
function askOf(move: TutorOption): AskKind {
  switch (move.type) {
    case 'schlag':
    case 'schoenere':
    case 'schlagtausch':
      return 'schlag';
    case 'trumpf':
      return 'trumpf';
    case 'card':
      return 'card';
    case 'respond':
      return 'respond';
    case 'bieten':
      return 'bieten';
  }
}

/** Bewertung eines Zugs hinterher (in der Lage vor dem Zug). */
export function review(input: TutorInput, move: TutorOption, o: TutorOptions = {}): Review | null {
  const ask = askOf(move);
  const advice = advise(input, ask, o);
  if (!advice) return null;
  const best = advice.recommended;
  const mv = advice.options.find((x) => same(x.option, move));
  const top = advice.options.find((x) => same(x.option, best));
  const misleading =
    ruleHits(input, ask).find(
      (h) => h.favored.some((f) => same(f, move)) && !h.favored.some((f) => same(f, best)),
    ) ?? null;
  const rule = advice.reasons[0] ?? null;
  if (same(move, best) || !mv || mv.points === null || top?.points === null || !top) {
    const followed =
      same(move, best) || advice.reasons.some((r) => r.favored.some((f) => same(f, move)));
    return {
      verdict: followed ? 'gut' : 'vertretbar',
      move,
      best,
      lossPoints: 0,
      lossChance: null,
      rule: followed ? null : rule,
      misleading: followed ? null : misleading,
      mention: false,
    };
  }
  const loss = Math.max(0, top.points! - mv.points);
  const lossChance =
    top.chance !== null && mv.chance !== null ? Math.max(0, top.chance - mv.chance) : null;
  const verdict =
    loss <= THRESHOLDS.good ? 'gut' : loss < THRESHOLDS.mistake ? 'vertretbar' : 'fehler';
  return {
    verdict,
    move,
    best,
    lossPoints: loss,
    lossChance,
    rule: verdict === 'gut' ? null : rule,
    misleading: verdict === 'gut' ? null : misleading,
    mention: verdict === 'fehler',
  };
}

/** Für Tests und den Rückblick: der eigene Sitz aus der Sicht. */
export const seatFromView = seatOf;
