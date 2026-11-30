import { describe, expect, it } from 'vitest';
import {
  type Card,
  RANKS,
  SUITS,
  VARIANT_IDS,
  WELI,
  card,
  createDeck,
  isCard,
  naturalIndex,
  rankOf,
  suitOf,
} from '../../src/watten';

const SEVEN_TO_ACE = ['A', 'K', 'O', 'U', '10', '9', '8', '7'] as const;

describe('Watten-Blatt', () => {
  it('hat bayerisch 32 und in Südtirol 33 verschiedene Karten', () => {
    expect(createDeck('bayerisch')).toHaveLength(32);
    expect(createDeck('suedtirol')).toHaveLength(33);
    for (const variant of VARIANT_IDS) {
      const deck = createDeck(variant);
      expect(new Set(deck).size).toBe(deck.length);
    }
  });

  it('hat je Farbe Sieben bis Ass', () => {
    const deck = createDeck('bayerisch');
    for (const suit of SUITS) {
      expect(deck.filter((c) => suitOf(c) === suit).map(rankOf)).toEqual(SEVEN_TO_ACE);
    }
  });

  it('hat die Weli nur in Südtirol, als einzige Sechs', () => {
    expect(createDeck('bayerisch').filter((c) => rankOf(c) === '6')).toEqual([]);
    expect(createDeck('suedtirol').filter((c) => rankOf(c) === '6')).toEqual([WELI]);
    expect(createDeck('suedtirol')).toEqual([...createDeck('bayerisch'), WELI]);
  });

  it('liefert jedes Mal eine neue Liste', () => {
    createDeck('suedtirol').pop();
    expect(createDeck('suedtirol')).toHaveLength(33);
  });
});

describe('Watten-Kennungen', () => {
  it('bestehen aus Farbkürzel und Rang', () => {
    expect(card('eichel', 'A')).toBe('EA');
    expect(card('gras', 'U')).toBe('GU');
    expect(card('herz', 'O')).toBe('HO');
    expect(card('schellen', '10')).toBe('S10');
    expect(card('schellen', '6')).toBe(WELI);
    expect(WELI).toBe('S6');
  });

  it('lassen sich wieder in Farbe und Rang zerlegen', () => {
    for (const c of createDeck('suedtirol')) expect(card(suitOf(c), rankOf(c))).toBe(c);
    expect(suitOf(WELI)).toBe('schellen');
    expect(rankOf(WELI)).toBe('6');
  });

  it('werden von isCard für alle 33 Karten erkannt', () => {
    for (const c of createDeck('suedtirol')) expect(isCard(c)).toBe(true);
  });

  it.each([
    'E6',
    'G6',
    'H6',
    'X7',
    'E',
    '7',
    'EK ',
    'ek',
    's6',
    'S11',
    '',
    7,
    null,
    undefined,
    ['EA'],
    { card: 'EA' },
  ])('lehnt %j ab', (value) => {
    expect(isCard(value)).toBe(false);
  });
});

describe('natürliche Reihenfolge', () => {
  it('ist A K O U 10 9 8 7 6', () => {
    expect(RANKS).toEqual(['A', 'K', 'O', 'U', '10', '9', '8', '7', '6']);
    const herz: Card[] = ['H7', 'HU', 'H10', 'HA', 'H9', 'HK', 'H8', 'HO'];
    expect([...herz].sort((a, b) => naturalIndex(a) - naturalIndex(b))).toEqual([
      'HA',
      'HK',
      'HO',
      'HU',
      'H10',
      'H9',
      'H8',
      'H7',
    ]);
  });

  it('setzt den Zehner unter den Unter und die Weli unter die Sieben', () => {
    expect(naturalIndex('EU')).toBeLessThan(naturalIndex('E10'));
    expect(naturalIndex('S7')).toBeLessThan(naturalIndex(WELI));
  });
});
