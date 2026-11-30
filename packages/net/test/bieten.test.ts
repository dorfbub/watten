import { describe, expect, it } from 'vitest';
import { createRandomBot } from '@schafkopf/bots';
import { type Bot, type PlayerAction, type Seat } from '@schafkopf/core';
import {
  ClientSession,
  DEFAULT_STAND_IN_DELAY_MS,
  HostSession,
  type HostOptions,
  createLoopbackPair,
  parseHostSnapshot,
} from '../src';
import { movesOf, seedForDealer } from './helpers';

/**
 * Abnahme W7: Bieten jederzeit über das Netz. Sitz 0 gibt, Sitz 1 (Vorhand) sagt den Schlag an,
 * Sitz 0 den Trumpf; danach spielt Sitz 1 aus. Team A = Sitze 0 und 2, Team B = Sitze 1 und 3.
 */

const SEED = seedForDealer(0);
const BOT_DELAY = 800;
const FRIST = DEFAULT_STAND_IN_DELAY_MS;

/** Synchrone Uhr: `advance` führt alles aus, was bis dahin fällig ist. */
function createClock() {
  let now = 0;
  let order = 0;
  const tasks: { at: number; order: number; fn: () => void }[] = [];
  return {
    now: () => now,
    schedule: (fn: () => void, ms: number) => void tasks.push({ at: now + ms, order: order++, fn }),
    advance(ms: number) {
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
    },
  };
}

type Clock = ReturnType<typeof createClock>;

function options(clock: Clock): HostOptions {
  return {
    createBot: (seat) => createRandomBot(SEED * 10 + seat),
    seed: () => SEED,
    schedule: clock.schedule,
    now: clock.now,
    botDelayMs: BOT_DELAY,
  };
}

function join(host: HostSession, clock: Clock, name: string) {
  const pair = createLoopbackPair();
  host.addTransport(pair.host);
  return new ClientSession(pair.client, {
    name,
    clientId: `id-${name}`,
    now: clock.now,
    connectTimeoutMs: 0,
  });
}

/** Ein Tisch mit den genannten Menschen ab Sitz 0; die übrigen Plätze spielen Bots. */
function table(humans: string[]) {
  const clock = createClock();
  const host = new HostSession(options(clock));
  const clients = humans.map((name) => join(host, clock, name));
  host.start();
  return { host, clock, clients };
}

const view = (c: ClientSession) => c.getSnapshot().view!.hand!;

/** Der erste erlaubte Zug einer Art aus der eigenen Sicht. */
function actionOf(c: ClientSession, type: PlayerAction['type']): PlayerAction {
  const action = view(c).legalActions.find((a) => a.type === type);
  if (!action) throw new Error(`${type} ist nicht erlaubt`);
  return action;
}

/** Vorhand sagt den Schlag, der Geber den Trumpf: danach spielt Sitz 1 aus. */
function ansage(c: ClientSession[]) {
  c[1]!.act(actionOf(c[1]!, 'schlag'));
  c[0]!.act(actionOf(c[0]!, 'trumpf'));
  expect(view(c[0]!).phase).toBe('playing');
  expect(view(c[0]!).turn).toBe(1);
}

function play(c: ClientSession) {
  c.act(actionOf(c, 'play'));
  expect(c.getSnapshot().lastError).toBeNull();
}

