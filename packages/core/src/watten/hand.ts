/**
 * Eine Runde Watten: (Abheben) → Ansage → Stiche → Ergebnis (Entwurf, Abschnitt 5).
 *
 * Der Zustand ist ein reines Datenobjekt, `applyAction` eine reine Funktion:
 * (Zustand, Aktion) → neuer Zustand oder Regelfehler. Kein I/O, keine Zeit, Zufall nur aus dem
 * Seed.
 *
 * Gegeben wird in `deal.ts`. Ansage, Schönere, Schlagtausch und Stiche seit W5a; Bieten und
 * „die Vier“ seit W5b; „nichts“ ansagen seit W6.
 */

import { type Seed, createRng, shuffle } from '../rng';
import { type Card, NICHTS, type Schlag, type Suit, type Trumpf } from './cards';
import { gestrichen, vierGehen } from './match';
import type { BiddingState, BidRecord, Question } from './questions';
import type { RuleSet } from './rules';
import { type RankContext, trickWinner, variantOf } from './variants';

/**
 * Sitzplatz 0..3, im Uhrzeigersinn. Als Typ `number` (nicht `0 | 1 | 2 | 3`), damit das Netz
 * ohne Casts auskommt.
 */
export type Seat = number;
export const SEATS = 4;

/** Team 0 = Sitze 0 und 2, Team 1 = Sitze 1 und 3 (REGELN 3.1). */
export type Team = 0 | 1;
export const teamOf = (seat: Seat): Team => (seat % 2) as Team;

/** Vorhand: links vom Geber; sagt den Schlag an und spielt aus. */
export const forehand = (state: Pick<HandState, 'dealer'>): Seat => (state.dealer + 1) % SEATS;

export type HandPhase = 'abheben' | 'ansage' | 'playing' | 'finished';

export interface HandState {
  rules: RuleSet;
  dealer: Seat;
  /** Für die Schönere (neu mischen); verlässt den Host nie. */
  seed: Seed;
  phase: HandPhase;
  /** Wer im normalen Ablauf handelt (Ansage, Karte). Bleibt während einer Rückfrage stehen. */
  turn: Seat;
  hands: Card[][];
  /** Reststapel, verdeckt; die Abhebekarte ist `stock.at(-1)`. */
  stock: Card[];
  cutCard: Card;
  /** Bayerisch: behaltene Kritische. Dass jemand behält, ist öffentlich; welche Karte, nicht. */
  kept: { seat: Seat; card: Card }[];
  ansage: AnsageState;
  /** Offene Rückfrage; hält alles andere an. */
  question: Question | null;
  bidding: BiddingState;
  tricks: CompletedTrick[];
  currentTrick: Trick;
  /** Übertrag vom Tisch zu Beginn der Runde. */
  carry: HandCarry;
  result: HandResult | null;
}

export interface AnsageState {
  step: 'schlag' | 'trumpf' | 'done';
  /** `null` = noch nicht angesagt; `'nichts'` = kein Schlag (A22). */
  schlag: Schlag | null;
  trumpf: Trumpf | null;
  /** Schlagtausch angenommen: Geber sagt Schlag, Vorhand Trumpf; Vorhand spielt trotzdem aus. */
  swapped: boolean;
  /** Wer in dieser Runde schon Schönere verlangt hat. */
  schoenereBy: Seat[];
  /** Wurde in dieser Runde schon ein Schlagtausch vorgeschlagen? */
  schlagtauschAsked: boolean;
}

/** Was der Tisch der Runde mitgibt: der Spielstand je Team, für „gestrichen“ und die Vier. */
export interface HandCarry {
  score: [number, number];
}

/** Übertrag zu Beginn einer Partie. */
export const NO_CARRY: Readonly<HandCarry> = { score: [0, 0] };

export interface Trick {
  leader: Seat;
  /** `cards[i]` stammt von Sitz `(leader + i) % 4`. */
  cards: Card[];
}

export interface CompletedTrick extends Trick {
  winner: Seat;
}

