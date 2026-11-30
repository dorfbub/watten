// Über den Paket-Eintrag importiert, damit auch `exports` in package.json geprüft ist.
import {
  type HandResult,
  DEFAULT_RULES,
  dealHand,
  newHandLog,
  replay,
  summarize,
} from '@schafkopf/core/watten';
import { describe, expect, it } from 'vitest';
import { toSeed } from '../../src/rng';

describe('Spielprotokoll (Gerüst)', () => {
  it('hält Regeln, Geber, Seed und Spielstand fest', () => {
    const carry = { score: [4, 2] as [number, number] };
    const log = newHandLog(3, DEFAULT_RULES, 2, 11, carry);
    expect(log).toEqual({
      handNo: 3,
      rules: DEFAULT_RULES,
      dealer: 2,
      seed: toSeed(11),
      carry: { score: [4, 2] },
      actions: [],
    });
    expect(log.carry.score).not.toBe(carry.score);
  });

  it('gibt beim Nachspielen dieselben Karten, auch nach dem Speichern als JSON', () => {
    const log = newHandLog(1, DEFAULT_RULES, 1, 23, { score: [13, 7] });
    const expected = dealHand(DEFAULT_RULES, 1, 23, { score: [13, 7] });
    expect(replay(log)).toEqual(expected);
    expect(replay(JSON.parse(JSON.stringify(log)))).toEqual(expected);
  });

  it('wirft bei einem Protokoll mit unerlaubter Aktion', () => {
    const log = newHandLog(1, DEFAULT_RULES, 0, 1);
    // Eine Karte vor der Ansage ist nie erlaubt.
    log.actions.push({ type: 'play', card: 'EA', seat: 1 });
    expect(() => replay(log)).toThrow('Protokoll ungültig bei Aktion 0');
  });

  it('fasst erst eine fertige Runde zusammen, ohne Karten', () => {
    const log = newHandLog(5, DEFAULT_RULES, 3, 1);
    const state = replay(log);
    expect(summarize(log, state)).toBeNull();
    const result: HandResult = {
      winner: 1,
      points: 2,
      reason: 'stiche',
      schlag: '10',
      trumpf: 'herz',
      tricks: [1, 3],
      value: 2,
    };
    expect(summarize(log, { ...state, phase: 'finished', result })).toEqual({
      handNo: 5,
      dealer: 3,
      result,
    });
  });
});
