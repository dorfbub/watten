import { describe, expect, it } from 'vitest';
import { createRng } from '../../src/rng';
import {
  type Action,
  type Card,
  type HandState,
  type RuleSet,
  type Seat,
  applyAction,
  createDeck,
  dealHand,
  defaultRules,
  handViewFor,
  legalActions,
  legalCards,
  newHandLog,
  replay,
} from '../../src/watten';

const RULES = defaultRules('suedtirol');
// Geber 0: Vorhand 1, Abheber 3, Partner des Gebers 2. Ansager sind 1 und 0, blind sind 2 und 3.
const DEALER = 0;

function apply(state: HandState, action: Action): HandState {
  const r = applyAction(state, action);
  if (!r.ok) throw new Error(`${action.type} von ${action.seat}: ${r.error}`);
  return r.state;
}

function error(state: HandState, action: Action): string | null {
  const r = applyAction(state, action);
  return r.ok ? null : r.error;
}

/** Runde mit angesagtem Schlag und Trumpf und frei gesetzten Händen. */
function playing(
  hands: Card[][],
  schlag: HandState['ansage']['schlag'],
  trumpf: HandState['ansage']['trumpf'],
  rules: RuleSet = RULES,
): HandState {
  const s = dealHand(rules, DEALER, 1);
  return {
    ...s,
    phase: 'playing',
    turn: 1,
    hands,
    ansage: { ...s.ansage, step: 'done', schlag, trumpf },
  };
}

describe('Ansage', () => {
  it('Vorhand sagt den Schlag, der Geber den Trumpf, die Vorhand spielt aus', () => {
    let s = dealHand(RULES, DEALER, 7);
    expect(s.phase).toBe('ansage');
    expect(s.turn).toBe(1);
    expect(error(s, { seat: 0, type: 'schlag', rank: 'K' })).toBe('not_your_turn');
    expect(error(s, { seat: 0, type: 'trumpf', suit: 'herz' })).toBe('wrong_phase');
    expect(error(s, { seat: 1, type: 'play', card: s.hands[1]![0]! })).toBe('wrong_phase');
    s = apply(s, { seat: 1, type: 'schlag', rank: 'K' });
    expect(s.turn).toBe(0);
    expect(error(s, { seat: 1, type: 'trumpf', suit: 'herz' })).toBe('not_your_turn');
    s = apply(s, { seat: 0, type: 'trumpf', suit: 'herz' });
    expect(s.phase).toBe('playing');
    expect(s.turn).toBe(1);
    expect(s.currentTrick.leader).toBe(1);
  });

  it('erlaubt die Weli als Schlag und lehnt Unbekanntes ab', () => {
    const s = dealHand(RULES, DEALER, 7);
    expect(error(s, { seat: 1, type: 'schlag', rank: '6' })).toBeNull();
    expect(error(s, { seat: 1, type: 'schlag', rank: 'X' as never })).toBe('illegal_schlag');
  });
});

describe('Schlagtausch', () => {
  it('braucht Zustimmung; danach sagt der Geber den Schlag, die Vorhand spielt trotzdem aus', () => {
    let s = dealHand(RULES, DEALER, 3);
    expect(error(s, { seat: 2, type: 'schlagtausch' })).toBe('not_allowed');
    s = apply(s, { seat: 1, type: 'schlagtausch' });
    expect(s.question).toEqual({ kind: 'schlagtausch', from: 1, to: [0] });
    expect(error(s, { seat: 1, type: 'schlag', rank: 'K' })).toBe('question_open');
    expect(error(s, { seat: 2, type: 'respond', accept: true })).toBe('not_asked');
    expect(legalActions(s, 0)[0]).toEqual({ type: 'respond', accept: false });
    s = apply(s, { seat: 0, type: 'respond', accept: true });
    expect(s.ansage.swapped).toBe(true);
    expect(s.turn).toBe(0);
    expect(error(s, { seat: 0, type: 'schlagtausch' })).toBe('not_allowed');
    expect(error(s, { seat: 1, type: 'schlag', rank: 'K' })).toBe('not_your_turn');
    s = apply(s, { seat: 0, type: 'schlag', rank: 'K' });
    s = apply(s, { seat: 1, type: 'trumpf', suit: 'gras' });
    expect(s.turn).toBe(1);
    expect(error(s, { seat: 0, type: 'respond', accept: true })).toBe('no_question');
  });

  it('abgelehnt bleibt alles beim Alten', () => {
    let s = dealHand(RULES, DEALER, 3);
    s = apply(s, { seat: 0, type: 'schlagtausch' });
    s = apply(s, { seat: 1, type: 'respond', accept: false });
    expect(s.ansage.swapped).toBe(false);
    expect(s.turn).toBe(1);
    expect(s.question).toBeNull();
  });

  it('ist mit `schlagtausch: false` und nach dem Schlag nicht erlaubt', () => {
    const off = dealHand({ ...RULES, schlagtausch: false }, DEALER, 3);
    expect(error(off, { seat: 1, type: 'schlagtausch' })).toBe('not_allowed');
    const after = apply(dealHand(RULES, DEALER, 3), { seat: 1, type: 'schlag', rank: '9' });
    expect(error(after, { seat: 0, type: 'schlagtausch' })).toBe('wrong_phase');
  });
});

