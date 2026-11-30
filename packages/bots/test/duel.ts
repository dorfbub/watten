/**
 * Gepaarter Vergleich zweier Bots (wie im Schafkopf): Dieselben Partien werden zweimal gespielt,
 * einmal sitzt Bot A auf den Plätzen 0 und 2, einmal auf 1 und 3. So gleicht sich das Kartenglück
 * aus, und übrig bleibt der Unterschied im Spiel.
 */

import {
  type Bot,
  DEFAULT_RULES,
  type RuleSet,
  SEATS,
  type TableState,
  applyTableAction,
  createTable,
  handViewFor,
  pendingSeats,
  startHand,
} from '@schafkopf/core';

export type MakeBot = (seed: number) => Bot;

export interface DuelResult {
  /** Gewonnene Partien von A (von allen gespielten). */
  matchesA: number;
  matches: number;
  /** Punkte von A minus Punkte von B über alle Runden. */
  pointDiff: number;
  hands: number;
}

/** Spielt eine Partie; `aTeam` ist das Team von Bot A. Liefert Sieger und Punkte je Team. */
function playMatch(seed: number, makeA: MakeBot, makeB: MakeBot, aTeam: 0 | 1, rules: RuleSet) {
  const bots: Bot[] = Array.from({ length: SEATS }, (_, s) =>
    s % 2 === aTeam ? makeA(seed * 10 + s) : makeB(seed * 10 + s),
  );
  let table: TableState = createTable(rules);
  table = {
    ...table,
    seats: table.seats.map((_, s) => ({ name: `B${s}`, kind: 'bot' as const, connected: true })),
  };
  let n = 0;
  while (table.matches.length === 0) {
    const started = startHand(table, [seed, n++, 17, 4]);
    if (!started.ok) throw new Error(started.error);
    table = started.table;
    while (table.hand!.phase !== 'finished') {
      const seat = pendingSeats(table.hand!)[0]!;
      const action = bots[seat]!.decide(handViewFor(table.hand!, seat), table.rules);
      const r = applyTableAction(table, { ...action, seat });
      if (!r.ok) throw new Error(`Bot auf ${seat} (${JSON.stringify(action)}): ${r.error}`);
      table = r.table;
    }
  }
  const m = table.matches[0]!;
  return { winner: m.winner, score: m.score, hands: n };
}

export function duel(
  makeA: MakeBot,
  makeB: MakeBot,
  pairs: number,
  rules: RuleSet = DEFAULT_RULES,
  firstSeed = 1,
): DuelResult {
  const result: DuelResult = { matchesA: 0, matches: 0, pointDiff: 0, hands: 0 };
  for (let i = 0; i < pairs; i++) {
    for (const aTeam of [0, 1] as const) {
      const r = playMatch(firstSeed + i, makeA, makeB, aTeam, rules);
      result.matches++;
      result.hands += r.hands;
      if (r.winner === aTeam) result.matchesA++;
      result.pointDiff += r.score[aTeam] - r.score[1 - aTeam]!;
    }
  }
  return result;
}
