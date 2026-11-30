/**
 * Rückfragen und Bieten (REGELN 3.7, 4.8, 4.9, 5.3; Entwurf, Abschnitt 6): Eine offene Frage an
 * bestimmte Sitze hält alles andere an, bis jemand daraus antwortet.
 *
 * Hier stehen vorerst nur die Typen; die Umsetzung folgt in W5a (Schönere, Schlagtausch),
 * W5b (Bieten, die Vier) und W4 (Behalten beim Abheben).
 */

import type { Card } from './cards';
import type { Seat, Team } from './hand';

export type Question =
  /** Gebot auf `value`; `to` sind beide Spieler des anderen Teams. */
  | { kind: 'gebot'; from: Seat; value: number; to: Seat[] }
  /** „Es gehen die Vier“ (bayerisch: die Drei); gefragt ist der Ansager des gestrichenen Teams. */
  | { kind: 'vier'; value: 3 | 4; to: [Seat] }
  /** Gefragt ist der jeweils andere Ansager. */
  | { kind: 'schoenere'; from: Seat; to: [Seat] }
  | { kind: 'schlagtausch'; from: Seat; to: [Seat] }
  /** Bayerisches Abheben; `card` steht nur in der Sicht von `to`. */
  | { kind: 'behalten'; card: Card; to: [Seat] };

/** Grundwert einer Runde (fest, keine Option). */
export const BASE_VALUE = 2;

export interface BiddingState {
  /** Aktueller Rundenwert: 2 + angenommene Gebote (bzw. 4 oder 3 nach gehaltener Vier). */
  value: number;
  /** Team, das zuletzt geboten hat (offen oder angenommen); `null` vor dem ersten Gebot. */
  lastTeam: Team | null;
  /** Öffentlicher Verlauf. */
  history: BidRecord[];
}

export interface BidRecord {
  /** Wer geboten hat; `null` = automatische Vier bzw. Drei. */
  seat: Seat | null;
  value: number;
  answer: { seat: Seat; accept: boolean } | null;
  /** Index des Stichs und Karten darin, als geboten wurde. */
  trick: number;
  cardsInTrick: number;
}
