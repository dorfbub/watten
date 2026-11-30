/** Gemeinsame Helfer der Netz-Tests (seit W7 Watten). */

import {
  type HandView,
  type PlayerAction,
  type Seat,
  type SeedInput,
  type TableState,
  SEATS,
  createRng,
} from '@schafkopf/core';

/**
 * Ein Seed, mit dem `dealer` die erste Runde gibt (den ersten Geber bestimmt der Seed). Dann ist
 * `dealer + 1` Vorhand und sagt den Schlag an.
 */
export function seedForDealer(dealer: Seat, from = 1): number {
  for (let seed = from; ; seed++) {
    if (Math.floor(createRng(seed)() * SEATS) === dealer) return seed;
  }
}

/** Der erste erlaubte Zug ohne Bieten: halten, ansagen, Karte – damit Tests nicht abschweifen. */
export function firstAction(view: HandView): PlayerAction {
  const action = view.legalActions.find((a) => a.type !== 'bieten');
  if (!action) throw new Error('Nichts zu tun');
  return action;
}

/** Wie viele Aktionen hat ein Sitz in der laufenden Runde schon gemacht? */
export function movesOf(table: TableState, seat: Seat): number {
  return table.logs.at(-1)!.actions.filter((a) => a.seat === seat).length;
}

export type { SeedInput };
