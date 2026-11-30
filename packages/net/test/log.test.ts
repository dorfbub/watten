import { describe, expect, it } from 'vitest';
import { createRandomBot } from '@schafkopf/bots';
import { pendingSeats, replay } from '@schafkopf/core';
import {
  ClientSession,
  DEFAULT_STAND_IN_DELAY_MS,
  HostSession,
  createLoopbackPair,
  parseHostSnapshot,
} from '../src';
import { firstAction } from './helpers';

const BOT_DELAY = 800;

function setup() {
  let now = 0;
  let order = 0;
  const tasks: { at: number; order: number; fn: () => void }[] = [];
  const advance = (ms: number) => {
    const until = now + ms;
    for (;;) {
      tasks.sort((a, b) => a.at - b.at || a.order - b.order);
      const next = tasks[0];
      if (!next || next.at > until) break;
      tasks.shift();
      now = next.at;
      next.fn();
    }
    now = until;
  };
  let seedNo = 0;
  const host = new HostSession({
    createBot: (seat) => createRandomBot(seat + 100),
    seed: () => ++seedNo,
    schedule: (fn, ms) => void tasks.push({ at: now + ms, order: order++, fn }),
    now: () => now,
    botDelayMs: BOT_DELAY,
  });
  const join = (name: string) => {
    const pair = createLoopbackPair();
    host.addTransport(pair.host);
    return new ClientSession(pair.client, {
      name,
      clientId: `id-${name}`,
      now: () => now,
      connectTimeoutMs: 0,
    });
  };
  return { host, join, advance };
}

describe('Spielprotokoll im Netz', () => {
  it('replay stimmt mit dem echten Ablauf überein – auch mit Bot-Vertretung', () => {
    const { host, join, advance } = setup();
    const anna = join('Anna');
    let bene = join('Bene');
    host.start();

    for (let game = 1; game <= 30; game++) {
      // In jedem dritten Spiel fällt Bene aus; ein Bot vertritt ihn.
      let dropped = false;
      for (let step = 0; step < 400; step++) {
        const hand = host.getTable().hand!;
        if (hand.phase === 'finished') break;
        if (game % 3 === 0 && !dropped && hand.phase === 'playing') {
          bene.close();
          dropped = true;
        }
        const pending = pendingSeats(hand);
        const own = pending.includes(0) ? anna : pending.includes(1) && !dropped ? bene : null;
        if (own) own.act(firstAction(own.getSnapshot().view!.hand!));
        else advance(DEFAULT_STAND_IN_DELAY_MS + BOT_DELAY);
      }
      const table = host.getTable();
      expect(table.hand!.phase).toBe('finished');
      expect(replay(table.logs.at(-1)!)).toEqual(table.hand);
      expect(table.history).toHaveLength(game);
      if (dropped) bene = join('Bene');
      host.nextHand();
    }
  });

  it('Mitspieler bekommen den Verlauf erst nach dem Rundenende, ohne Karten', () => {
    const { host, join, advance } = setup();
    const anna = join('Anna');
    host.start();
    expect(anna.getSnapshot().view!.history).toEqual([]);
    for (let step = 0; step < 400 && host.getTable().hand!.phase !== 'finished'; step++) {
      const hand = host.getTable().hand!;
      if (pendingSeats(hand).includes(0)) anna.act(firstAction(anna.getSnapshot().view!.hand!));
      else advance(DEFAULT_STAND_IN_DELAY_MS + BOT_DELAY);
      if (host.getTable().hand!.phase !== 'finished') {
        expect(anna.getSnapshot().view!.history).toEqual([]);
        expect(JSON.stringify(anna.getSnapshot().view)).not.toContain('"actions"');
      }
    }
    const history = anna.getSnapshot().view!.history;
    expect(history).toHaveLength(1);
    expect(history[0]).toMatchObject({ handNo: 1, result: { winner: expect.any(Number) } });
    expect(JSON.stringify(history)).not.toMatch(/"[EGHS](A|K|O|U|10|9|8|7|6)"/);
  });

  it('Nach dem Rundenende schickt der Host allen die Stiche, während der Runde nie', () => {
    const { host, join, advance } = setup();
    const anna = join('Anna');
    host.start();
    for (let game = 1; game <= 5; game++) {
      for (let step = 0; step < 400 && host.getTable().hand!.phase !== 'finished'; step++) {
        const hand = host.getTable().hand!;
        if (pendingSeats(hand).includes(0)) anna.act(firstAction(anna.getSnapshot().view!.hand!));
        else advance(DEFAULT_STAND_IN_DELAY_MS + BOT_DELAY);
        if (host.getTable().hand!.phase !== 'finished')
          expect(anna.getSnapshot().view!.hand!.tricks).toBeNull();
      }
      const tricks = anna.getSnapshot().view!.hand!.tricks;
      expect(tricks).toEqual(host.getTable().hand!.tricks);
      const result = host.getTable().hand!.result!;
      if (result.reason === 'stiche') expect(Math.max(...result.tricks)).toBe(3);
      host.nextHand();
      expect(anna.getSnapshot().view!.hand!.tricks).toBeNull();
    }
  });

  it('Speicherstand mit Protokollen lässt sich laden', () => {
    const { host, join, advance } = setup();
    const anna = join('Anna');
    host.start();
    for (let g = 0; g < 3; g++) {
      for (let step = 0; step < 400 && host.getTable().hand!.phase !== 'finished'; step++) {
        if (pendingSeats(host.getTable().hand!).includes(0)) {
          anna.act(firstAction(anna.getSnapshot().view!.hand!));
        } else advance(BOT_DELAY);
      }
      if (g < 2) host.nextHand();
    }
    const json = JSON.parse(JSON.stringify(host.exportSnapshot()));
    const parsed = parseHostSnapshot(json);
    expect(parsed).not.toBeNull();
    expect(parsed!.table.logs).toHaveLength(3);
    expect(parsed!.table.history).toHaveLength(3);
    // Widerspruch zwischen Protokoll und laufendem Spiel wird verworfen.
    json.table.logs[2].actions.pop();
    expect(parseHostSnapshot(json)).toBeNull();
    // Alter Speicherstand ohne Protokolle auch.
    const old = JSON.parse(JSON.stringify(host.exportSnapshot()));
    delete old.table.logs;
    expect(parseHostSnapshot(old)).toBeNull();
  });
});
