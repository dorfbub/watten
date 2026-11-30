import { describe, expect, it } from 'vitest';
import {
  type TableState,
  applyTableAction,
  createTable,
  handViewFor,
  isPlausibleTable,
  pendingSeats,
  startHand,
} from '../../src';

const seated = (): TableState => {
  const t = createTable();
  return {
    ...t,
    seats: t.seats.map((_, i) => ({ name: `S${i}`, kind: 'human', connected: true })),
  };
};

/** Spielt mit dem jeweils ersten erlaubten Zug (ohne Bieten), bis `stop` gilt. */
function playUntil(table: TableState, stop: (t: TableState) => boolean): TableState {
  let t = table;
  for (let i = 0; i < 500 && !stop(t); i++) {
    if (!t.hand || t.hand.phase === 'finished') {
      const started = startHand(t, [i, 1, 2, 3]);
      if (!started.ok) throw new Error(started.error);
      t = started.table;
      continue;
    }
    const seat = pendingSeats(t.hand)[0]!;
    const action = handViewFor(t.hand, seat).legalActions.find((a) => a.type !== 'bieten')!;
    const r = applyTableAction(t, { ...action, seat });
    if (!r.ok) throw new Error(r.error);
    t = r.table;
  }
  return t;
}

/** Ein Tisch als lose JSON-Daten, damit die Fälle ihn beliebig beschädigen können. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Loose = Record<string, any>;
const copy = (t: TableState) => JSON.parse(JSON.stringify(t)) as Loose;

describe('isPlausibleTable (Speicherstand, Entwurf 9.3)', () => {
  it('Lobby, laufende Runde, fertige Runde und fertige Partie sind plausibel', () => {
    expect(isPlausibleTable(copy(createTable()))).toBe(true);
    const running = playUntil(seated(), (t) => t.hand?.phase === 'playing');
    expect(isPlausibleTable(copy(running))).toBe(true);
    const done = playUntil(running, (t) => t.hand?.phase === 'finished');
    expect(isPlausibleTable(copy(done))).toBe(true);
    const match = playUntil(done, (t) => t.matches.length === 1);
    expect(isPlausibleTable(copy(match))).toBe(true);
    expect(match.match.winner).not.toBeNull();
  });

  const running = () => copy(playUntil(seated(), (t) => t.hand?.phase === 'playing'));
  const cases: [string, (t: Loose) => unknown][] = [
    ['kein Objekt', () => 'Tisch'],
    ['drei Plätze', (t) => ({ ...t, seats: t.seats.slice(0, 3) })],
    [
      'Spieler ohne Namen',
      (t) => ({ ...t, seats: [{ kind: 'human', connected: true }, ...t.seats.slice(1)] }),
    ],
    ['negativer Spielstand', (t) => ({ ...t, match: { ...t.match, score: [-2, 0] } })],
    ['halbe Punkte', (t) => ({ ...t, match: { ...t.match, score: [1.5, 0] } })],
    ['Sieger mit zu wenig Punkten', (t) => ({ ...t, match: { ...t.match, winner: 1 } })],
    ['beide über dem Ziel', (t) => ({ ...t, match: { ...t.match, score: [15, 16], winner: 0 } })],
    [
      'Geber der Runde weicht ab',
      (t) => ({ ...t, hand: { ...t.hand, dealer: (t.dealer + 1) % 4 } }),
    ],
    ['unbekannte Phase', (t) => ({ ...t, hand: { ...t.hand, phase: 'bidding' } })],
    [
      'sechs Karten auf der Hand',
      (t) => ({
        ...t,
        hand: { ...t.hand, hands: [[...t.hand.hands[0], 'EA'], ...t.hand.hands.slice(1)] },
      }),
    ],
    [
      'Ergebnis ohne Rundenende',
      (t) => ({
        ...t,
        hand: {
          ...t.hand,
          result: {
            winner: 0,
            points: 2,
            reason: 'stiche',
            schlag: 'O',
            trumpf: 'herz',
            tricks: [3, 0],
            value: 2,
          },
        },
      }),
    ],
    ['Runde ohne Protokoll', (t) => ({ ...t, logs: [] })],
    ['Runde in der Lobby', (t) => ({ ...t, handNo: 0 })],
    ['zu viele Protokolle', (t) => ({ ...t, logs: Array.from({ length: 101 }, () => t.logs[0]) })],
    ['Schafkopf-Regeln', (t) => ({ ...t, rules: { ...t.rules, variant: 'schafkopf' } })],
    [
      'bayerisch (erst ab W4)',
      (t) => ({ ...t, rules: { ...t.rules, variant: 'bayerisch', blind: false } }),
    ],
    [
      'Feld fehlt',
      (t) => {
        const r = { ...t };
        delete r.matches;
        return r;
      },
    ],
  ];

  it.each(cases)('%s → nicht plausibel', (_name, damage) => {
    expect(isPlausibleTable(damage(running()))).toBe(false);
  });
});
