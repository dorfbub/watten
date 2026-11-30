/**
 * Eine Runde Watten: (Abheben) → Ansage → Stiche → Ergebnis (Entwurf, Abschnitt 5).
 *
 * Der Zustand ist ein reines Datenobjekt, `applyAction` eine reine Funktion:
 * (Zustand, Aktion) → neuer Zustand oder Regelfehler. Kein I/O, keine Zeit, Zufall nur aus dem
 * Seed.
 *
 * Gerüst (W3): Typen und Sitzfolge; gegeben wird in `deal.ts`. Ansage und Stiche folgen in W5a,
 * Bieten in W5b.
 */

import type { Seed } from '../rng';
import type { Card, Rank, Suit } from './cards';
import type { BiddingState, Question } from './questions';
import type { RuleSet } from './rules';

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
  schlag: Rank | null;
  trumpf: Suit | null;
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
  schlag: Rank;
  trumpf: Suit;
  /** Stiche je Team. */
  tricks: [number, number];
  /** Rundenwert am Ende (für die Anzeige „um 4 gespielt“). */
  value: number;
}

export type PlayerAction =
  | { type: 'schlag'; rank: Rank }
  | { type: 'trumpf'; suit: Suit }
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

/** Platzhalter bis W5a: Noch ist keine Aktion umgesetzt, jede wird abgelehnt. */
export const applyAction: (state: HandState, action: Action) => ActionResult = () => ({
  ok: false,
  error: 'wrong_phase',
});
