/**
 * Sichten: das, was ein einzelner Spieler sehen darf (Entwurf, Abschnitt 7). Der Host schickt
 * niemals den vollen Zustand über das Netz, sondern nur `TableView`s. Im Blindwatten sind Schlag
 * und Trumpf ein Geheimnis der beiden Ansager.
 *
 * `handViewFor` seit W5a, `tableViewFor` seit W5b.
 */

import type { Card, Schlag, Trumpf } from './cards';
import {
  type AnsageState,
  type CompletedTrick,
  type HandPhase,
  type HandResult,
  type HandState,
  type PlayerAction,
  type Seat,
  type Trick,
  SEATS,
  forehand,
  isAnsager,
  isKnowing,
  legalActions,
  tricksWon,
} from './hand';
import type { HandSummary } from './log';
import type { BiddingState, Question } from './questions';
import type { RuleSet } from './rules';
import { gestrichen } from './match';
import type { MatchState, MatchSummary, PlayerInfo, TableState } from './table';

type BehaltenQuestion = Extract<Question, { kind: 'behalten' }>;

/** Eine offene Frage, wie ein Sitz sie sieht: Die Karte beim Behalten kennt nur der Gefragte. */
export type QuestionView =
  Exclude<Question, BehaltenQuestion> | (Omit<BehaltenQuestion, 'card'> & { card: Card | null });

export interface HandView {
  phase: HandPhase;
  dealer: Seat;
  turn: Seat;
  /** Eigene Karten. Leer für Zuschauer und für blinde Spieler während der Ansage. */
  hand: Card[];
  handSizes: number[];
  /** Eigene Rolle; öffentlich, weil Geber und Vorhand jeder kennt. `null` für Zuschauer. */
  role: 'vorhand' | 'geber' | 'abheber' | 'partnerGeber' | null;
  /** Kennt dieser Sitz Schlag und Trumpf (Ansager, offenes Watten, nach der Runde)? */
  knows: boolean;
  /** Nur wenn `knows` (bzw. dem Geber der Schlag ab der Ansage), sonst `null`. */
  schlag: Schlag | null;
  trumpf: Trumpf | null;
  /** Öffentlicher Stand der Ansage – ohne Schlag und Trumpf selbst. */
  ansage: {
    step: AnsageState['step'];
    schlagSaid: boolean;
    trumpfSaid: boolean;
    swapped: boolean;
    schoenereBy: Seat[];
  };
  /** Abhebekarte: nur der Abheber (und der Geber mit `dealerSeesStock`). */
  cutCard: Card | null;
  /** Oberste Karte des Reststapels: nur der Geber mit `dealerSeesStock`. */
  stockTop: Card | null;
  /** Bayerisch: wer Karten behalten hat; die eigenen behaltenen Karten stehen in `hand`. */
  keptBy: Seat[];
  question: QuestionView | null;
  /** Vollständig öffentlich. */
  bidding: BiddingState;
  currentTrick: Trick;
  /** Der gerade fertige Stich, bis die nächste Karte fällt. */
  lastTrick: CompletedTrick | null;
  /** Blindwatten: der erste Stich, bis der zweite fertig ist. */
  openFirstTrick: CompletedTrick | null;
  /** Alle Stiche – erst nach der Runde, vorher `null`. */
  tricks: CompletedTrick[] | null;
  /** Gewonnene Stiche je Team. */
  tricksWon: [number, number];
  /** Nur für den eigenen Sitz. */
  legalActions: PlayerAction[];
  result: HandResult | null;
}

export interface MatchView extends MatchState {
  /** Je Team abgeleitet aus Spielstand und Spielziel, für die Anzeige. */
  gestrichen: [boolean, boolean];
}

export interface TableView {
  /** Eigener Sitz; `null` = Zuschauer. */
  you: Seat | null;
  rules: RuleSet;
  seats: (PlayerInfo | null)[];
  dealer: Seat;
  handNo: number;
  /** Die laufende Partie. */
  match: MatchView;
  /** Fertige Partien des Abends. */
  matches: MatchSummary[];
  hand: HandView | null;
  /** Fertige Runden, älteste zuerst – ohne Karten. */
  history: HandSummary[];
}