export interface HandResult {
  winner: Team;
  points: number;
  reason: 'stiche' | 'gegangen' | 'vierAbgelehnt' | 'maschine';
  /** Mit dem Ende der Runde für alle aufgedeckt. */
  schlag: Schlag;
  trumpf: Trumpf;
  /** Stiche je Team. */
  tricks: [number, number];
  /** Rundenwert am Ende (für die Anzeige „um 4 gespielt“). */
  value: number;
}

export type PlayerAction =
  /** `'nichts'` nur mit `allowNichts` (A22). */
  | { type: 'schlag'; rank: Schlag }
  | { type: 'trumpf'; suit: Trumpf }
  /** Verlangen bzw. vorschlagen; die Antwort kommt als `respond`. */
  | { type: 'schoenere' }
  | { type: 'schlagtausch' }
  /** Immer +1 auf den aktuellen Rundenwert. */
  | { type: 'bieten' }
  /**
   * Antwort auf die offene Rückfrage: halten/gehen, ja/nein. `raise`: ein Gebot halten und
   * sofort erhöhen.
   */
  | { type: 'respond'; accept: boolean; raise?: boolean }
  | { type: 'play'; card: Card }
  /** Bayerisch, nur mit `maschine: 'aufdecken'`. */
  | { type: 'maschine' };

export type Action = PlayerAction & { seat: Seat };

export type RuleError =
  | 'wrong_phase'
  | 'not_your_turn'
  | 'illegal_card'
  | 'illegal_schlag'
  | 'illegal_trumpf'
  | 'illegal_bid'
  /** Karte oder Gebot, während eine Rückfrage offen ist. */
  | 'question_open'
  | 'no_question'
  | 'not_asked'
  /** Schönere, Schlagtausch oder Maschine hier nicht erlaubt. */
  | 'not_allowed';

export type ActionResult = { ok: true; state: HandState } | { ok: false; error: RuleError };

// --- Abgeleitete Größen (Entwurf 5.2) -------------------------------------------------------

/** Die beiden Ansager: Vorhand und Geber (nach einem Schlagtausch dieselben, nur vertauscht). */
export function ansager(state: Pick<HandState, 'dealer'>): [Seat, Seat] {
  return [forehand(state), state.dealer];
}

export function isAnsager(state: Pick<HandState, 'dealer'>, seat: Seat): boolean {
  return ansager(state).includes(seat);
}

/** Wer sagt den Schlag an? Normal die Vorhand, nach einem Schlagtausch der Geber. */
export function schlagAnsager(state: Pick<HandState, 'dealer' | 'ansage'>): Seat {
  return state.ansage.swapped ? state.dealer : forehand(state);
}

/** Wer sagt den Trumpf an? Normal der Geber, nach einem Schlagtausch die Vorhand. */
export function trumpfAnsager(state: Pick<HandState, 'dealer' | 'ansage'>): Seat {
  return state.ansage.swapped ? forehand(state) : state.dealer;
}

/** Kennt der Sitz Schlag und Trumpf? Im Blindwatten nur die Ansager, offen alle (REGELN 4.4). */
export function isKnowing(state: Pick<HandState, 'dealer' | 'rules'>, seat: Seat): boolean {
  return !state.rules.blind || isAnsager(state, seat);
}

/** Schlag und Trumpf, sobald beide angesagt sind; sonst `null`. */
export function rankContext(state: Pick<HandState, 'ansage' | 'rules'>): RankContext | null {
  const { schlag, trumpf } = state.ansage;
  return schlag !== null && trumpf !== null ? { schlag, trumpf, rules: state.rules } : null;
}

/** Gewonnene Stiche je Team. */
export function tricksWon(state: Pick<HandState, 'tricks'>): [number, number] {
  const won: [number, number] = [0, 0];
  for (const t of state.tricks) won[teamOf(t.winner)]++;
  return won;
}

/** Stiche, die ein Team zum Gewinn der Runde braucht (REGELN 3.6). */
export const TRICKS_TO_WIN = 3;

// --- Erlaubte Aktionen (Entwurf 5.4) --------------------------------------------------------

