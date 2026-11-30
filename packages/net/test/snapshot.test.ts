import { describe, expect, it } from 'vitest';
import { createRandomBot } from '@schafkopf/bots';
import {
  ClientSession,
  HOST_SNAPSHOT_VERSION,
  HostSession,
  type HostTransport,
  createLoopbackPair,
  parseHostSnapshot,
} from '../src';
import { pendingSeats } from '@schafkopf/core';
import { firstAction, seedForDealer } from './helpers';

/** Sitz 0 (Anna) gibt, Sitz 1 (Bene) sagt den Schlag an. */
const SEED = seedForDealer(0);

function hostOptions(seed = SEED) {
  const queue: (() => void)[] = [];
  return {
    options: {
      createBot: (seat: number) => createRandomBot(seed * 10 + seat),
      seed: () => seed,
      schedule: (fn: () => void) => void queue.push(fn),
    },
    flush: () => {
      while (queue.length > 0) queue.shift()!();
    },
  };
}

function join(host: HostSession, name: string, clientId = name) {
  const pair = createLoopbackPair();
  host.addTransport(pair.host);
  return new ClientSession(pair.client, { name, clientId });
}

/** Wie im Browser: als JSON gespeichert und wieder gelesen. */
function roundTrip(host: HostSession): unknown {
  return JSON.parse(JSON.stringify(host.exportSnapshot()));
}

/** Ein laufendes Spiel mit Anna (Gastgeberin), Bene und zwei Bots, mitten im ersten Stich. */
function runningTable() {
  const { options, flush } = hostOptions();
  const host = new HostSession({ ...options, roomId: 'k7m2xp' });
  const anna = join(host, 'Anna', 'id-anna');
  const bene = join(host, 'Bene', 'id-bene');
  host.start();
  // Die Menschen sagen an und spielen, bis der erste Stich angefangen ist.
  for (let step = 0; step < 50; step++) {
    flush();
    const hand = host.getTable().hand!;
    if (hand.phase === 'playing' && hand.currentTrick.cards.length > 0) break;
    const pending = pendingSeats(hand);
    const client = pending.includes(0) ? anna : pending.includes(1) ? bene : null;
    if (client) client.act(firstAction(client.getSnapshot().view!.hand!));
  }
  const hand = host.getTable().hand!;
  expect(hand.phase).toBe('playing');
  expect(hand.currentTrick.cards.length).toBeGreaterThan(0);
  return { host, anna, bene, flush };
}

