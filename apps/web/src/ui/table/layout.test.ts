import { DEFAULT_RULES } from '@schafkopf/core';
import { describe, expect, it } from 'vitest';
import { cardMark, positionOf, sortHand } from './layout';

describe('Hand-Sortierung', () => {
  const hand = ['H7', 'GA', 'S6', 'HA', 'E10', 'H10'] as const;

  it('blind: nur nach Farbe und natürlicher Reihenfolge, nichts verrät den Trumpf', () => {
    expect(sortHand(hand, { schlag: null, trumpf: null }, DEFAULT_RULES)).toEqual([
      'E10',
      'GA',
      'HA',
      'H10',
      'H7',
      'S6',
    ]);
  });

  it('wissend: Guate, Rechter, weitere Schläge, Trümpfe, dann die Farben', () => {
    // Schlag Zehner, Trumpf Herz: Rechter H10, Guate HU (fehlt), weiterer Schlag E10.
    expect(sortHand(hand, { schlag: '10', trumpf: 'herz' }, DEFAULT_RULES)).toEqual([
      'H10',
      'E10',
      'HA',
      'H7',
      'GA',
      'S6',
    ]);
  });
});

describe('Markierung für Wissende', () => {
  it('Guate, Rechter und weitere Schläge; ohne Wissen nichts', () => {
    const k = { schlag: '10', trumpf: 'herz' } as const;
    expect(cardMark('HU', k, DEFAULT_RULES)).toBe('guate');
    expect(cardMark('H10', k, DEFAULT_RULES)).toBe('rechter');
    expect(cardMark('E10', k, DEFAULT_RULES)).toBe('schlag');
    expect(cardMark('HA', k, DEFAULT_RULES)).toBeNull();
    expect(cardMark('HU', { schlag: null, trumpf: null }, DEFAULT_RULES)).toBeNull();
  });

  it('Schlag Weli: die Weli ist der Rechte', () => {
    expect(cardMark('S6', { schlag: '6', trumpf: 'eichel' }, DEFAULT_RULES)).toBe('rechter');
  });
});

describe('Sitzordnung', () => {
  it('der Partner sitzt gegenüber', () => {
    expect(positionOf(2, 0)).toBe('top');
    expect(positionOf(1, 0)).toBe('left');
    expect(positionOf(0, 3)).toBe('left');
  });
});
