/**
 * Statistische Prüfung des Mischens (siehe docs/ARCHITEKTUR.md, „Mischen“).
 * Feste Seeds → die Tests sind deterministisch; die Schwellen entsprechen einer
 * Irrtumswahrscheinlichkeit von 0,1 % (eine echte Schieflage fällt trotzdem deutlich auf).
 */
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_RULES,
  type Card,
  type Seed,
  createDeck,
  createRng,
  dealHand,
  isSeed,
  shuffle,
  toSeed,
} from '../src';

/** Obere 99,9-%-Grenze der Chi-Quadrat-Verteilung (Wilson–Hilferty-Näherung). */
function chiSquareLimit(df: number): number {
  const z = 3.0902;
  const c = 2 / (9 * df);
  return df * Math.pow(1 - c + z * Math.sqrt(c), 3);
}

/** Feste Seed-Folge: Seed i ist die Kurzform i·2654435761 + 1 (wird auf 128 Bit gestreut). */
const seedAt = (i: number): Seed => toSeed((i * 2654435761 + 1) >>> 0);

const SHUFFLES = 20_000;
const deck = createDeck('suedtirol');
const N = deck.length; // 33 mit der Weli

describe('xoshiro128** (createRng)', () => {
  it('liefert die Referenzfolge des Original-Algorithmus', () => {
    // Python-Referenzimplementierung nach Blackman/Vigna, Zustand [1, 2, 3, 4].
    const expected = [11520, 0, 5927040, 70819200, 2031721883];
    const rng = createRng([1, 2, 3, 4]);
    expect(Array.from({ length: 5 }, () => Math.round(rng() * 4294967296))).toEqual(expected);
  });

  it('ist deterministisch und der Seed ist JSON-fest', () => {
    const seed = seedAt(7);
    const viaJson: unknown = JSON.parse(JSON.stringify(seed));
    expect(isSeed(viaJson)).toBe(true);
    expect(shuffle(deck, createRng(seed))).toEqual(shuffle(deck, createRng(viaJson as Seed)));
  });

  it('nutzt alle 128 Bit: Seeds, die sich nur in einem Wort unterscheiden, mischen anders', () => {
    const base = shuffle(deck, createRng([1, 2, 3, 4]));
    for (let word = 0; word < 4; word++) {
      const seed: [number, number, number, number] = [1, 2, 3, 4];
      seed[word] = 99;
      expect(shuffle(deck, createRng(seed))).not.toEqual(base);
    }
  });

  it('isSeed lehnt Fremdes ab', () => {
    expect(isSeed([1, 2, 3])).toBe(false);
    expect(isSeed([1, 2, 3, -1])).toBe(false);
    expect(isSeed([1, 2, 3, 1.5])).toBe(false);
    expect(isSeed('abcd')).toBe(false);
  });
});

describe('Mischen ist gleichverteilt', () => {
  const positions = new Map<Card, number[]>(deck.map((c) => [c, new Array(N).fill(0) as number[]]));
  // Je Karte: Sitz 0–3 oder 4 = Reststapel.
  const owners = new Map<Card, number[]>(deck.map((c) => [c, new Array(5).fill(0) as number[]]));

  for (let i = 0; i < SHUFFLES; i++) {
    const shuffled = shuffle(deck, createRng(seedAt(i)));
    shuffled.forEach((c, pos) => positions.get(c)![pos]!++);
    const state = dealHand(DEFAULT_RULES, i % 4, seedAt(i));
    state.hands.forEach((hand, seat) => hand.forEach((c) => owners.get(c)![seat]!++));
    state.stock.forEach((c) => owners.get(c)![4]!++);
  }

  it('jede Karte steht gleich oft an jeder Position (Chi-Quadrat über alle 33×33 Felder)', () => {
    let chi = 0;
    for (const counts of positions.values()) {
      for (const n of counts) chi += (n - SHUFFLES / N) ** 2 / (SHUFFLES / N);
    }
    expect(chi).toBeLessThan(chiSquareLimit(N * (N - 1)));
    expect(chi).toBeGreaterThan(2 * N * (N - 1) - chiSquareLimit(N * (N - 1))); // nicht „zu glatt“
  });

  it('jede Karte kommt gleich oft zu jedem Spieler und in den Reststapel', () => {
    // 5 Karten je Hand, 13 im Reststapel.
    const expected = [5, 5, 5, 5, 13].map((k) => (SHUFFLES * k) / N);
    for (const [c, counts] of owners) {
      let chi = 0;
      counts.forEach((n, i) => (chi += (n - expected[i]!) ** 2 / expected[i]!));
      // 4 Freiheitsgrade, 33 Prüfungen: Grenze für 0,1 % / 33 ≈ 0,003 %.
      expect(chi, `Karte ${c}`).toBeLessThan(26);
    }
  });
});
