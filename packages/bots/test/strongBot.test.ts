import { describe, expect, it } from 'vitest';
import {
  DEFAULT_RULES,
  type RuleSet,
  SEATS,
  applyAction,
  dealHand,
  handViewFor,
  pendingSeats,
} from '@schafkopf/core';
import { createBotOfStrength, createNormalBot, createStrongBot } from '../src';
import { duel } from './duel';

/** Abnahme W11: gepaart besser als „Normal“, schnell genug für den Browser, nie Unerlaubtes. */

const VARIANTEN: [string, RuleSet][] = [
  ['Standard', DEFAULT_RULES],
  [
    'nichts, Weli-Optionen',
    { ...DEFAULT_RULES, allowNichts: true, weliAlwaysTrump: true, weliGuate: true },
  ],
  ['offen (nicht blind)', { ...DEFAULT_RULES, blind: false, ersterStichOffen: false }],
];

describe('Bot „Stark“', () => {
  it.each(VARIANTEN)(
    '300 Runden (%s) ohne eine verbotene Aktion',
    (_name, rules) => {
      for (let i = 0; i < 300; i++) {
        const bots = Array.from({ length: SEATS }, (_, s) =>
          createStrongBot(i * 10 + s, { samples: 12, bidSamples: 16 }),
        );
        let state = dealHand(rules, i % SEATS, [i, 9, 2, 4], { score: [i % 15, (i * 5) % 15] });
        while (state.phase !== 'finished') {
          const seat = pendingSeats(state)[0]!;
          const action = bots[seat]!.decide(handViewFor(state, seat), rules);
          const r = applyAction(state, { ...action, seat });
          if (!r.ok)
            throw new Error(`Runde ${i}, Sitz ${seat}, ${JSON.stringify(action)}: ${r.error}`);
          state = r.state;
        }
      }
    },
    60_000,
  );

  it('gewinnt gepaart mehr Partien als „Normal“ (20 Partienpaare, fester Seed)', () => {
    const r = duel(
      (s) => createStrongBot(s),
      (s) => createNormalBot(s),
      20,
    );
    expect(r.matchesA).toBeGreaterThan(r.matches / 2);
    expect(r.pointDiff).toBeGreaterThan(0);
  }, 120_000);

  it('entscheidet schnell: im Schnitt unter 60 ms, nie über 300 ms', () => {
    let total = 0;
    let max = 0;
    let n = 0;
    for (let i = 0; i < 40; i++) {
      const bots = Array.from({ length: SEATS }, (_, s) => createStrongBot(i * 10 + s));
      let state = dealHand(DEFAULT_RULES, i % SEATS, [i, 1, 1, 8]);
      while (state.phase !== 'finished') {
        const seat = pendingSeats(state)[0]!;
        const t = performance.now();
        const action = bots[seat]!.decide(handViewFor(state, seat), DEFAULT_RULES);
        const ms = performance.now() - t;
        total += ms;
        max = Math.max(max, ms);
        n++;
        state = (applyAction(state, { ...action, seat }) as { ok: true; state: typeof state })
          .state;
      }
    }
    // Der CI-Runner ist etwa halb so schnell.
    const factor = process.env.CI ? 2 : 1;
    expect(total / n).toBeLessThan(60 * factor);
    expect(max).toBeLessThan(300 * factor);
  }, 120_000);

  it('mit Uhr bricht die Suche nach dem Zeitbudget ab', () => {
    let clock = 0;
    const bot = createStrongBot(3, { now: () => (clock += 5), budgetMs: 50, samples: 10_000 });
    const state = dealHand(DEFAULT_RULES, 0, 4);
    // Wer auch immer zuerst handelt: Die Entscheidung kommt trotz riesigem Budget zurück.
    const seat = pendingSeats(state)[0]!;
    expect(bot.decide(handViewFor(state, seat), DEFAULT_RULES)).toBeDefined();
  });

  it('„Stark“ in der Lobby ist dieser Bot', () => {
    const view = handViewFor(dealHand(DEFAULT_RULES, 0, 1), 1);
    expect(createBotOfStrength('stark', 1).decide(view)).toEqual(createStrongBot(1).decide(view));
  });
});
