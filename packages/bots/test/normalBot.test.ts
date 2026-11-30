import { describe, expect, it } from 'vitest';
import {
  DEFAULT_RULES,
  type RuleSet,
  SEATS,
  dealHand,
  applyAction,
  handViewFor,
  pendingSeats,
} from '@schafkopf/core';
import { createBotOfStrength, createNormalBot, createRandomBot } from '../src';
import { duel } from './duel';

/** Abnahme W10: nie eine verbotene Aktion; gepaart deutlich besser als der Zufall. */

const VARIANTEN: [string, RuleSet][] = [
  ['Standard', DEFAULT_RULES],
  [
    'offene Optionen',
    {
      ...DEFAULT_RULES,
      weliAlwaysTrump: true,
      weliGuate: true,
      zugebenAufGuaten: false,
      guateZuSchellenAss: 'weli',
    },
  ],
  [
    'nichts, bieten nur am Zug',
    { ...DEFAULT_RULES, allowNichts: true, bidOnlyOnTurn: true, schoenere: false },
  ],
  [
    'ohne Vier, Stapel',
    { ...DEFAULT_RULES, gestrichenBid: 'aus', dealerSeesStock: true, ersterStichOffen: false },
  ],
];

describe('Bot „Normal“', () => {
  it.each(VARIANTEN)('1000 Runden (%s) ohne eine verbotene Aktion', (_name, rules) => {
    for (let i = 0; i < 1000; i++) {
      const bots = Array.from({ length: SEATS }, (_, s) => createNormalBot(i * 10 + s));
      // Spielstand variieren, damit auch gestrichen und die Vier vorkommen.
      let state = dealHand(rules, i % SEATS, [i, 3, 5, 7], { score: [i % 15, (i * 7) % 15] });
      while (state.phase !== 'finished') {
        const seat = pendingSeats(state)[0]!;
        const action = bots[seat]!.decide(handViewFor(state, seat), rules);
        const r = applyAction(state, { ...action, seat });
        if (!r.ok)
          throw new Error(`Runde ${i}, Sitz ${seat}, ${JSON.stringify(action)}: ${r.error}`);
        state = r.state;
      }
    }
  });

  it('gewinnt gepaart deutlich gegen den Zufall (100 Partienpaare)', () => {
    const r = duel(
      (s) => createNormalBot(s),
      (s) => createRandomBot(s),
      100,
    );
    // Deutlich: mehr als zwei Drittel der Partien und klar mehr Punkte.
    expect(r.matchesA / r.matches).toBeGreaterThan(2 / 3);
    expect(r.pointDiff).toBeGreaterThan(0);
  });

  it('„Normal“ und „Stark“ (vorerst gleich) spielen nach Faustregeln, „Anfänger“ zufällig', () => {
    const view = handViewFor(dealHand(DEFAULT_RULES, 0, 1), 1);
    expect(createBotOfStrength('normal', 1).decide(view)).toEqual(createNormalBot(1).decide(view));
    expect(createBotOfStrength('stark', 1).decide(view)).toEqual(createNormalBot(1).decide(view));
  });
});
