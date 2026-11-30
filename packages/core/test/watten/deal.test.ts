import { describe, expect, it } from 'vitest';
import { createRng, shuffle, toSeed } from '../../src/rng';
import {
  type Card,
  type Variant,
  VARIANT_IDS,
  createDeck,
  dealHand,
  defaultRules,
  forehand,
  teamOf,
} from '../../src/watten';

const SEEDS = [0, 1, 2, 42, 4711];
const DEALERS = [0, 1, 2, 3];
const STOCK_SIZE: Record<Variant, number> = { suedtirol: 13, bayerisch: 12 };

/** Der gemischte Stapel, oben zuerst; die letzte Karte liegt unten. */
const mixed = (variant: Variant, seed: number): Card[] =>
  shuffle(createDeck(variant), createRng(seed));

describe('Sitze und Teams', () => {
  it('bilden zwei Teams, Partner gegenüber', () => {
    expect([0, 1, 2, 3].map(teamOf)).toEqual([0, 1, 0, 1]);
  });

  it('setzen die Vorhand links neben den Geber', () => {
    expect(DEALERS.map((dealer) => forehand({ dealer }))).toEqual([1, 2, 3, 0]);
  });
});

describe.each(VARIANT_IDS)('Mischen und Geben (%s)', (variant) => {
  const rules = defaultRules(variant);

  it('ist durch den Seed festgelegt', () => {
    for (const seed of SEEDS) {
      expect(dealHand(rules, 0, seed)).toEqual(dealHand(rules, 0, seed));
      // Zahl und die daraus aufgefüllten vier Wörter sind derselbe Seed.
      expect(dealHand(rules, 0, toSeed(seed))).toEqual(dealHand(rules, 0, seed));
    }
  });

  it('mischt mit verschiedenen Seeds verschieden', () => {
    const decks = SEEDS.map((seed) => JSON.stringify(dealHand(rules, 0, seed).hands));
    expect(new Set(decks).size).toBe(SEEDS.length);
  });

  it('verteilt jede Karte des Blatts genau einmal', () => {
    for (const seed of SEEDS) {
      const state = dealHand(rules, 2, seed);
      const all = [...state.hands.flat(), ...state.stock];
      expect(all.sort()).toEqual(createDeck(variant).sort());
    }
  });

  it('gibt jedem fünf Karten und lässt den Rest liegen', () => {
    const state = dealHand(rules, 0, 7);
    expect(state.hands.map((h) => h.length)).toEqual([5, 5, 5, 5]);
    expect(state.stock).toHaveLength(STOCK_SIZE[variant]);
  });

  it.each(DEALERS)('gibt ab Vorhand erst drei, dann zwei (Geber %i)', (dealer) => {
    const deck = mixed(variant, 99);
    const state = dealHand(rules, dealer, 99);
    for (let i = 0; i < 4; i++) {
      const seat = (dealer + 1 + i) % 4;
      expect(state.hands[seat]).toEqual([
        ...deck.slice(i * 3, i * 3 + 3),
        ...deck.slice(12 + i * 2, 14 + i * 2),
      ]);
    }
    expect(state.stock).toEqual(deck.slice(20));
  });

  it('nimmt die unterste Karte als Abhebekarte und teilt sie nicht aus', () => {
    for (let seed = 0; seed < 50; seed++) {
      const state = dealHand(rules, seed % 4, seed);
      expect(state.cutCard).toBe(mixed(variant, seed).at(-1));
      expect(state.stock.at(-1)).toBe(state.cutCard);
      expect(state.hands.flat()).not.toContain(state.cutCard);
    }
  });

  it('kann jede Karte des Blatts zur Abhebekarte machen', () => {
    const seen = new Set<Card>();
    for (let seed = 0; seed < 1000; seed++) seen.add(dealHand(rules, 0, seed).cutCard);
    expect(seen.size).toBe(createDeck(variant).length);
  });

  it('beginnt mit der Ansage des Schlags durch die Vorhand', () => {
    const state = dealHand(rules, 3, 5);
    expect(state).toMatchObject({
      rules,
      dealer: 3,
      seed: toSeed(5),
      phase: 'ansage',
      turn: 0,
      kept: [],
      question: null,
      tricks: [],
      currentTrick: { leader: 0, cards: [] },
      carry: { score: [0, 0] },
      result: null,
    });
    expect(state.ansage).toEqual({
      step: 'schlag',
      schlag: null,
      trumpf: null,
      swapped: false,
      schoenereBy: [],
      schlagtauschAsked: false,
    });
    expect(state.bidding).toEqual({ value: 2, lastTeam: null, history: [] });
  });

  it('kopiert den Spielstand vom Tisch', () => {
    const carry = { score: [13, 7] as [number, number] };
    const state = dealHand(rules, 0, 1, carry);
    expect(state.carry).toEqual(carry);
    state.carry.score[0] = 0;
    expect(carry.score).toEqual([13, 7]);
  });

  it('teilt keine Listen zwischen zwei Runden', () => {
    const first = dealHand(rules, 0, 1);
    first.carry.score[0] = 9;
    first.bidding.history.push({ seat: 0, value: 3, answer: null, trick: 0, cardsInTrick: 0 });
    first.ansage.schoenereBy.push(1);
    const second = dealHand(rules, 0, 1);
    expect(second.carry.score).toEqual([0, 0]);
    expect(second.bidding.history).toEqual([]);
    expect(second.ansage.schoenereBy).toEqual([]);
  });
});

describe('Weli beim Geben', () => {
  it('kommt nur in Südtirol vor', () => {
    for (let seed = 0; seed < 100; seed++) {
      const state = dealHand(defaultRules('bayerisch'), 0, seed);
      expect([...state.hands.flat(), ...state.stock]).not.toContain('S6');
    }
  });
});
