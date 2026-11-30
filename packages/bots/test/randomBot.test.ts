import { describe, expect, it } from 'vitest';
import {
  type Bot,
  type TableState,
  SEATS,
  applyTableAction,
  createTable,
  handViewFor,
  pendingSeats,
  replay,
  startHand,
} from '@schafkopf/core';
import { createBotOfStrength, createRandomBot } from '../src';

/** Spielt mit vier Bots ganze Partien; jede Entscheidung muss der Kern annehmen. */
function playMatches(seed: number, matches: number, makeBot = createRandomBot) {
  const bots: Bot[] = Array.from({ length: SEATS }, (_, s) => makeBot(seed * 10 + s));
  let table: TableState = createTable();
  table = {
    ...table,
    seats: table.seats.map((_, s) => ({ name: `B${s}`, kind: 'bot', connected: true })),
  };
  const types = new Map<string, number>();
  let n = 0;
  while (table.matches.length < matches) {
    const started = startHand(table, [seed, n, 7, 11]);
    if (!started.ok) throw new Error(started.error);
    table = started.table;
    n++;
    while (table.hand!.phase !== 'finished') {
      const seat = pendingSeats(table.hand!)[0]!;
      const action = bots[seat]!.decide(handViewFor(table.hand!, seat), table.rules);
      types.set(action.type, (types.get(action.type) ?? 0) + 1);
      const result = applyTableAction(table, { ...action, seat });
      if (!result.ok) throw new Error(`Bot auf ${seat}: ${result.error}`);
      table = result.table;
    }
    expect(JSON.stringify(replay(table.logs.at(-1)!))).toBe(JSON.stringify(table.hand));
  }
  return { table, types };
}

describe('Zufallsbot', () => {
  it('spielt 20 ganze Partien ohne einen unerlaubten Zug', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const { table } = playMatches(seed, 1);
      expect(table.matches).toHaveLength(1);
    }
  });

  it('bietet, erhöht und verlangt die Schönere, aber selten', () => {
    const { types } = playMatches(3, 5);
    expect(types.get('bieten') ?? 0).toBeGreaterThan(0);
    expect(types.get('play')!).toBeGreaterThan(10 * (types.get('bieten') ?? 0));
  });

  it('ist bei gleichem Seed gleich', () => {
    const a = playMatches(9, 1).table;
    const b = playMatches(9, 1).table;
    expect(a.history).toEqual(b.history);
  });

  it('alle drei Stärken liefern bis W10/W11 einen spielfähigen Bot', () => {
    for (const strength of ['anfaenger', 'normal', 'stark'] as const) {
      const { table } = playMatches(4, 1, (seed) => createBotOfStrength(strength, Number(seed)));
      expect(table.matches).toHaveLength(1);
    }
  });
});
