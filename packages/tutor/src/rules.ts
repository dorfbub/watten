/**
 * Die Faustregeln aus docs/STRATEGIEN-WATTEN.md als erkennbare Muster: Greift eine Regel in der
 * Lage, sagt sie, für welche Möglichkeiten sie spricht. Die Kennungen sind dieselben wie im
 * Dokument und in `packages/bots/src/normalBot.ts`; ein Test prüft das.
 */

import {
  type Card,
  type HandView,
  type RankContext,
  RANKS,
  type Rank,
  SEATS,
  type Seat,
  WELI,
  createDeck,
  guateOf,
  isTrump,
  naturalIndex,
  rankOf,
  rechterOf,
  teamOf,
  trickWinner,
  variantOf,
} from '@schafkopf/core';
import { trumpfFor, winChance } from '@schafkopf/bots';
import type { Area, AskKind, RuleHit, TutorInput, TutorOption } from './types';

export const RULE_IDS = [
  'ansage-schlag-meiste',
  'ansage-trumpf-rechter',
  'ansage-schoenere',
  'ansage-schlagtausch',
  'bieten-halten-schwelle',
  'bieten-vier',
  'bieten-sicher',
  'karte-partner-vorn',
  'karte-billig-stechen',
  'karte-abwerfen',
  'karte-heimholen',
  'karte-trumpf-ziehen',
  'karte-partnerstich',
  'blind-partner-gelegt',
  'blind-hoch',
] as const;
export type RuleId = (typeof RULE_IDS)[number];

export const AREA: Record<RuleId, Area> = {
  'ansage-schlag-meiste': 'ansage',
  'ansage-trumpf-rechter': 'ansage',
  'ansage-schoenere': 'ansage',
  'ansage-schlagtausch': 'ansage',
  'bieten-halten-schwelle': 'bieten',
  'bieten-vier': 'bieten',
  'bieten-sicher': 'bieten',
  'karte-partner-vorn': 'karte',
  'karte-billig-stechen': 'karte',
  'karte-abwerfen': 'karte',
  'karte-heimholen': 'karte',
  'karte-trumpf-ziehen': 'karte',
  'karte-partnerstich': 'karte',
  'blind-partner-gelegt': 'blind',
  'blind-hoch': 'blind',
};

const hit = (id: RuleId, favored: TutorOption[], params: RuleHit['params'] = {}): RuleHit => ({
  id,
  area: AREA[id],
  favored,
  params,
});

/** Karten, die nicht mehr im Spiel sein können: gefallene Stiche und der laufende Stich. */
export function seenCards({ view, history }: TutorInput): Set<Card> {
  const seen = new Set<Card>(view.currentTrick.cards);
  for (const t of history) for (const c of t.cards) seen.add(c);
  for (const c of view.openFirstTrick?.cards ?? []) seen.add(c);
  for (const c of view.lastTrick?.cards ?? []) seen.add(c);
  return seen;
}

function contextOf(view: HandView, input: TutorInput): RankContext | null {
  return view.knows && view.schlag !== null && view.trumpf !== null
    ? { schlag: view.schlag, trumpf: view.trumpf, rules: input.rules }
    : null;
}

function strength(c: Card, ctx: RankContext): number {
  const tier = variantOf(ctx.rules).tier(c, c, ctx);
  return (8 - tier) * 100 + (tier >= 5 ? 20 - naturalIndex(c) : 0);
}

const weakestOf = (cards: Card[], ctx: RankContext) =>
  cards.reduce((a, b) => (strength(b, ctx) < strength(a, ctx) ? b : a));

function isSure(c: Card, trick: readonly Card[], others: readonly Card[], ctx: RankContext) {
  if (trickWinner([...trick, c], ctx) !== trick.length) return false;
  return others.every((u) => trickWinner([...trick, c, u], ctx) === trick.length);
}

const cardOpt = (card: Card): TutorOption => ({ type: 'card', card });

/** Alle Faustregeln, die zur Frage `ask` in der Lage greifen (in der Reihenfolge des Katalogs). */
export function ruleHits(input: TutorInput, ask: AskKind): RuleHit[] {
  switch (ask) {
    case 'schlag':
      return schlagHits(input);
    case 'trumpf':
      return trumpfHits(input);
    case 'respond':
      return respondHits(input);
    case 'bieten':
      return bietenHits(input);
    case 'card':
      return cardHits(input);
  }
}

function schlagHits({ view }: TutorInput): RuleHit[] {
  const out: RuleHit[] = [];
  const hand = view.hand;
  const ranks = view.legalActions.flatMap((a) =>
    a.type === 'schlag' && a.rank !== 'nichts' ? [a.rank] : [],
  );
  const count = (r: Rank) =>
    r === '6' ? (hand.includes(WELI) ? 2 : 0) : hand.filter((c) => rankOf(c) === r).length;
  const max = Math.max(0, ...ranks.map(count));
  if (max >= 2) {
    const favored = ranks.filter((r) => count(r) === max);
    out.push(
      hit(
        'ansage-schlag-meiste',
        favored.map((rank) => ({ type: 'schlag', rank })),
        { rang: favored[0]!, anzahl: max },
      ),
    );
  }
  const weak =
    !hand.includes(WELI) &&
    !RANKS.some((r) => hand.filter((c) => rankOf(c) === r).length >= 2) &&
    !hand.some((c) => rankOf(c) === 'A' || rankOf(c) === 'K');
  if (weak && view.legalActions.some((a) => a.type === 'schoenere')) {
    out.push(hit('ansage-schoenere', [{ type: 'schoenere' }]));
  }
  return out;
}

