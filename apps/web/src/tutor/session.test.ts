import {
  type Action,
  type TableState,
  type TableView,
  DEFAULT_RULES,
  applyTableAction,
  createTable,
  legalActions,
  legalCards,
  pendingSeats,
  startHand,
  tableViewFor,
} from '@schafkopf/core';
import type { Advice, Review, TutorInput, TutorOption } from '@schafkopf/tutor';
import { describe, expect, it } from 'vitest';
import type { TutorEngine } from './engine';
import { TutorSession } from './session';

/** Tisch mit dir auf Platz 0 und drei Bots; gespielt wird mit festen Zügen. */
function table(): TableState {
  const t: TableState = {
    ...createTable(DEFAULT_RULES),
    seats: ['Du', 'A', 'B', 'C'].map((name, i) => ({
      name,
      kind: i === 0 ? 'human' : 'bot',
      connected: true,
    })),
  };
  const started = startHand(t, 3);
  if (!started.ok) throw new Error(started.error);
  return started.table;
}

/** Wer dran oder gefragt ist, nimmt die erste erlaubte Aktion – nie bieten. */
function step(t: TableState): Action | null {
  const hand = t.hand!;
  if (hand.phase === 'finished') return null;
  const seat = pendingSeats(hand)[0]!;
  const action = legalActions(hand, seat).find((a) => a.type !== 'bieten');
  return action ? { ...action, seat } : null;
}

function advance(t: TableState, stop: (t: TableState) => boolean): TableState {
  let s = t;
  for (let i = 0; i < 200 && !stop(s); i++) {
    const action = step(s);
    if (!action) break;
    const r = applyTableAction(s, action);
    if (!r.ok) throw new Error(r.error);
    s = r.table;
  }
  return s;
}

const view = (t: TableState): TableView => tableViewFor(t, 0);
const myCardTurn = (t: TableState) =>
  t.hand!.phase === 'playing' && legalCards(t.hand!, 0).length > 1;

/** Rechenwerk zum Steuern: merkt sich die Anfragen, antwortet mit festen Werten. */
function stubEngine(opts: { auto?: boolean; review?: Partial<Review> } = {}) {
  const inputs: TutorInput[] = [];
  const engine: TutorEngine = {
    advise(input) {
      inputs.push(input);
      const cards = input.view.legalActions.flatMap((a) => (a.type === 'play' ? [a.card] : []));
      const advice: Advice = {
        ask: 'card',
        options: cards.map((c, i) => ({
          option: { type: 'card', card: c },
          chance: 0.6 - i / 10,
          points: 1 - i / 2,
        })),
        recommended: { type: 'card', card: cards[0]! },
        basis: 'suche',
        reasons: [{ id: 'karte-partner-vorn', area: 'karte', favored: [], params: {} }],
        overruled: [],
        hint: { key: 'denkanstoss.karte-partner-vorn', params: {} },
        importance: { stakePoints: 1, level: opts.auto ? 'hoch' : 'niedrig', auto: !!opts.auto },
      };
      return Promise.resolve(advice);
    },
    review(input, move: TutorOption) {
      inputs.push(input);
      return Promise.resolve({
        verdict: 'fehler',
        move,
        best: move,
        lossPoints: 0.6,
        lossChance: 0.15,
        rule: null,
        misleading: null,
        mention: true,
        ...opts.review,
      } as Review);
    },
    dispose() {},
  };
  return { engine, inputs };
}

const flush = () => new Promise((r) => setTimeout(r, 0));