/**
 * Erlaubte Karten für `seat`, wenn er jetzt legen dürfte. Blinde Spieler dürfen jede Karte legen
 * (REGELN 4.4); für Wissende gilt die Zugebepflicht der Variante. Leer, wenn er nicht am Zug ist.
 */
export function legalCards(state: HandState, seat: Seat): Card[] {
  if (state.phase !== 'playing' || state.question !== null || state.turn !== seat) return [];
  const hand = state.hands[seat]!;
  const ctx = rankContext(state);
  if (ctx === null || !isKnowing(state, seat)) return [...hand];
  return variantOf(state.rules).legalCards(hand, { ...ctx, trick: state.currentTrick.cards });
}

/**
 * Alles, was `seat` jetzt tun darf – auch außerhalb der Reihe. Die vorsichtige Wahl steht vorn
 * (ablehnen, sonst der erste Schlag bzw. die erste Karte): Der Host nimmt für einen fehlerhaften
 * Bot `legalActions[0]`.
 */
export function legalActions(state: HandState, seat: Seat): PlayerAction[] {
  const q = state.question;
  if (q !== null) {
    if (!q.to.includes(seat)) return [];
    if (q.kind === 'gebot') {
      // Halten zuerst; „halten und erhöhen“ nur, wenn das Team danach bieten dürfte (F4).
      const actions: PlayerAction[] = [
        { type: 'respond', accept: true },
        { type: 'respond', accept: false },
      ];
      if (canBid(acceptBid(state, q, seat), seat)) {
        actions.push({ type: 'respond', accept: true, raise: true });
      }
      return actions;
    }
    // Vier: halten zuerst; Schönere und Schlagtausch: ablehnen zuerst.
    return q.kind === 'vier'
      ? [
          { type: 'respond', accept: true },
          { type: 'respond', accept: false },
        ]
      : [
          { type: 'respond', accept: false },
          { type: 'respond', accept: true },
        ];
  }
  if (state.phase === 'ansage') return ansageActions(state, seat);
  if (state.phase === 'playing') {
    const actions = legalCards(state, seat).map((c): PlayerAction => ({ type: 'play', card: c }));
    if (canBid(state, seat)) actions.push({ type: 'bieten' });
    return actions;
  }
  return [];
}

function ansageActions(state: HandState, seat: Seat): PlayerAction[] {
  const actions: PlayerAction[] = [];
  const { step } = state.ansage;
  if (step === 'schlag' && seat === schlagAnsager(state)) {
    for (const rank of variantOf(state.rules).schlaege(state.rules)) {
      actions.push({ type: 'schlag', rank });
    }
    // „nichts“ hinter den Rängen: `legalActions[0]` bleibt ein echter Schlag (Notfallzug).
    if (state.rules.allowNichts) actions.push({ type: 'schlag', rank: NICHTS });
  }
  if (step === 'trumpf' && seat === trumpfAnsager(state)) {
    for (const suit of SUIT_ORDER) actions.push({ type: 'trumpf', suit });
    if (state.rules.allowNichts) actions.push({ type: 'trumpf', suit: NICHTS });
  }
  if (canAskSchoenere(state, seat)) actions.push({ type: 'schoenere' });
  if (canAskSchlagtausch(state, seat)) actions.push({ type: 'schlagtausch' });
  return actions;
}

const SUIT_ORDER: readonly Suit[] = ['eichel', 'gras', 'herz', 'schellen'];

/** Schönere: nur Ansager, nur vor dem Schlag, einmal je Ansager und Runde (REGELN 4.9, A7). */
function canAskSchoenere(state: HandState, seat: Seat): boolean {
  return (
    state.rules.schoenere &&
    state.phase === 'ansage' &&
    state.ansage.step === 'schlag' &&
    state.question === null &&
    isAnsager(state, seat) &&
    !state.ansage.schoenereBy.includes(seat)
  );
}

/** Schlagtausch: nur Ansager, nur vor dem Schlag, einmal je Runde (REGELN 4.9, A8). */
function canAskSchlagtausch(state: HandState, seat: Seat): boolean {
  return (
    state.rules.schlagtausch &&
    state.phase === 'ansage' &&
    state.ansage.step === 'schlag' &&
    state.question === null &&
    isAnsager(state, seat) &&
    !state.ansage.schlagtauschAsked
  );
}