/** Rolle eines Sitzes in der Runde: Vorhand links vom Geber, Abheber rechts von ihm. */
export function roleOf(state: Pick<HandState, 'dealer'>, seat: Seat): HandView['role'] {
  if (seat === forehand(state)) return 'vorhand';
  if (seat === state.dealer) return 'geber';
  if (seat === (state.dealer + SEATS - 1) % SEATS) return 'abheber';
  return 'partnerGeber';
}

function questionViewFor(q: Question | null, seat: Seat | null): QuestionView | null {
  if (q === null) return null;
  if (q.kind !== 'behalten') return q;
  return { ...q, card: seat !== null && q.to.includes(seat) ? q.card : null };
}

/**
 * Die Sicht eines Sitzes (`null` = Zuschauer) nach Entwurf 7.2. Im Blindwatten stehen Schlag und
 * Trumpf nur bei den Ansagern; ein blinder Sitz bekommt nichts, woraus sie sich ablesen ließen
 * (keine eingeschränkte Kartenliste, keine Markierung, keinen Führenden im laufenden Stich).
 */
export function handViewFor(state: HandState, seat: Seat | null): HandView {
  const finished = state.phase === 'finished';
  const knows = finished || (seat !== null && isKnowing(state, seat));
  const { rules, ansage, tricks, currentTrick } = state;
  // Bis die Ansage fertig ist, sehen nur die Ansager ihre Karten (REGELN 3.2).
  const seesHand =
    seat !== null && (state.phase === 'playing' || finished || isAnsager(state, seat));
  const geberSeesStock = seat === state.dealer && rules.dealerSeesStock;
  const role = seat === null ? null : roleOf(state, seat);
  const lastTrick = currentTrick.cards.length === 0 ? (tricks.at(-1) ?? null) : null;
  const firstStaysOpen = rules.blind && rules.ersterStichOffen && tricks.length === 1;
  return {
    phase: state.phase,
    dealer: state.dealer,
    turn: state.turn,
    hand: seesHand ? [...state.hands[seat]!] : [],
    handSizes: state.hands.map((h) => h.length),
    role,
    knows,
    schlag: knows ? ansage.schlag : null,
    trumpf: knows ? ansage.trumpf : null,
    ansage: {
      step: ansage.step,
      schlagSaid: ansage.schlag !== null,
      trumpfSaid: ansage.trumpf !== null,
      swapped: ansage.swapped,
      schoenereBy: [...ansage.schoenereBy],
    },
    cutCard: role === 'abheber' || geberSeesStock ? state.cutCard : null,
    stockTop: geberSeesStock ? (state.stock[0] ?? null) : null,
    keptBy: state.kept.map((k) => k.seat),
    question: questionViewFor(state.question, seat),
    bidding: {
      ...state.bidding,
      history: state.bidding.history.map((b) => ({ ...b })),
    },
    currentTrick: { leader: currentTrick.leader, cards: [...currentTrick.cards] },
    lastTrick,
    openFirstTrick: firstStaysOpen ? tricks[0]! : null,
    tricks: finished ? tricks.map((t) => ({ ...t, cards: [...t.cards] })) : null,
    tricksWon: tricksWon(state),
    legalActions: seat === null ? [] : legalActions(state, seat),
    result: state.result,
  };
}

/** Die Sicht eines Sitzes auf den ganzen Tisch (`null` = Zuschauer). */
export function tableViewFor(table: TableState, viewer: Seat | null): TableView {
  return {
    you: viewer,
    rules: table.rules,
    seats: table.seats.map((p) => (p ? { ...p } : null)),
    dealer: table.dealer,
    handNo: table.handNo,
    match: {
      ...table.match,
      score: [table.match.score[0], table.match.score[1]],
      gestrichen: gestrichen(table.match.score, table.rules.targetScore),
    },
    matches: table.matches.map((m) => ({ ...m })),
    hand: table.hand ? handViewFor(table.hand, viewer) : null,
    history: table.history.map((h) => ({ ...h })),
  };
}