describe('Trainer am Tisch (W16)', () => {
  it('sammelt die gesehenen Stiche und gibt sie vollständig weiter', async () => {
    const { engine, inputs } = stubEngine();
    const session = new TutorSession(engine, false);
    let t = table();
    session.update(view(t));
    // Stich für Stich weiter; jede Sicht geht an den Trainer.
    while (t.hand!.phase !== 'finished' && t.hand!.tricks.length < 2) {
      t = advance(t, (s) => s !== t);
      session.update(view(t));
    }
    t = advance(t, myCardTurn);
    session.update(view(t));
    session.ask({ id: 'frage.karte.welche', ask: 'card', params: {} });
    await flush();
    const input = inputs.at(-1)!;
    expect(input.history).toHaveLength(t.hand!.tricks.length);
    expect(input.seat).toBe(0);
    // Nur die eigene Sicht: Die Hände der anderen kennt der Trainer nicht.
    expect(JSON.stringify(input)).not.toContain('"hands"');
  });

  it('antwortet in drei Stufen und hebt ab der zweiten die Empfehlung hervor', async () => {
    const { engine } = stubEngine();
    const session = new TutorSession(engine, false);
    const t = advance(table(), myCardTurn);
    session.update(view(t));
    expect(session.getSnapshot().questions.map((q) => q.id)).toContain('frage.karte.welche');

    session.toggle();
    expect(session.getSnapshot().bubble).toEqual({ kind: 'menu' });
    session.ask(session.getSnapshot().questions.find((q) => q.id === 'frage.karte.welche')!);
    expect(session.getSnapshot().bubble?.kind).toBe('thinking');
    await flush();
    let b = session.getSnapshot().bubble;
    expect(b?.kind === 'advice' && b.stage).toBe(1);
    expect(session.getSnapshot().tip).toBeNull(); // erst der Denkanstoß

    session.reveal();
    b = session.getSnapshot().bubble;
    expect(b?.kind === 'advice' && b.stage).toBe(2);
    expect(session.getSnapshot().tip).toEqual({ type: 'card', card: legalCards(t.hand!, 0)[0] });

    session.reveal();
    b = session.getSnapshot().bubble;
    expect(b?.kind === 'advice' && b.stage).toBe(3);
  });

  it('schließt einen veralteten Rat, sobald sich die Lage ändert', async () => {
    const { engine } = stubEngine();
    const session = new TutorSession(engine, false);
    let t = advance(table(), myCardTurn);
    session.update(view(t));
    session.ask({ id: 'frage.karte.welche', ask: 'card', params: {} });
    await flush();
    session.reveal();
    const card = legalCards(t.hand!, 0)[1]!;
    session.noteMove({ type: 'card', card });
    const r = applyTableAction(t, { seat: 0, type: 'play', card });
    if (!r.ok) throw new Error(r.error);
    t = r.table;
    session.update(view(t));
    expect(session.getSnapshot().open).toBe(false);
    expect(session.getSnapshot().tip).toBeNull();
  });

  it('bewertet den Zug hinterher und merkt Fehler für den Rückblick', async () => {
    const { engine } = stubEngine();
    const session = new TutorSession(engine, true);
    const t = advance(table(), myCardTurn);
    session.update(view(t));
    const card = legalCards(t.hand!, 0)[1]!;
    session.noteMove({ type: 'card', card });
    await flush();
    const snap = session.getSnapshot();
    expect(snap.marks).toHaveLength(1);
    expect(snap.marks[0]).toMatchObject({ where: 'card', trick: t.hand!.tricks.length });
    // Im Automatikmodus spricht Max den Fehler an …
    expect(snap.bubble?.kind).toBe('review');
    // … und „War mein letzter Zug gut?“ steht jetzt zur Wahl.
    expect(snap.questions.map((q) => q.id)).toContain('frage.rueckblick.zug');
  });

  it('spricht ohne Automatik nichts von selbst an, merkt den Fehler aber trotzdem', async () => {
    const { engine } = stubEngine({ auto: true });
    const session = new TutorSession(engine, false);
    const t = advance(table(), myCardTurn);
    session.update(view(t));
    await flush();
    expect(session.getSnapshot().open).toBe(false);
    session.noteMove({ type: 'card', card: legalCards(t.hand!, 0)[1]! });
    await flush();
    expect(session.getSnapshot().open).toBe(false);
    expect(session.getSnapshot().marks).toHaveLength(1);
  });

  it('meldet sich im Automatikmodus in wichtigen Momenten zuerst mit dem Denkanstoß', async () => {
    const { engine } = stubEngine({ auto: true });
    const session = new TutorSession(engine, true);
    const t = advance(table(), myCardTurn);
    session.update(view(t));
    await flush();
    const b = session.getSnapshot().bubble;
    expect(b?.kind).toBe('advice');
    expect(b?.kind === 'advice' && b.auto && b.stage).toBe(1);
    expect(session.getSnapshot().tip).toBeNull();
  });

  it('bleibt bei unwichtigen Momenten still', async () => {
    const { engine } = stubEngine({ auto: false });
    const session = new TutorSession(engine, true);
    session.update(view(advance(table(), myCardTurn)));
    await flush();
    expect(session.getSnapshot().open).toBe(false);
  });

  it('nennt gute Züge nicht und merkt sie nicht für den Rückblick', async () => {
    const { engine } = stubEngine({ review: { verdict: 'gut', mention: false, lossPoints: 0 } });
    const session = new TutorSession(engine, true);
    const t = advance(table(), myCardTurn);
    session.update(view(t));
    session.noteMove({ type: 'card', card: legalCards(t.hand!, 0)[0]! });
    await flush();
    expect(session.getSnapshot().marks).toHaveLength(0);
    expect(session.getSnapshot().bubble).toBeNull();
  });

  it('hat für Zuschauer nichts zu sagen', () => {
    const { engine } = stubEngine();
    const session = new TutorSession(engine, true);
    session.update(tableViewFor(advance(table(), myCardTurn), null));
    expect(session.getSnapshot().questions).toEqual([]);
  });

  it('schweigt, solange der Tisch noch den fertigen Stich zeigt', async () => {
    const { engine, inputs } = stubEngine({ auto: true });
    const session = new TutorSession(engine, true);
    const t = advance(table(), myCardTurn);
    // Der vorige Stich liegt noch auf dem Tisch, die Sicht kennt schon den neuen.
    session.setSettled(false);
    session.update(view(t));
    await flush();
    // Von selbst meldet er sich nicht; eine Frage wartet („denkt nach“), statt zu antworten.
    expect(session.getSnapshot().bubble).toBeNull();
    session.ask({ id: 'frage.karte.welche', ask: 'card', params: {} });
    await flush();
    expect(session.getSnapshot().bubble?.kind).toBe('thinking');
    // Der Stich ist weggeräumt: jetzt antwortet Max zu der Lage, die man sieht.
    session.setSettled(true);
    await flush();
    expect(session.getSnapshot().bubble?.kind).toBe('advice');
    expect(inputs.at(-1)!.view.currentTrick).toEqual(t.hand!.currentTrick);
  });

  it('meldet sich von selbst erst, wenn der fertige Stich weggeräumt ist', async () => {
    const { engine } = stubEngine({ auto: true });
    const session = new TutorSession(engine, true);
    const t = advance(table(), myCardTurn);
    session.setSettled(false);
    session.update(view(t));
    await flush();
    expect(session.getSnapshot().bubble).toBeNull();
    session.setSettled(true);
    await flush();
    expect(session.getSnapshot().bubble).toMatchObject({ kind: 'advice', auto: true });
  });
});