/**
 * Darf `seat` jetzt bieten (REGELN 3.7, Entwurf 5.4)? Nach der Ansage, solange keine Frage offen
 * ist; nicht, wenn sein Team gestrichen ist oder zuletzt geboten hat; mit `bidOnlyOnTurn` nur,
 * wenn sein Team am Zug ist. Daraus folgt: Nach gehaltener Vier bietet niemand mehr (A9).
 */
export function canBid(state: HandState, seat: Seat): boolean {
  if (state.phase !== 'playing' || state.question !== null) return false;
  if (seat < 0 || seat >= SEATS) return false;
  const team = teamOf(seat);
  if (gestrichen(state.carry.score, state.rules.targetScore)[team]) return false;
  if (state.bidding.lastTeam === team) return false;
  return !state.rules.bidOnlyOnTurn || teamOf(state.turn) === team;
}

/** Die beiden Sitze eines Teams. */
const seatsOf = (team: Team): Seat[] => [team, team + 2];

// --- Aktionen anwenden ----------------------------------------------------------------------

const fail = (error: RuleError): ActionResult => ({ ok: false, error });
const ok = (state: HandState): ActionResult => ({ ok: true, state });

/** (Zustand, Aktion) → neuer Zustand oder Regelfehler. Verändert `state` nie. */
export function applyAction(state: HandState, action: Action): ActionResult {
  if (state.phase === 'finished') return fail('wrong_phase');
  if (action.type === 'respond') {
    return respond(state, action.seat, action.accept, action.raise === true);
  }
  if (state.question !== null) return fail('question_open');
  switch (action.type) {
    case 'schlag':
      return sayRank(state, action.seat, action.rank);
    case 'trumpf':
      return saySuit(state, action.seat, action.suit);
    case 'schoenere':
      return askSchoenere(state, action.seat);
    case 'schlagtausch':
      return askSchlagtausch(state, action.seat);
    case 'play':
      return play(state, action.seat, action.card);
    case 'bieten':
      return bid(state, action.seat);
    case 'maschine':
      return fail('not_allowed');
  }
}

function sayRank(state: HandState, seat: Seat, rank: Schlag): ActionResult {
  if (state.phase !== 'ansage' || state.ansage.step !== 'schlag') return fail('wrong_phase');
  if (seat !== schlagAnsager(state)) return fail('not_your_turn');
  const allowed =
    rank === NICHTS
      ? state.rules.allowNichts
      : variantOf(state.rules).schlaege(state.rules).includes(rank);
  if (!allowed) return fail('illegal_schlag');
  return ok({
    ...state,
    turn: trumpfAnsager(state),
    ansage: { ...state.ansage, step: 'trumpf', schlag: rank },
  });
}

function saySuit(state: HandState, seat: Seat, suit: Trumpf): ActionResult {
  if (state.phase !== 'ansage' || state.ansage.step !== 'trumpf') return fail('wrong_phase');
  if (seat !== trumpfAnsager(state)) return fail('not_your_turn');
  const allowed = suit === NICHTS ? state.rules.allowNichts : SUIT_ORDER.includes(suit);
  if (!allowed) return fail('illegal_trumpf');
  // Ausgespielt wird immer von der Vorhand, auch nach einem Schlagtausch.
  const next: HandState = {
    ...state,
    phase: 'playing',
    turn: forehand(state),
    ansage: { ...state.ansage, step: 'done', trumpf: suit },
    currentTrick: { leader: forehand(state), cards: [] },
  };
  return ok(withVier(next));
}

/**
 * „Es gehen die Vier“ (REGELN 4.8, Entwurf 6.2): ein Gebot ohne Bieter. Das zurückliegende Team
 * hat damit zuletzt „geboten“; gefragt ist der Ansager des gestrichenen Teams, vor der ersten Karte.
 */