function trumpfHits({ view, rules }: TutorInput): RuleHit[] {
  const suit = trumpfFor(view.hand, view.schlag, rules);
  const schlag = view.schlag;
  let why: 'rechter' | 'guate' | 'laenge' = 'laenge';
  if (schlag !== null && schlag !== 'nichts') {
    const ctx: RankContext = { schlag, trumpf: suit, rules };
    if (schlag !== '6' && view.hand.includes(rechterOf(ctx)!)) why = 'rechter';
    else if (guateOf(ctx) && view.hand.includes(guateOf(ctx)!)) why = 'guate';
  }
  return [hit('ansage-trumpf-rechter', [{ type: 'trumpf', suit }], { farbe: suit, warum: why })];
}

function respondHits(input: TutorInput): RuleHit[] {
  const { view, rules } = input;
  const q = view.question;
  if (!q) return [];
  const p = winChance(view, rules, seenCards(input));
  if (q.kind === 'gebot') {
    const accept = p > 1 / (2 * q.value);
    return [
      hit('bieten-halten-schwelle', [{ type: 'respond', accept }], {
        wert: q.value,
        schwelle: Math.round(100 / (2 * q.value)),
      }),
    ];
  }
  if (q.kind === 'vier') {
    const d = rules.gestrichenDeclinePoints;
    return [
      hit('bieten-vier', [{ type: 'respond', accept: p > (q.value - d) / (2 * q.value) }], {
        wert: q.value,
        ablehnung: d,
      }),
    ];
  }
  if (q.kind === 'schlagtausch') {
    const pair = RANKS.some((r) => view.hand.filter((c) => rankOf(c) === r).length >= 2);
    return [hit('ansage-schlagtausch', [{ type: 'respond', accept: pair }])];
  }
  if (q.kind === 'schoenere') {
    const hand = view.hand;
    const weak =
      !hand.includes(WELI) &&
      !RANKS.some((r) => hand.filter((c) => rankOf(c) === r).length >= 2) &&
      !hand.some((c) => rankOf(c) === 'A' || rankOf(c) === 'K');
    return [hit('ansage-schoenere', [{ type: 'respond', accept: weak }])];
  }
  return [];
}

function bietenHits(input: TutorInput): RuleHit[] {
  const p = winChance(input.view, input.rules, seenCards(input));
  return [
    hit('bieten-sicher', [{ type: 'bieten', bid: p >= 0.8 }], { prozent: Math.round(p * 100) }),
  ];
}

function seatOf(view: HandView): Seat {
  const offset = { geber: 0, vorhand: 1, partnerGeber: 2, abheber: 3 } as const;
  return (view.dealer + offset[view.role!]) % SEATS;
}

function cardHits(input: TutorInput): RuleHit[] {
  const { view, rules } = input;
  const legal = view.legalActions.flatMap((a) => (a.type === 'play' ? [a.card] : []));
  if (legal.length < 2) return [];
  const me = seatOf(view);
  const trick = view.currentTrick.cards;
  const partner = (me + 2) % SEATS;
  const ctx = contextOf(view, input);
  const out: RuleHit[] = [];

  if (!ctx) {
    const partnerPlayed = trick.some((_, i) => (view.currentTrick.leader + i) % SEATS === partner);
    if (partnerPlayed) {
      const low = legal.reduce((a, b) => (naturalIndex(b) > naturalIndex(a) ? b : a));
      out.push(hit('blind-partner-gelegt', [cardOpt(low)]));
    } else {
      const high = legal.reduce((a, b) => (naturalIndex(b) < naturalIndex(a) ? b : a));
      out.push(hit('blind-hoch', [cardOpt(high)]));
    }
    return out;
  }

  const others = createDeck(rules.variant).filter(
    (c) => !view.hand.includes(c) && !seenCards(input).has(c),
  );
  const team = teamOf(me);
  const mine = view.tricksWon[team];
  const theirs = view.tricksWon[1 - team]!;
  const done = view.tricksWon[0] + view.tricksWon[1];

  if (trick.length === 0) {
    const sure = legal.filter((c) => isSure(c, [], others, ctx));
    if (mine === 2 && sure.length > 0) out.push(hit('karte-heimholen', sure.map(cardOpt)));
    const guate = guateOf(ctx);
    const rechter = rechterOf(ctx);
    const plain = legal.filter((c) => isTrump(c, ctx) && c !== guate && c !== rechter);
    if (legal.some((c) => c === guate || c === rechter) && plain.length > 0) {
      out.push(hit('karte-trumpf-ziehen', [cardOpt(weakestOf(plain, ctx))]));
    }
    if (done === 1 && theirs < 2)
      out.push(hit('karte-partnerstich', [cardOpt(weakestOf(legal, ctx))]));
    return out;
  }

  const winnerSeat = (view.currentTrick.leader + trickWinner(trick, ctx)) % SEATS;
  if (teamOf(winnerSeat) === team) {
    out.push(hit('karte-partner-vorn', [cardOpt(weakestOf(legal, ctx))]));
    return out;
  }
  const beaters = legal.filter((c) => trickWinner([...trick, c], ctx) === trick.length);
  if (beaters.length === 0) {
    out.push(hit('karte-abwerfen', [cardOpt(weakestOf(legal, ctx))]));
    return out;
  }
  const last = trick.length === SEATS - 1;
  const sure = last ? beaters : beaters.filter((c) => isSure(c, trick, others, ctx));
  if (sure.length > 0) out.push(hit('karte-billig-stechen', [cardOpt(weakestOf(sure, ctx))]));
  return out;
}
