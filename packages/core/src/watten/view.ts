/**
 * Sichten: das, was ein einzelner Spieler sehen darf (Entwurf, Abschnitt 7). Der Host schickt
 * niemals den vollen Zustand über das Netz, sondern nur `TableView`s. Im Blindwatten sind Schlag
 * und Trumpf ein Geheimnis der beiden Ansager.
 *
 * Hier stehen vorerst nur die Typen; `handViewFor` folgt in W5a, `tableViewFor` in W5b.
 */

import type { Card, Rank, Suit } from './cards';
import type {
  AnsageState,
  CompletedTrick,
  HandPhase,
  HandResult,
  PlayerAction,
  Seat,
  Trick,
} from './hand';
import type { HandSummary } from './log';
import type { BiddingState, Question } from './questions';
import type { RuleSet } from './rules';
import type { MatchState, MatchSummary, PlayerInfo } from './table';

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
  schlag: Rank | null;
  trumpf: Suit | null;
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
