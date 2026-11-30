import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  type Action,
  type CompletedTrick,
  DEFAULT_RULES,
  type HandState,
  SEATS,
  applyAction,
  dealHand,
  handViewFor,
  legalActions,
  pendingSeats,
} from '@schafkopf/core';
import {
  type AskKind,
  RULE_IDS,
  type TutorInput,
  advise,
  currentAsk,
  optionKey,
  questionsFor,
  review,
} from '../src';

/** Ein Spielverlauf, in dem jeder die erste erlaubte Aktion nimmt (nie bieten). */
function* positions(
  seed: number,
): Generator<{ state: HandState; seat: number; history: CompletedTrick[] }> {
  let state = dealHand(DEFAULT_RULES, seed % SEATS, [seed, 4, 4, 2]);
  while (state.phase !== 'finished') {
    const seat = pendingSeats(state)[0]!;
    yield { state, seat, history: state.tricks };
    const action = legalActions(state, seat).find((a) => a.type !== 'bieten')!;
    const r = applyAction(state, { ...action, seat } as Action);
    if (!r.ok) throw new Error(r.error);
    state = r.state;
  }
}

const inputOf = (p: { state: HandState; seat: number; history: CompletedTrick[] }): TutorInput => ({
  view: handViewFor(p.state, p.seat),
  rules: DEFAULT_RULES,
  seat: p.seat,
  history: p.history,
});

describe('Trainer (W16)', () => {
  it('jede Kennung steht in docs/STRATEGIEN-WATTEN.md und im Bot „Normal“', () => {
    const doc = readFileSync(
      new URL('../../../docs/STRATEGIEN-WATTEN.md', import.meta.url),
      'utf8',
    );
    const bot = readFileSync(new URL('../../bots/src/normalBot.ts', import.meta.url), 'utf8');
    for (const id of RULE_IDS) {
      expect(doc, id).toContain(`\`${id}\``);
      expect(bot, id).toContain(id);
    }
  });

  it('rät in jeder Lage etwas Erlaubtes; die Frage passt zur Lage', () => {
    let asked = new Set<AskKind>();
    for (let seed = 1; seed <= 6; seed++) {
      for (const p of positions(seed)) {
        const input = inputOf(p);
        const ask = currentAsk(input);
        if (!ask) continue;
        asked.add(ask);
        const advice = advise(input, ask, { samples: 24 })!;
        expect(advice, ask).not.toBeNull();
        const legal = new Set(
          input.view.legalActions.map((a) =>
            optionKey(
              a.type === 'play'
                ? { type: 'card', card: a.card }
                : a.type === 'respond'
                  ? a.raise
                    ? { type: 'respond', accept: a.accept, raise: true }
                    : { type: 'respond', accept: a.accept }
                  : (a as never),
            ),
          ),
        );
        if (ask === 'card' || ask === 'respond')
          expect(legal.has(optionKey(advice.recommended))).toBe(true);
        expect(advice.reasons.length).toBeLessThanOrEqual(2);
        expect(questionsFor(input).some((q) => q.ask === ask)).toBe(true);
      }
    }
    asked = new Set([...asked]);
    expect([...asked]).toEqual(expect.arrayContaining(['schlag', 'trumpf', 'card']));
  });

  it('sieht nur die eigene Sicht: andere verdeckte Karten, dieselbe Antwort', () => {
    // Zwei Runden, in denen Platz 1 dieselben Karten hat, die anderen aber nicht.
    const a = dealHand(DEFAULT_RULES, 0, 11);
    const others = [0, 2, 3].flatMap((s) => a.hands[s]!);
    const shuffled = [...others].reverse();
    const b: HandState = {
      ...a,
      hands: a.hands.map((h, s) => (s === 1 ? h : shuffled.splice(0, h.length))),
    };
    const ia: TutorInput = { view: handViewFor(a, 1), rules: DEFAULT_RULES, seat: 1, history: [] };
    const ib: TutorInput = { view: handViewFor(b, 1), rules: DEFAULT_RULES, seat: 1, history: [] };
    expect(ia.view).toEqual(ib.view);
    expect(advise(ia, 'schlag', { samples: 30 })).toEqual(advise(ib, 'schlag', { samples: 30 }));
  });

  it('Ansage: mit Paar und Weli nennt er die Faustregel', () => {
    const s = dealHand(DEFAULT_RULES, 0, 1);
    const hands = s.hands.map((h) => [...h]);
    hands[1] = ['EO', 'GO', 'HA', 'S9', 'E7'];
    const pool = s.hands.flat().filter((c) => !hands[1]!.includes(c));
    for (const seat of [0, 2, 3]) hands[seat] = pool.splice(0, 5);
    const state: HandState = { ...s, hands };
    const advice = advise(
      { view: handViewFor(state, 1), rules: DEFAULT_RULES, seat: 1, history: [] },
      'schlag',
      { samples: 60 },
    )!;
    expect(advice.reasons.map((r) => r.id)).toContain('ansage-schlag-meiste');
    expect(advice.recommended).toEqual({ type: 'schlag', rank: 'O' });
    expect(advice.hint.key).toBe('denkanstoss.ansage-schlag-meiste');
  });

  it('ohne alle Stiche rechnet er nicht, sondern nimmt die Faustregel', () => {
    for (const p of positions(3)) {
      if (p.state.tricks.length === 2 && currentAsk(inputOf(p)) === 'card') {
        const advice = advise({ ...inputOf(p), history: [] }, 'card')!;
        expect(advice.basis).toBe('faustregel');
        expect(advice.options.every((o) => o.points === null)).toBe(true);
        return;
      }
    }
  });

  it('bewertet: die Empfehlung ist gut, ein teurer Zug ein Fehler', () => {
    let checked = 0;
    for (let seed = 1; seed <= 10 && checked < 5; seed++) {
      for (const p of positions(seed)) {
        const input = inputOf(p);
        if (currentAsk(input) !== 'card') continue;
        const advice = advise(input, 'card', { samples: 60 })!;
        const good = review(input, advice.recommended, { samples: 60 })!;
        expect(good.verdict).toBe('gut');
        const worst = advice.options.at(-1)!;
        const bad = review(input, worst.option, { samples: 60 })!;
        expect(bad.lossPoints).toBeGreaterThanOrEqual(0);
        if (bad.verdict === 'fehler') expect(bad.mention).toBe(true);
        checked++;
        break;
      }
    }
    expect(checked).toBeGreaterThan(0);
  });

  it('antwortet schnell genug für den Browser (im Schnitt unter 150 ms)', () => {
    let total = 0;
    let n = 0;
    for (let seed = 20; seed < 24; seed++) {
      for (const p of positions(seed)) {
        const input = inputOf(p);
        const ask = currentAsk(input);
        if (!ask) continue;
        const t = performance.now();
        advise(input, ask);
        total += performance.now() - t;
        n++;
      }
    }
    expect(total / n).toBeLessThan(150 * (process.env.CI ? 2 : 1));
  });
});