describe('Schönere', () => {
  it('gibt beiden Ansagern neue Karten; die Blinden und die Abhebekarte bleiben', () => {
    let s = dealHand(RULES, DEALER, 11);
    const before = s;
    s = apply(s, { seat: 0, type: 'schoenere' });
    expect(s.question).toEqual({ kind: 'schoenere', from: 0, to: [1] });
    s = apply(s, { seat: 1, type: 'respond', accept: true });
    expect(s.hands[2]).toEqual(before.hands[2]);
    expect(s.hands[3]).toEqual(before.hands[3]);
    expect(s.hands[0]).not.toEqual(before.hands[0]);
    expect(s.stock.at(-1)).toBe(before.cutCard);
    expect(s.cutCard).toBe(before.cutCard);
    const all = [...s.hands.flat(), ...s.stock].sort();
    expect(all).toEqual(createDeck('suedtirol').sort());
    expect(s.hands.every((h) => h.length === 5)).toBe(true);
    expect(s.turn).toBe(1);
    expect(s.ansage.step).toBe('schlag');
  });

  it('einmal je Ansager und Runde, nur vor dem Schlag, nur mit Option', () => {
    let s = dealHand(RULES, DEALER, 11);
    s = apply(s, { seat: 0, type: 'schoenere' });
    s = apply(s, { seat: 1, type: 'respond', accept: false });
    expect(error(s, { seat: 0, type: 'schoenere' })).toBe('not_allowed');
    expect(error(s, { seat: 3, type: 'schoenere' })).toBe('not_allowed');
    s = apply(s, { seat: 1, type: 'schoenere' });
    s = apply(s, { seat: 0, type: 'respond', accept: true });
    expect(error(s, { seat: 1, type: 'schoenere' })).toBe('not_allowed');
    const after = apply(dealHand(RULES, DEALER, 11), { seat: 1, type: 'schlag', rank: 'A' });
    expect(error(after, { seat: 1, type: 'schoenere' })).toBe('wrong_phase');
    const off = dealHand({ ...RULES, schoenere: false }, DEALER, 11);
    expect(error(off, { seat: 1, type: 'schoenere' })).toBe('not_allowed');
  });

  it('mischt je Schönere mit eigenem, aus dem Seed abgeleitetem Seed', () => {
    const run = (seed: number) => {
      let s = apply(dealHand(RULES, DEALER, seed), { seat: 1, type: 'schoenere' });
      s = apply(s, { seat: 0, type: 'respond', accept: true });
      const first = s.hands[1];
      s = apply(s, { seat: 0, type: 'schoenere' });
      s = apply(s, { seat: 1, type: 'respond', accept: true });
      return [first, s.hands[1]];
    };
    expect(run(5)).toEqual(run(5));
    const [a, b] = run(5);
    expect(a).not.toEqual(b);
  });
});

describe('Zugeben am Tisch (REGELN 7.2, Z7, Z21, Z22)', () => {
  // Schlag 10, Trumpf Herz; Sitz 1 (Vorhand, wissend) hat H7 ausgespielt.
  const hands: Card[][] = [
    ['HA', 'E9', 'S8', 'G7', 'G8'],
    ['H7', 'EK', 'EO', 'SO', 'GO'],
    ['HK', 'E8', 'S7', 'G9', 'GU'],
    ['HO', 'E7', 'S9', 'GK', 'GA'],
  ];
  const afterLead = (rules: RuleSet = RULES) =>
    apply(playing(hands, '10', 'herz', rules), { seat: 1, type: 'play', card: 'H7' });

  it('Z7: ein blinder Spieler darf jede Karte legen', () => {
    const s = afterLead();
    expect(s.turn).toBe(2);
    expect(legalCards(s, 2)).toEqual(hands[2]);
    expect(handViewFor(s, 2).legalActions.filter((a) => a.type === 'play')).toHaveLength(5);
  });

  it('der Ansager muss zugeben und bekommt sonst illegal_card', () => {
    let s = afterLead();
    s = apply(s, { seat: 2, type: 'play', card: 'E8' });
    s = apply(s, { seat: 3, type: 'play', card: 'E7' });
    expect(legalCards(s, 0)).toEqual(['HA']);
    expect(error(s, { seat: 0, type: 'play', card: 'E9' })).toBe('illegal_card');
  });

  it('Z21: offen (`blind: false`) muss auch der Partner eines Ansagers zugeben', () => {
    const s = afterLead({ ...RULES, blind: false });
    expect(legalCards(s, 2)).toEqual(['HK']);
  });

  it('Z22: das Ausspiel ist nie gebunden', () => {
    const s = playing(hands, '10', 'herz');
    expect(legalCards(s, 1)).toEqual(hands[1]);
  });

  it('nicht am Zug: keine Karten, play → not_your_turn', () => {
    const s = playing(hands, '10', 'herz');
    expect(legalCards(s, 2)).toEqual([]);
    expect(error(s, { seat: 2, type: 'play', card: 'HK' })).toBe('not_your_turn');
  });
});