function withVier(state: HandState): HandState {
  const vier = vierGehen(state.carry.score, state.rules);
  if (vier === null) return state;
  const asked = ansager(state).find((s) => teamOf(s) === vier.team)!;
  const record: BidRecord = {
    seat: null,
    value: vier.value,
    answer: null,
    trick: 0,
    cardsInTrick: 0,
  };
  return {
    ...state,
    question: { kind: 'vier', value: vier.value, to: [asked] },
    bidding: {
      ...state.bidding,
      lastTeam: (1 - vier.team) as Team,
      history: [...state.bidding.history, record],
    },
  };
}

function otherAnsager(state: HandState, seat: Seat): Seat {
  const [a, b] = ansager(state);
  return seat === a ? b : a;
}

function askSchoenere(state: HandState, seat: Seat): ActionResult {
  if (!state.rules.schoenere) return fail('not_allowed');
  if (state.phase !== 'ansage' || state.ansage.step !== 'schlag') return fail('wrong_phase');
  if (!canAskSchoenere(state, seat)) return fail('not_allowed');
  return ok({
    ...state,
    question: { kind: 'schoenere', from: seat, to: [otherAnsager(state, seat)] },
    ansage: { ...state.ansage, schoenereBy: [...state.ansage.schoenereBy, seat] },
  });
}

function askSchlagtausch(state: HandState, seat: Seat): ActionResult {
  if (!state.rules.schlagtausch) return fail('not_allowed');
  if (state.phase !== 'ansage' || state.ansage.step !== 'schlag') return fail('wrong_phase');
  if (!canAskSchlagtausch(state, seat)) return fail('not_allowed');
  return ok({
    ...state,
    question: { kind: 'schlagtausch', from: seat, to: [otherAnsager(state, seat)] },
    ansage: { ...state.ansage, schlagtauschAsked: true },
  });
}

function respond(state: HandState, seat: Seat, accept: boolean, raise = false): ActionResult {
  const q = state.question;
  if (q === null) return fail('no_question');
  if (!q.to.includes(seat)) return fail('not_asked');
  if (raise && (q.kind !== 'gebot' || !accept)) return fail('not_allowed');
  const cleared: HandState = { ...state, question: null };
  switch (q.kind) {
    case 'schoenere':
      return ok(accept ? redealAnsager(cleared) : cleared);
    case 'schlagtausch':
      return ok(
        accept
          ? { ...cleared, ansage: { ...cleared.ansage, swapped: true }, turn: cleared.dealer }
          : cleared,
      );
    case 'gebot': {
      if (!accept) {
        // Gehen: Das bietende Team bekommt den Wert vor dem Gebot.
        return ok(finish(answered(cleared, seat, false), teamOf(q.from), q.value - 1, 'gegangen'));
      }
      const held = acceptBid(state, q, seat);
      if (!raise) return ok(held);
      return canBid(held, seat) ? bid(held, seat) : fail('illegal_bid');
    }
    case 'vier': {
      const next = answered(cleared, seat, accept);
      if (accept) return ok({ ...next, bidding: { ...next.bidding, value: q.value } });
      const other = (1 - teamOf(seat)) as Team;
      return ok(finish(next, other, state.rules.gestrichenDeclinePoints, 'vierAbgelehnt', q.value));
    }
    case 'behalten':
      // Kommt mit W4 (bayerisches Abheben); bis dahin stellt der Kern die Frage nie.
      return fail('not_allowed');
  }
}

/** Trägt die Antwort ins letzte Gebot des Verlaufs ein. */
function answered(state: HandState, seat: Seat, accept: boolean): HandState {
  const history = state.bidding.history.map((b, i, all) =>
    i === all.length - 1 ? { ...b, answer: { seat, accept } } : b,
  );
  return { ...state, bidding: { ...state.bidding, history } };
}

/** Gebot gehalten: Der Rundenwert wird der gebotene Wert, weiter wo unterbrochen wurde. */
function acceptBid(
  state: HandState,
  q: Extract<Question, { kind: 'gebot' }>,
  seat: Seat,
): HandState {
  const next = answered({ ...state, question: null }, seat, true);
  return { ...next, bidding: { ...next.bidding, value: q.value } };
}

