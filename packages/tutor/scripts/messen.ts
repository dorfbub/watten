import {
  type Action,
  type HandState,
  type PlayerAction,
  type RuleSet,
  type Seat,
  DEFAULT_RULES,
  applyAction,
  dealHand,
  handViewFor,
  pendingSeats,
  teamOf,
} from '@schafkopf/core';
import { createNormalBot } from '@schafkopf/bots';
import { RULE_IDS, type RuleId, advise, currentAsk, optionKey, ruleHits } from '../src';
import type { AskKind, RuleHit, TutorInput, TutorOption } from '../src/types';

/**
 * Faustregeln messen (Paket W18, nach dem Vorbild von T4 im Schafkopf). Verfahren, ausführlich in
 * docs/STRATEGIEN-WATTEN.md („Messung der Faustregeln“):
 *
 * Gepaarter Vergleich. Alle vier Sitze spielen „Normal“ (Seeds fest). Im Grundlauf wird bei jeder
 * Entscheidung geprüft, ob eine Regel greift. Beim ersten Vorkommen je Regel, Sitz und Runde wird
 * die Runde zweimal von vorn gespielt – mit denselben Karten, denselben Bots und nur an dieser
 * einen Stelle verschieden:
 *   Arm „folgt“:        der Sitz nimmt die Möglichkeit, für die die Regel spricht und die der
 *                       Trainer (Suche, `advise`) am höchsten bewertet.
 *   Arm „widerspricht“: der Sitz nimmt die am höchsten bewertete Möglichkeit, für die die Regel
 *                       nicht spricht (die beste Alternative).
 * Danach spielt wieder „Normal“. Wert der Regel = Unterschied der Punkte des Teams am Ende der
 * Runde, gemittelt über die Lagen; Fehler = Standardfehler dieses Mittels.
 */

export interface MessParameter {
  /** Runden, die auf Vorkommen durchsucht werden (Seeds 1..runden). */
  runden: number;
  /** Höchstzahl gemessener Lagen je Regel. */
  lagen: number;
  /** Weniger gemessene Lagen gelten als „zu selten“. */
  mindestLagen: number;
}

export const STANDARD_PARAMETER: MessParameter = { runden: 20_000, lagen: 1500, mindestLagen: 30 };

export interface Messergebnis {
  regel: RuleId;
  /** Tatsächlich durchsuchte Runden (die Suche endet, sobald alle Regeln genug Lagen haben). */
  runden: number;
  /** Gefundene Vorkommen (alle Sitze). */
  vorkommen: number;
  /** Gemessene Lagen (erstes Vorkommen je Sitz und Runde, bis zur Höchstzahl). */
  lagen: number;
  /** Mittlerer Vorteil des Befolgens in Punkten je Lage und Standardfehler; `null` bei zu wenigen Lagen. */
  punkte: number | null;
  fehler: number | null;
  /** Mittlere Punkte im Arm „folgt“ bzw. „widerspricht“. */
  folgt: number | null;
  widerspricht: number | null;
  /** In wie vielen Lagen die beiden Arme zu verschiedenen Ergebnissen kamen. */
  verschieden: number;
  zuSelten: boolean;
  parameter: MessParameter;
}

const RULES: RuleSet = DEFAULT_RULES;
const botSeed = (round: number, seat: Seat) => 2000 + 4 * round + seat;

/**
 * Spielstand zu Beginn der Runde, über die Seeds gestreut: So kommen auch gestrichene Teams und
 * damit die Vier vor (`bieten-vier`).
 */
function carryOf(round: number): { score: [number, number] } {
  const t = RULES.targetScore;
  return { score: [(round * 7) % t, (round * 11 + 3) % t] };
}

interface Eingriff {
  step: number;
  option: TutorOption;
}

interface Schritt {
  state: HandState;
  seat: Seat;
  fragen: AskKind[];
}

const tutorInput = (state: HandState, seat: Seat): TutorInput => ({
  view: handViewFor(state, seat),
  rules: RULES,
  seat,
  history: state.tricks,
});

/** Fragen an den Trainer, die sich dem Sitz an dieser Stelle stellen. */
function fragenAn(input: TutorInput): AskKind[] {
  const out: AskKind[] = [];
  const ask = currentAsk(input);
  if (ask) out.push(ask);
  if (input.view.legalActions.some((a) => a.type === 'bieten')) out.push('bieten');
  return out;
}

function aktionFuer(option: TutorOption, state: HandState, seat: Seat, round: number) {
  switch (option.type) {
    case 'schlag':
      return { type: 'schlag', rank: option.rank } as PlayerAction;
    case 'trumpf':
      return { type: 'trumpf', suit: option.suit } as PlayerAction;
    case 'card':
      return { type: 'play', card: option.card } as PlayerAction;
    case 'respond':
      return option.raise
        ? ({ type: 'respond', accept: option.accept, raise: true } as PlayerAction)
        : ({ type: 'respond', accept: option.accept } as PlayerAction);
    case 'schoenere':
      return { type: 'schoenere' } as PlayerAction;
    case 'schlagtausch':
      return { type: 'schlagtausch' } as PlayerAction;
    case 'bieten': {
      if (option.bid) return { type: 'bieten' } as PlayerAction;
      // „Nicht bieten“: so spielen, als gäbe es das Bieten hier nicht.
      const view = handViewFor(state, seat);
      const legal = view.legalActions.filter((a) => a.type !== 'bieten');
      return createNormalBot(botSeed(round, seat)).decide({ ...view, legalActions: legal }, RULES);
    }
  }
}