describe('Sichten im Blindwatten (Entwurf 7.2)', () => {
  it('in der Ansage sehen nur die Ansager ihre Karten, nur der Abheber die Abhebekarte', () => {
    const s = dealHand(RULES, DEALER, 9);
    expect(handViewFor(s, 0).hand).toHaveLength(5);
    expect(handViewFor(s, 1).hand).toHaveLength(5);
    expect(handViewFor(s, 2).hand).toEqual([]);
    expect(handViewFor(s, 3).hand).toEqual([]);
    expect(handViewFor(s, 3).role).toBe('abheber');
    expect(handViewFor(s, 3).cutCard).toBe(s.cutCard);
    expect([0, 1, 2].map((seat) => handViewFor(s, seat).cutCard)).toEqual([null, null, null]);
    expect(handViewFor(s, null).hand).toEqual([]);
  });

  it('der Geber sieht mit `dealerSeesStock` Abhebekarte und oberste Stapelkarte', () => {
    const s = dealHand({ ...RULES, dealerSeesStock: true }, DEALER, 9);
    expect(handViewFor(s, 0).cutCard).toBe(s.cutCard);
    expect(handViewFor(s, 0).stockTop).toBe(s.stock[0]);
    expect(handViewFor(s, 1).stockTop).toBeNull();
  });

  it('Schlag und Trumpf kennen nur die Ansager, nach der Runde alle', () => {
    let s = dealHand(RULES, DEALER, 9);
    s = apply(s, { seat: 1, type: 'schlag', rank: 'O' });
    expect(handViewFor(s, 0).schlag).toBe('O');
    expect(handViewFor(s, 2).schlag).toBeNull();
    expect(handViewFor(s, 2).ansage.schlagSaid).toBe(true);
    s = apply(s, { seat: 0, type: 'trumpf', suit: 'eichel' });
    expect(handViewFor(s, 2).hand).toHaveLength(5);
    expect([0, 1, 2, 3, null].map((seat) => handViewFor(s, seat).trumpf)).toEqual([
      'eichel',
      'eichel',
      null,
      null,
      null,
    ]);
    const done = playOut(s, 1);
    expect(handViewFor(done, 2).schlag).toBe('O');
    expect(handViewFor(done, null).trumpf).toBe('eichel');
    expect(handViewFor(done, 3).tricks).toEqual(done.tricks);
  });

  it('die Sicht eines Blinden ist gleich, wenn sich nur Schlag und Trumpf unterscheiden', () => {
    const hands: Card[][] = [
      ['HA', 'E9', 'S8', 'G7', 'G8'],
      ['H7', 'EK', 'EO', 'SO', 'GO'],
      ['HK', 'E8', 'S7', 'G9', 'GU'],
      ['HO', 'E7', 'S9', 'GK', 'GA'],
    ];
    const lead = (schlag: '10' | 'K', trumpf: 'herz' | 'gras') =>
      apply(playing(hands, schlag, trumpf), { seat: 1, type: 'play', card: 'H7' });
    const a = lead('10', 'herz');
    const b = lead('K', 'gras');
    for (const seat of [2, 3, null]) {
      expect(handViewFor(a, seat)).toEqual(handViewFor(b, seat));
    }
    expect(handViewFor(a, 0)).not.toEqual(handViewFor(b, 0));
  });

  it('der erste Stich bleibt offen, bis der zweite fertig ist (A6)', () => {
    const s = apply(apply(dealHand(RULES, DEALER, 21), { seat: 1, type: 'schlag', rank: '8' }), {
      seat: 0,
      type: 'trumpf',
      suit: 'gras',
    });
    const states = statesUntilFinished(s, 2);
    const firstDone = states.find(
      (x) => x.tricks.length === 1 && x.currentTrick.cards.length === 0,
    )!;
    const midSecond = states.find(
      (x) => x.tricks.length === 1 && x.currentTrick.cards.length === 2,
    )!;
    const secondDone = states.find((x) => x.tricks.length === 2)!;
    expect(handViewFor(firstDone, 3).openFirstTrick).toEqual(firstDone.tricks[0]);
    expect(handViewFor(firstDone, 3).lastTrick).toEqual(firstDone.tricks[0]);
    expect(handViewFor(midSecond, 3).openFirstTrick).toEqual(midSecond.tricks[0]);
    expect(handViewFor(midSecond, 3).lastTrick).toBeNull();
    expect(handViewFor(secondDone, 3).openFirstTrick).toBeNull();
    const off = { ...firstDone, rules: { ...RULES, ersterStichOffen: false } };
    expect(handViewFor(off, 3).openFirstTrick).toBeNull();
  });
});