describe('Bieten über das Netz (W7)', () => {
  it('Bieten während eines laufenden Stichs: der Stich hält an, bis das andere Team antwortet', () => {
    const { host, clients: c } = table(['Anna', 'Bene', 'Cilli', 'Done']);
    ansage(c);
    play(c[1]!); // Bene spielt aus, Cilli wäre dran
    c[0]!.bieten(); // Anna bietet, obwohl sie nicht am Zug ist
    expect(c[0]!.getSnapshot().lastError).toBeNull();
    expect(view(c[2]!).question).toMatchObject({ kind: 'gebot', from: 0, value: 3, to: [1, 3] });
    // Alle sehen die Frage; Knöpfe zum Antworten haben nur die Gefragten.
    expect(view(c[1]!).legalActions.map((a) => a.type)).toContain('respond');
    expect(view(c[2]!).legalActions).toEqual([]);

    // Solange gefragt ist, fällt keine Karte.
    c[2]!.play(view(c[2]!).hand[0]!);
    expect(c[2]!.getSnapshot().lastError).toBe('question_open');
    expect(host.getTable().hand!.currentTrick.cards).toHaveLength(1);

    c[3]!.respond(true); // Done hält
    expect(view(c[0]!).question).toBeNull();
    expect(view(c[0]!).bidding.value).toBe(3);
    play(c[2]!);
    expect(host.getTable().hand!.currentTrick.cards).toHaveLength(2);
  });

  it('Gebot zwischen zwei Karten: wer dran ist, bietet statt zu spielen und spielt danach', () => {
    const { host, clients: c } = table(['Anna', 'Bene', 'Cilli', 'Done']);
    ansage(c);
    play(c[1]!);
    c[2]!.act(actionOf(c[2]!, 'bieten'));
    expect(view(c[2]!).turn).toBe(2); // der Zug bleibt bei Cilli
    c[1]!.respond(true);
    play(c[2]!);
    const trick = host.getTable().hand!.currentTrick;
    expect(trick).toMatchObject({ leader: 1 });
    expect(trick.cards).toHaveLength(2);
    expect(host.getTable().hand!.bidding).toMatchObject({ value: 3, lastTeam: 0 });
    // Nach dem Gebot von Team A darf Team A nicht gleich wieder bieten.
    expect(view(c[0]!).legalActions.map((a) => a.type)).not.toContain('bieten');
    expect(view(c[3]!).legalActions.map((a) => a.type)).toContain('bieten');
  });

  it('Doppelantwort: die erste Antwort gilt, die zweite wird abgewiesen', () => {
    const { host, clients: c } = table(['Anna', 'Bene', 'Cilli', 'Done']);
    ansage(c);
    c[0]!.bieten();
    // Bene hält, Done will fast gleichzeitig gehen – der Host wendet nacheinander an.
    c[1]!.respond(true);
    c[3]!.respond(false);
    expect(c[1]!.getSnapshot().lastError).toBeNull();
    expect(c[3]!.getSnapshot().lastError).toBe('no_question');
    const hand = host.getTable().hand!;
    expect(hand.phase).toBe('playing');
    expect(hand.bidding.value).toBe(3);
    expect(movesOf(host.getTable(), 3)).toBe(0);
  });

  it('wer nicht gefragt ist, kann nicht antworten', () => {
    const { clients: c } = table(['Anna', 'Bene', 'Cilli', 'Done']);
    ansage(c);
    c[0]!.bieten();
    c[2]!.respond(true);
    expect(c[2]!.getSnapshot().lastError).toBe('not_asked');
  });

  it('Gehen beendet die Runde für alle: das bietende Team bekommt den alten Wert', () => {
    const { host, clients: c } = table(['Anna', 'Bene', 'Cilli', 'Done']);
    ansage(c);
    c[0]!.bieten();
    c[3]!.respond(false);
    expect(view(c[1]!).result).toMatchObject({ winner: 0, points: 2, reason: 'gegangen' });
    expect(host.getTable().match.score).toEqual([2, 0]);
    // Nach der Runde kennen alle Schlag und Trumpf.
    expect(view(c[2]!).schlag).not.toBeNull();
    expect(view(c[2]!).trumpf).not.toBeNull();
  });

  it('der Bot-Partner wartet auf den Menschen im eigenen Team', () => {
    const { host, clock, clients: c } = table(['Anna', 'Bene']); // Sitze 2 und 3 sind Bots
    ansage(c);
    c[0]!.bieten(); // gefragt: Bene (Mensch) und Sitz 3 (Bot)
    clock.advance(10 * BOT_DELAY);
    expect(host.getTable().hand!.question).toMatchObject({ kind: 'gebot', to: [1, 3] });
    expect(movesOf(host.getTable(), 3)).toBe(0);

    c[1]!.respond(true);
    expect(host.getTable().hand!.question).toBeNull();
    expect(movesOf(host.getTable(), 3)).toBe(0);
  });

  it('bietet ein Bot, antwortet der Mensch des anderen Teams – der Gegner-Bot wartet', () => {
    const clock = createClock();
    // Sitz 2 bietet, sobald er darf; Sitz 3 ist ein gewöhnlicher Bot.
    const bidder: Bot = {
      decide: (v) => v.legalActions.find((a) => a.type === 'bieten') ?? v.legalActions[0]!,
    };
    const host = new HostSession({
      ...options(clock),
      createBot: (seat) => (seat === 2 ? bidder : createRandomBot(seat)),
    });
    const c = ['Anna', 'Bene'].map((name) => join(host, clock, name));
    host.start();
    ansage(c);
    play(c[1]!); // jetzt ist Sitz 2 dran und bietet
    clock.advance(BOT_DELAY);
    const q = host.getTable().hand!.question;
    expect(q).toMatchObject({ kind: 'gebot', from: 2, to: [1, 3] });
    clock.advance(10 * BOT_DELAY);
    expect(host.getTable().hand!.question).toEqual(q); // Sitz 3 antwortet nicht für Bene
    c[1]!.respond(true);
    expect(c[1]!.getSnapshot().lastError).toBeNull();
    expect(movesOf(host.getTable(), 3)).toBe(0);
    // Danach spielt der Bot auf Sitz 2 seine Karte.
    clock.advance(BOT_DELAY);
    expect(host.getTable().hand!.currentTrick.cards).toHaveLength(2);
  });

  it('die Vertretung antwortet auf ein Gebot, wenn beide Gefragten weg sind', () => {
    const { host, clock, clients: c } = table(['Anna', 'Bene', 'Cilli', 'Done']);
    ansage(c);
    c[1]!.close();
    c[3]!.close();
    c[0]!.bieten();
    expect(host.getTable().hand!.question).toMatchObject({ to: [1, 3] });
    clock.advance(FRIST - 1);
    expect(host.getTable().hand!.question).not.toBeNull();
    clock.advance(1 + BOT_DELAY);
    const answered = movesOf(host.getTable(), 1) + movesOf(host.getTable(), 3);
    // Beide waren vorher je einmal dran (Bene mit dem Schlag); jetzt kam genau eine Antwort dazu.
    expect(answered).toBe(2);
    const hand = host.getTable().hand!;
    expect(hand.question).toBeNull();
  });

  it('eine Vertretung wartet, solange der Mensch im selben Team noch da ist', () => {
    const { host, clock, clients: c } = table(['Anna', 'Bene', 'Cilli', 'Done']);
    ansage(c);
    c[1]!.close();
    c[0]!.bieten();
    clock.advance(FRIST + 10 * BOT_DELAY);
    expect(host.getAbsentSeats()).toEqual([{ seat: 1, standIn: true, standInInMs: null }]);
    expect(host.getTable().hand!.question).not.toBeNull(); // Done ist gefragt und da
    c[3]!.respond(true);
    expect(host.getTable().hand!.question).toBeNull();
  });

  it('Neuladen des Gastgebers mitten im Bieten: die Frage ist danach wieder offen', () => {
    const { host, clock, clients: c } = table(['Anna', 'Bene', 'Cilli', 'Done']);
    ansage(c);
    play(c[1]!);
    c[0]!.bieten();
    const before = host.getTable().hand!;
    const raw = JSON.parse(JSON.stringify(host.exportSnapshot()));
    host.close();

    const snapshot = parseHostSnapshot(raw);
    expect(snapshot).not.toBeNull();
    const restored = HostSession.restore(snapshot!, options(clock));
    const back = ['Anna', 'Bene', 'Cilli', 'Done'].map((name) => join(restored, clock, name));
    expect(back.map((b) => b.getSnapshot().seat)).toEqual([0, 1, 2, 3] as Seat[]);
    expect(view(back[3]!).question).toEqual(before.question);
    expect(view(back[3]!).legalActions.map((a) => a.type)).toContain('respond');
    expect(view(back[2]!).hand).toEqual(before.hands[2]);

    back[3]!.respond(true);
    expect(back[3]!.getSnapshot().lastError).toBeNull();
    expect(restored.getTable().hand!.bidding.value).toBe(3);
    play(back[2]!);
    expect(restored.getTable().hand!.currentTrick.cards).toHaveLength(2);
  });
});