/** Spielt Runde `round` mit lauter „Normal“; mit `eingriff` wird an Schritt `step` erzwungen. */
function spiele(
  round: number,
  eingriff: Eingriff | null,
  beobachter?: (s: Schritt, step: number) => void,
): HandState {
  const bots = [0, 1, 2, 3].map((s) => createNormalBot(botSeed(round, s)));
  let state = dealHand(RULES, round % 4, [round, 31, 7, 1], carryOf(round));
  for (let step = 0; state.phase !== 'finished'; step++) {
    if (step > 200) throw new Error(`Runde ${round} endet nicht`);
    const seat = pendingSeats(state)[0]!;
    let action = bots[seat]!.decide(handViewFor(state, seat), RULES);
    if (beobachter) beobachter({ state, seat, fragen: fragenAn(tutorInput(state, seat)) }, step);
    if (eingriff && eingriff.step === step)
      action = aktionFuer(eingriff.option, state, seat, round);
    const r = applyAction(state, { ...action, seat } as Action);
    if (!r.ok) throw new Error(`Unerlaubte Aktion (Runde ${round}, Schritt ${step}): ${r.error}`);
    state = r.state;
  }
  return state;
}

/** Punkte des Teams von `seat` am Ende der Runde (Gewinn positiv, Verlust negativ). */
function punkteFuer(state: HandState, seat: Seat): number {
  const r = state.result!;
  return r.winner === teamOf(seat) ? r.points : -r.points;
}

interface Zaehler {
  vorkommen: number;
  diffs: number[];
  folgt: number[];
  widerspricht: number[];
}

interface Lage {
  id: RuleId;
  seat: Seat;
  step: number;
  hit: RuleHit;
  ask: AskKind;
  state: HandState;
}

/** Misst die Regeln `ids` über die Runden 1..`p.runden`; `meldung` bekommt Fortschrittszeilen. */
export function messen(
  ids: readonly RuleId[],
  p: MessParameter = STANDARD_PARAMETER,
  meldung: (s: string) => void = () => {},
): Messergebnis[] {
  const z = new Map<RuleId, Zaehler>(
    ids.map((id) => [id, { vorkommen: 0, diffs: [], folgt: [], widerspricht: [] }]),
  );
  const geplant = new Map<RuleId, number>(ids.map((id) => [id, 0]));
  let durchsucht = 0;
  for (let round = 1; round <= p.runden; round++) {
    durchsucht = round;
    const first = new Set<string>();
    const lagen: Lage[] = [];
    spiele(round, null, (s, step) => {
      for (const ask of s.fragen) {
        for (const hit of ruleHits(tutorInput(s.state, s.seat), ask)) {
          const c = z.get(hit.id);
          if (!c) continue;
          c.vorkommen++;
          const key = `${hit.id}/${s.seat}`;
          if (first.has(key)) continue;
          first.add(key);
          if (geplant.get(hit.id)! < p.lagen) {
            geplant.set(hit.id, geplant.get(hit.id)! + 1);
            lagen.push({ id: hit.id, seat: s.seat, step, hit, ask, state: s.state });
          }
        }
      }
    });
    for (const e of lagen) {
      const d = experiment(round, e);
      if (!d) {
        geplant.set(e.id, geplant.get(e.id)! - 1);
        continue;
      }
      const c = z.get(e.id)!;
      c.diffs.push(d.folgt - d.widerspricht);
      c.folgt.push(d.folgt);
      c.widerspricht.push(d.widerspricht);
    }
    if (round % 1000 === 0) {
      meldung(
        `  Runde ${round}/${p.runden}, Lagen: ${ids.map((i) => z.get(i)!.diffs.length).join(',')}`,
      );
    }
    if (ids.every((id) => z.get(id)!.diffs.length >= p.lagen)) break;
  }
  return ids.map((id) => ergebnis(id, p, z.get(id)!, durchsucht));
}

const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

function ergebnis(id: RuleId, p: MessParameter, c: Zaehler, runden: number): Messergebnis {
  const n = c.diffs.length;
  const zuSelten = n < p.mindestLagen;
  const m = n > 0 ? mean(c.diffs) : 0;
  const varianz = n > 1 ? c.diffs.reduce((s, x) => s + (x - m) ** 2, 0) / (n - 1) : 0;
  const r = (x: number) => Math.round(x * 1000) / 1000;
  return {
    regel: id,
    runden,
    vorkommen: c.vorkommen,
    lagen: n,
    punkte: zuSelten ? null : r(m),
    fehler: zuSelten ? null : r(Math.sqrt(varianz / n)),
    folgt: n > 0 ? r(mean(c.folgt)) : null,
    widerspricht: n > 0 ? r(mean(c.widerspricht)) : null,
    verschieden: c.diffs.filter((d) => d !== 0).length,
    zuSelten,
    parameter: p,
  };
}

/** Beide Arme einer Lage; `null`, wenn es keine Alternative gibt oder nichts gerechnet wurde. */
function experiment(round: number, e: Lage): { folgt: number; widerspricht: number } | null {
  const advice = advise(tutorInput(e.state, e.seat), e.ask, { seed: round });
  if (!advice || advice.basis !== 'suche') return null;
  const favored = new Set(e.hit.favored.map(optionKey));
  const best = (group: typeof advice.options) =>
    group.length === 0
      ? null
      : group.reduce((a, b) => ((b.points ?? -Infinity) > (a.points ?? -Infinity) ? b : a)).option;
  const folgt = best(advice.options.filter((o) => favored.has(optionKey(o.option))));
  const widerspricht = best(advice.options.filter((o) => !favored.has(optionKey(o.option))));
  if (!folgt || !widerspricht) return null;
  const pay = (option: TutorOption) => punkteFuer(spiele(round, { step: e.step, option }), e.seat);
  return { folgt: pay(folgt), widerspricht: pay(widerspricht) };
}

export const ALLE_REGELN: readonly RuleId[] = RULE_IDS;
