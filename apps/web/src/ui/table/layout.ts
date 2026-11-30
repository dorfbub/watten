import {
  type Card,
  type HandView,
  type RuleSet,
  SEATS,
  SUITS,
  type Seat,
  type TableView,
  effectiveSuit,
  guateOf,
  naturalIndex,
  rankOf,
  rechterOf,
  suitOf,
} from '@schafkopf/core';
import { TABLE_TEXT } from '../../i18n/de';

/** Position am Bildschirm relativ zum eigenen Platz; gespielt wird im Uhrzeigersinn. */
export const POSITIONS = ['bottom', 'left', 'top', 'right'] as const;
export type Position = (typeof POSITIONS)[number];

/** Position von `seat` aus Sicht von `me`; der Partner sitzt immer gegenüber (oben). */
export function positionOf(seat: Seat, me: Seat): Position {
  return POSITIONS[(seat - me + SEATS) % SEATS]!;
}

/** Hilfsfunktionen rund um die Sitze, aus Sicht des eigenen Platzes. */
export interface SeatInfo {
  /** Eigener Sitz; Zuschauer sehen den Tisch aus Sicht von Platz 1. */
  me: Seat;
  players: number;
  position(seat: Seat): Position;
  nameOf(seat: Seat): string;
}

export function seatInfo(view: TableView): SeatInfo {
  const me = view.you ?? 0;
  return {
    me,
    players: SEATS,
    position: (seat) => positionOf(seat, me),
    nameOf: (seat) => view.seats[seat]?.name ?? TABLE_TEXT.seatFallback(seat),
  };
}

/** Was eine Karte in dieser Runde ist – nur für Wissende (Entwurf 11, „Kritische erkennbar“). */
export type CardMark = 'guate' | 'rechter' | 'schlag' | null;

export function cardMark(
  card: Card,
  hand: Pick<HandView, 'schlag' | 'trumpf'>,
  rules: RuleSet,
): CardMark {
  if (hand.schlag === null || hand.trumpf === null) return null;
  const ctx = { schlag: hand.schlag, trumpf: hand.trumpf, rules };
  if (card === guateOf(ctx)) return 'guate';
  if (card === rechterOf(ctx)) return 'rechter';
  if (hand.schlag !== '6' && rankOf(card) === hand.schlag) return 'schlag';
  return null;
}

/**
 * Sortiert die Hand aus der eigenen Sicht. Wer Schlag und Trumpf kennt, sieht Guate, Rechten,
 * weitere Schläge und Trümpfe vorne; wer blind spielt, nur Farben in natürlicher Reihenfolge –
 * sonst verriete die Sortierung den Trumpf (Entwurf 7.3).
 */
export function sortHand(
  cards: readonly Card[],
  hand: Pick<HandView, 'schlag' | 'trumpf'>,
  rules: RuleSet,
): Card[] {
  const plain = (c: Card) => 100 + SUITS.indexOf(suitOf(c)) * 10 + naturalIndex(c);
  const key = (c: Card) => {
    if (hand.schlag === null || hand.trumpf === null) return plain(c);
    const mark = cardMark(c, hand, rules);
    if (mark === 'guate') return 0;
    if (mark === 'rechter') return 1;
    if (mark === 'schlag') return 2 + SUITS.indexOf(suitOf(c)) / 10;
    const ctx = { schlag: hand.schlag, trumpf: hand.trumpf, rules };
    if (effectiveSuit(c, ctx) === hand.trumpf) return 10 + naturalIndex(c);
    return plain(c);
  };
  return [...cards].sort((a, b) => key(a) - key(b));
}