describe('Speicherstand des Hosts', () => {
  it('ein Gast mit alter clientId bekommt nach dem Laden seinen Platz und dieselbe Hand', () => {
    const { host, bene } = runningTable();
    const before = bene.getSnapshot().view!;
    const saved = roundTrip(host);
    host.close(); // Gastgeber lädt neu: alter Host weg

    const snapshot = parseHostSnapshot(saved);
    expect(snapshot).not.toBeNull();
    const { options } = hostOptions();
    const restored = HostSession.restore(snapshot!, options);
    expect(restored.roomId).toBe('k7m2xp');
    expect(restored.getTable().seats.map((s) => s?.connected)).toEqual([false, false, true, true]);

    const back = join(restored, 'Bene', 'id-bene');
    const view = back.getSnapshot().view!;
    expect(back.getSnapshot().seat).toBe(1);
    expect(view.hand!.hand).toEqual(before.hand!.hand);
    expect(view.match).toEqual(before.match);
    expect(view.handNo).toBe(before.handNo);
  });

  it('nach dem Laden geht das Spiel mit Gastgeber und Bots weiter', () => {
    const { host, anna } = runningTable();
    const cardsBefore = anna.getSnapshot().view!.hand!.hand;
    const { options, flush } = hostOptions();
    const restored = HostSession.restore(parseHostSnapshot(roundTrip(host))!, options);
    host.close();

    const annaBack = join(restored, 'Anna', 'id-anna');
    const beneBack = join(restored, 'Bene', 'id-bene');
    expect(annaBack.getSnapshot().view!.hand!.hand).toEqual(cardsBefore);
    for (let step = 0; step < 200; step++) {
      flush();
      const hand = restored.getTable().hand!;
      if (hand.phase === 'finished') break;
      const pending = pendingSeats(hand);
      const client = pending.includes(0) ? annaBack : pending.includes(1) ? beneBack : null;
      if (!client) throw new Error('Bots haben nach dem Laden nicht gezogen');
      client.act(firstAction(client.getSnapshot().view!.hand!));
    }
    const table = restored.getTable();
    expect(table.hand!.phase).toBe('finished');
    expect(table.match.score[table.hand!.result!.winner]).toBe(table.hand!.result!.points);
  });

  it('nach dem Laden sucht der Host wieder nach seinen Gästen', () => {
    const { host } = runningTable();
    const { options } = hostOptions();
    const restored = HostSession.restore(parseHostSnapshot(roundTrip(host))!, options);
    const calls: boolean[] = [];
    const transport: HostTransport = {
      onMessage: null,
      onLeave: null,
      listen: () => {},
      send: () => {},
      close: () => {},
      setDiscoverable: (value) => void calls.push(value),
    };
    restored.addTransport(transport);
    expect(restored.isDiscoverable()).toBe(true);
    expect(calls).not.toContain(false);
  });

  it('ein Tisch aus der Lobby lässt sich fortsetzen', () => {
    const { options } = hostOptions();
    const host = new HostSession({ ...options, roomId: null });
    join(host, 'Anna', 'id-anna');
    join(host, 'Bene', 'id-bene');
    const restored = HostSession.restore(parseHostSnapshot(roundTrip(host))!, options);
    expect(restored.roomId).toBeNull();
    const bene = join(restored, 'Bene', 'id-bene');
    expect(bene.getSnapshot().seat).toBe(1);
    const neu = join(restored, 'Cilli', 'id-cilli');
    expect(neu.getSnapshot().seat).toBe(2);
  });

  describe('beschädigte oder fremde Stände werden verworfen', () => {
    const good = () => roundTrip(runningTable().host) as Record<string, unknown>;
    const table = (s: Record<string, unknown>) => s.table as Record<string, unknown>;
    const hand = (s: Record<string, unknown>) => table(s).hand as Record<string, unknown>;
    const match = (s: Record<string, unknown>) => table(s).match as Record<string, unknown>;

    const cases: [string, (s: Record<string, unknown>) => unknown][] = [
      ['kein Objekt', () => 'kaputt'],
      ['null', () => null],
      ['andere Version', (s) => ({ ...s, v: HOST_SNAPSHOT_VERSION + 1 })],
      ['ohne Version', (s) => ({ ...s, v: undefined })],
      ['Tisch fehlt', (s) => ({ ...s, table: undefined })],
      ['Raum-Code mit Sonderzeichen', (s) => ({ ...s, roomId: '<script>' })],
      ['falsche Zahl an Plätzen', (s) => ({ ...s, table: { ...table(s), seats: [null] } })],
      [
        'Spielstand negativ',
        (s) => ({ ...s, table: { ...table(s), match: { ...match(s), score: [-1, 0] } } }),
      ],
      [
        'Spielstand über dem Ziel ohne Sieger',
        (s) => ({ ...s, table: { ...table(s), match: { ...match(s), score: [15, 0] } } }),
      ],
      [
        'Sieger ohne erreichtes Ziel',
        (s) => ({ ...s, table: { ...table(s), match: { ...match(s), winner: 0 } } }),
      ],
      [
        'Partie fehlt (ältere Version)',
        (s) => ({ ...s, table: { ...table(s), match: undefined } }),
      ],
      [
        'Kontostände statt Partie (Schafkopf-Stand)',
        (s) => {
          const rest = { ...table(s), balances: [0, 0, 0, 0] };
          delete (rest as Record<string, unknown>).match;
          return { ...s, table: rest };
        },
      ],
      [
        'unbekannte Variante',
        (s) => ({
          ...s,
          table: { ...table(s), rules: { ...(table(s).rules as object), variant: 'toString' } },
        }),
      ],
      [
        'bayerisch (noch nicht umgesetzt)',
        (s) => ({
          ...s,
          table: { ...table(s), rules: { ...(table(s).rules as object), variant: 'bayerisch' } },
        }),
      ],
      [
        'Übertrag passt nicht zum Spielstand',
        (s) => ({ ...s, table: { ...table(s), hand: { ...hand(s), carry: { score: [3, 0] } } } }),
      ],
      [
        'Spielziel fehlt (ältere Version)',
        (s) => {
          const rules = { ...(table(s).rules as Record<string, unknown>) };
          delete rules.targetScore;
          return { ...s, table: { ...table(s), rules } };
        },
      ],
      [
        'Runde weicht vom Protokoll ab (Karte getauscht)',
        (s) => {
          const hands = (hand(s).hands as string[][]).map((h) => [...h]);
          [hands[0]![0], hands[1]![0]] = [hands[1]![0]!, hands[0]![0]!];
          return { ...s, table: { ...table(s), hand: { ...hand(s), hands } } };
        },
      ],
      ['Geber außerhalb', (s) => ({ ...s, table: { ...table(s), dealer: 9 } })],
      [
        'unbekannte Karte',
        (s) => ({
          ...s,
          table: { ...table(s), hand: { ...hand(s), hands: [['XX'], [], [], []] } },
        }),
      ],
      [
        'Spiel aus älterer Version (Feld fehlt)',
        (s) => {
          const rest = { ...hand(s) };
          delete rest.result;
          return { ...s, table: { ...table(s), hand: rest } };
        },
      ],
      ['Regeln fehlen', (s) => ({ ...s, table: { ...table(s), rules: {} } })],
      ['Platz-Zuordnung kaputt', (s) => ({ ...s, seatByClient: [['id-anna', 7]] })],
      ['Platz-Zuordnung auf Bot', (s) => ({ ...s, seatByClient: [['id-anna', 2]] })],
      ['Bot-Platz ohne Bot', (s) => ({ ...s, botSeats: [0] })],
      ['Bot ohne Bot-Platz', (s) => ({ ...s, botSeats: [] })],
      ['Bestätigung fehlt', (s) => ({ ...s, requireApproval: undefined })],
      ['Bekannte kaputt', (s) => ({ ...s, known: ['id-anna', 7] })],
    ];

    it('der unveränderte Stand ist gültig', () => {
      expect(parseHostSnapshot(good())).not.toBeNull();
    });

    it.each(cases)('%s', (_name, damage) => {
      expect(parseHostSnapshot(damage(good()))).toBeNull();
    });

    it('abgeschnittenes JSON führt nicht zu einem Absturz', () => {
      const text = JSON.stringify(good());
      for (const length of [0, 1, 20, text.length / 2, text.length - 1]) {
        let raw: unknown;
        try {
          raw = JSON.parse(text.slice(0, length));
        } catch {
          raw = undefined;
        }
        expect(parseHostSnapshot(raw)).toBeNull();
      }
    });
  });
});
