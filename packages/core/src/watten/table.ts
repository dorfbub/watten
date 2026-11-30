/**
 * Der Tisch: Sitzplätze, die laufende Partie und die Folge der Runden (Entwurf, Abschnitt 8).
 *
 * Hier stehen vorerst nur die Typen; die Funktionen (`createTable`, `startHand`,
 * `applyTableAction`) folgen in W5b.
 */

import type { HandState, Seat, Team } from './hand';
import type { HandLog, HandSummary } from './log';
import type { RuleSet } from './rules';

export interface PlayerInfo {
  name: string;
  kind: 'human' | 'bot';
  connected: boolean;
}

export interface TableState {
  rules: RuleSet;
  seats: (PlayerInfo | null)[];
  dealer: Seat;
  /** Laufende Nummer der Runde, beginnend bei 1. 0 = noch in der Lobby. */
  handNo: number;
  hand: HandState | null;
  /** Die laufende Partie. */
  match: MatchState;
  /** Fertige Partien des Abends, älteste zuerst. */
  matches: MatchSummary[];
  /** Protokolle der letzten Runden; das letzte gehört zu `hand`. Enthält alle Karten – nur beim Host. */
  logs: HandLog[];
  /** Zusammenfassungen der fertigen Runden, älteste zuerst. */
  history: HandSummary[];
}

export interface MatchState {
  /** Laufende Nummer der Partie, beginnend bei 1. */
  no: number;
  /** Punkte je Team. */
  score: [number, number];
  winner: Team | null;
}

export interface MatchSummary {
  no: number;
  score: [number, number];
  winner: Team;
  /** Anzahl Runden der Partie. */
  hands: number;
  /** Der Verlierer hat keinen Punkt. */
  schneider: boolean;
}