/** Gebot: +1 auf den Rundenwert, Frage an beide Spieler des anderen Teams. */
function bid(state: HandState, seat: Seat): ActionResult {
  if (state.phase !== 'playing') return fail('wrong_phase');
  if (!canBid(state, seat)) return fail('illegal_bid');
  const team = teamOf(seat);
  const value = state.bidding.value + 1;
  const record: BidRecord = {
    seat,
    value,
    answer: null,
    trick: state.tricks.length,
    cardsInTrick: state.currentTrick.cards.length,
  };
  return ok({
    ...state,
    question: { kind: 'gebot', from: seat, value, to: seatsOf((1 - team) as Team) },
    bidding: { ...state.bidding, lastTeam: team, history: [...state.bidding.history, record] },
  });
}

/** Beendet die Runde ohne weitere Karten (gegangen, Vier abgelehnt). */
function finish(
  state: HandState,
  winner: Team,
  points: number,
  reason: HandResult['reason'],
  value = points,
): HandState {
  return {
    ...state,
    phase: 'finished',
    question: null,
    result: {
      winner,
      points,
      reason,
      schlag: state.ansage.schlag!,
      trumpf: state.ansage.trumpf!,
      tricks: tricksWon(state),
      value,
    },
  };
}

/**
 * Schönere angenommen (REGELN 4.9, A7): Beide Ansager legen ihre Karten zurück, diese zehn Karten
 * werden mit dem Reststapel ohne die Abhebekarte neu gemischt, beide bekommen fünf neue. Die
 * blinden Spieler behalten ihre Karten. Gemischt wird mit einem aus dem Seed abgeleiteten Seed, je
 * Schönere ein anderer.
 */
function redealAnsager(state: HandState): HandState {
  const [vorhand, geber] = ansager(state);
  const pool = [
    ...state.hands[vorhand]!,
    ...state.hands[geber]!,
    ...state.stock.slice(0, -1), // ohne die Abhebekarte, die unten liegen bleibt
  ];
  const n = state.ansage.schoenereBy.length;
  const [a, b, c, d] = state.seed;
  const derived = [a, b, c, (d + Math.imul(0x9e3779b9, n)) >>> 0] as const;
  const mixed = shuffle(pool, createRng(derived));
  const hands = state.hands.map((h) => [...h]);
  hands[vorhand] = mixed.slice(0, 5);
  hands[geber] = mixed.slice(5, 10);
  return {
    ...state,
    hands,
    stock: [...mixed.slice(10), state.cutCard],
    turn: schlagAnsager(state),
  };
}

function play(state: HandState, seat: Seat, c: Card): ActionResult {
  if (state.phase !== 'playing') return fail('wrong_phase');
  if (seat !== state.turn) return fail('not_your_turn');
  if (!legalCards(state, seat).includes(c)) return fail('illegal_card');
  const ctx = rankContext(state)!;
  const hands = state.hands.map((h, i) => (i === seat ? h.filter((x) => x !== c) : h));
  const cards = [...state.currentTrick.cards, c];
  const leader = state.currentTrick.leader;
  if (cards.length < SEATS) {
    return ok({ ...state, hands, currentTrick: { leader, cards }, turn: (seat + 1) % SEATS });
  }
  const winner = (leader + trickWinner(cards, ctx)) % SEATS;
  const tricks = [...state.tricks, { leader, cards, winner }];
  const next: HandState = {
    ...state,
    hands,
    tricks,
    currentTrick: { leader: winner, cards: [] },
    turn: winner,
  };
  const won = tricksWon(next);
  const team = won[0] >= TRICKS_TO_WIN ? 0 : won[1] >= TRICKS_TO_WIN ? 1 : null;
  if (team === null) return ok(next);
  return ok({
    ...next,
    phase: 'finished',
    result: {
      winner: team,
      points: state.bidding.value,
      reason: 'stiche',
      schlag: ctx.schlag,
      trumpf: ctx.trumpf,
      tricks: won,
      value: state.bidding.value,
    },
  });
}