describe('Rundenende', () => {
  it('endet bei drei Stichen eines Teams mit dem Rundenwert 2', () => {
    let s = dealHand(RULES, DEALER, 4);
    s = apply(s, { seat: 1, type: 'schlag', rank: 'U' });
    s = apply(s, { seat: 0, type: 'trumpf', suit: 'schellen' });
    const done = playOut(s, 4);
    const r = done.result!;
    expect(done.phase).toBe('finished');
    expect(r.tricks[r.winner]).toBe(3);
    expect(r.tricks[0] + r.tricks[1]).toBe(done.tricks.length);
    expect(r).toMatchObject({
      points: 2,
      value: 2,
      reason: 'stiche',
      schlag: 'U',
      trumpf: 'schellen',
    });
    expect(error(done, { seat: done.turn, type: 'play', card: done.hands[done.turn]![0]! })).toBe(
      'wrong_phase',
    );
  });
});

/** Spielt mit zufälligen erlaubten Karten zu Ende (Seed für die Wahl). */
function playOut(state: HandState, seed: number): HandState {
  return statesUntilFinished(state, seed).at(-1)!;
}

function statesUntilFinished(state: HandState, seed: number): HandState[] {
  const rng = createRng(seed);
  const states = [state];
  let s = state;
  while (s.phase !== 'finished') {
    const seat: Seat = s.question ? s.question.to[0]! : s.turn;
    // Ohne Bieten: Gebote prüft `suedtirol-bieten.test.ts`.
    const options = legalActions(s, seat).filter((a) => a.type !== 'bieten');
    const action = options[Math.floor(rng() * options.length)]!;
    s = apply(s, { ...action, seat });
    states.push(s);
  }
  return states;
}

describe('Runden per Seed bis zum Ende (ohne Bieten)', () => {
  it('300 Runden mit zufälligen erlaubten Aktionen samt Schönere und Schlagtausch', () => {
    const optionSets: Partial<RuleSet>[] = [
      {},
      { weliAlwaysTrump: true },
      { weliGuate: true, guateZuSchellenAss: 'weli' },
      { zugebenAufGuaten: false, ersterStichOffen: false },
      { blind: false },
    ];
    for (let seed = 0; seed < 300; seed++) {
      const rules = { ...RULES, ...optionSets[seed % optionSets.length] };
      const dealer = seed % 4;
      const log = newHandLog(1, rules, dealer, seed);
      const states = statesUntilFinishedLogged(dealHand(rules, dealer, seed), seed, log.actions);
      const end = states.at(-1)!;
      expect(end.result).not.toBeNull();
      expect(Math.max(...end.result!.tricks)).toBe(3);
      // Jede Karte wurde höchstens einmal gespielt, und Hände plus Stiche ergeben 20 Karten.
      const played = end.tricks.flatMap((t) => t.cards);
      expect(new Set(played).size).toBe(played.length);
      expect(played.length + end.hands.flat().length).toBe(20);
      expect(replay(log)).toEqual(end);
    }
  });
});

function statesUntilFinishedLogged(state: HandState, seed: number, log: Action[]): HandState[] {
  const rng = createRng(seed + 1000);
  const states = [state];
  let s = state;
  while (s.phase !== 'finished') {
    // Wer handeln darf: der Gefragte, sonst wer etwas Erlaubtes hat (Ansage: auch Schönere).
    const noBid = (x: Seat) => legalActions(s, x).filter((a) => a.type !== 'bieten');
    const seats = [0, 1, 2, 3].filter((x) => noBid(x).length > 0);
    const seat = seats[Math.floor(rng() * seats.length)]!;
    const options = noBid(seat);
    const action: Action = { ...options[Math.floor(rng() * options.length)]!, seat };
    s = apply(s, action);
    log.push(action);
    states.push(s);
  }
  return states;
}
