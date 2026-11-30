import { describe, expect, it } from 'vitest';
import { createRng } from '../../src/rng';
import {
  type Action,
  type HandState,
  type PlayerAction,
  type RuleSet,
  type Seat,
  type TableState,
  applyAction,
  applyTableAction,
  canBid,
  changeRules,
  createTable,
  dealHand,
  defaultRules,
  fallbackAction,
  handViewFor,
  legalActions,
  parseAction,
  pendingSeats,
  replay,
  startHand,
  tableViewFor,
  vierGehen,
} from '../../src/watten';

/**
 * REGELN 3.7, 3.8, 4.8 und Testtabelle 7.5 (P1–P19, P21, P22; P20 ist bayerisch, W4).
 * Team A = Sitze 0 und 2, Team B = Sitze 1 und 3. Geber 0: Ansager sind 0 (A) und 1 (B).
 */
const RULES = defaultRules('suedtirol');

function apply(state: HandState, action: Action): HandState {
  const r = applyAction(state, action);
  if (!r.ok) throw new Error(`${action.type} von ${action.seat}: ${r.error}`);
  return r.state;
}

const error = (state: HandState, action: Action): string | null => {
  const r = applyAction(state, action);
  return r.ok ? null : r.error;
};

/** Runde nach der Ansage (Schlag Ober, Trumpf Herz) bei gegebenem Stand. */
function afterAnsage(
  score: [number, number] = [0, 0],
  rules: RuleSet = RULES,
  seed = 5,
): HandState {
  let s = dealHand(rules, 0, seed, { score });
  s = apply(s, { seat: 1, type: 'schlag', rank: 'O' });
  return apply(s, { seat: 0, type: 'trumpf', suit: 'herz' });
}

/** Spielt mit der ersten erlaubten Karte zu Ende, ohne zu bieten. */
function playOut(state: HandState): HandState {
  let s = state;
  while (s.phase !== 'finished') {
    const seat = pendingSeats(s)[0]!;
    const card = legalActions(s, seat).find((a) => a.type === 'play' || a.type === 'respond')!;
    s = apply(s, { ...card, seat });
  }
  return s;
}

describe('Bieten (REGELN 3.7, 7.5)', () => {
  it('P1: ohne Gebot bekommt der Sieger 2', () => {
    const end = playOut(afterAnsage());
    expect(end.result).toMatchObject({ points: 2, reason: 'stiche', value: 2 });
  });

  it('P2: A3, B hält → der Sieger bekommt 3', () => {
    let s = afterAnsage();
    s = apply(s, { seat: 0, type: 'bieten' });
    expect(s.question).toEqual({ kind: 'gebot', from: 0, value: 3, to: [1, 3] });
    s = apply(s, { seat: 3, type: 'respond', accept: true });
    expect(s.bidding.value).toBe(3);
    expect(playOut(s).result).toMatchObject({ points: 3, reason: 'stiche' });
  });

  it('P3: A3, B geht → A bekommt 2, Runde vorbei', () => {
    let s = afterAnsage();
    s = apply(s, { seat: 2, type: 'bieten' });
    s = apply(s, { seat: 1, type: 'respond', accept: false });
    expect(s.phase).toBe('finished');
    expect(s.result).toMatchObject({ winner: 0, points: 2, reason: 'gegangen' });
    expect(s.result!.schlag).toBe('O');
  });

  it('P4: A3, B hält, B4, A geht → B bekommt 3', () => {
    let s = afterAnsage();
    s = apply(s, { seat: 0, type: 'bieten' });
    s = apply(s, { seat: 1, type: 'respond', accept: true });
    s = apply(s, { seat: 3, type: 'bieten' });
    s = apply(s, { seat: 2, type: 'respond', accept: false });
    expect(s.result).toMatchObject({ winner: 1, points: 3, reason: 'gegangen' });
  });

  it('P5: A3, B hält, B4, A hält, A5, B hält → Sieger bekommt 5', () => {
    let s = afterAnsage();
    s = apply(s, { seat: 0, type: 'bieten' });
    s = apply(s, { seat: 1, type: 'respond', accept: true });
    s = apply(s, { seat: 1, type: 'bieten' });
    s = apply(s, { seat: 0, type: 'respond', accept: true });
    s = apply(s, { seat: 2, type: 'bieten' });
    s = apply(s, { seat: 3, type: 'respond', accept: true });
    expect(s.bidding.value).toBe(5);
    expect(s.bidding.history.map((b) => [b.seat, b.value, b.answer?.accept])).toEqual([
      [0, 3, true],
      [1, 4, true],
      [2, 5, true],
    ]);
    expect(playOut(s).result!.points).toBe(5);
  });

  it('P6: wer zuletzt geboten hat, bietet nicht nochmal', () => {
    let s = afterAnsage();
    s = apply(s, { seat: 0, type: 'bieten' });
    s = apply(s, { seat: 1, type: 'respond', accept: true });
    expect(error(s, { seat: 2, type: 'bieten' })).toBe('illegal_bid');
    expect(canBid(s, 0)).toBe(false);
    expect(canBid(s, 1)).toBe(true);
  });

  it('P7: bei offenem Gebot fällt keine Karte und kein weiteres Gebot', () => {
    let s = afterAnsage();
    s = apply(s, { seat: 0, type: 'bieten' });
    const card = s.hands[1]![0]!;
    expect(error(s, { seat: 1, type: 'play', card })).toBe('question_open');
    expect(error(s, { seat: 3, type: 'bieten' })).toBe('question_open');
    expect(error(s, { seat: 2, type: 'respond', accept: true })).toBe('not_asked');
    expect(legalActions(s, 1).map((a) => a.type)).toEqual(['respond', 'respond', 'respond']);
    expect(legalActions(s, 0)).toEqual([]);
  });

  it('P8/P9: bieten außerhalb der Reihe nur ohne `bidOnlyOnTurn`', () => {
    const s = afterAnsage(); // Vorhand 1 (B) ist am Zug
    expect(error(s, { seat: 0, type: 'bieten' })).toBeNull();
    const onTurn = afterAnsage([0, 0], { ...RULES, bidOnlyOnTurn: true });
    expect(error(onTurn, { seat: 0, type: 'bieten' })).toBe('illegal_bid');
    expect(error(onTurn, { seat: 3, type: 'bieten' })).toBeNull();
  });

  it('nach dem Halten geht es dort weiter, wo unterbrochen wurde', () => {
    let s = afterAnsage();
    s = apply(s, { seat: 1, type: 'play', card: legalActions(s, 1).find(isPlay)!.card });
    s = apply(s, { seat: 0, type: 'bieten' });
    expect(s.turn).toBe(2);
    s = apply(s, { seat: 1, type: 'respond', accept: true });
    expect(s.turn).toBe(2);
    expect(s.bidding.history[0]).toMatchObject({ trick: 0, cardsInTrick: 1 });
  });

  it('vor der Ansage gibt es kein Gebot', () => {
    const s = dealHand(RULES, 0, 5);
    expect(error(s, { seat: 2, type: 'bieten' })).toBe('wrong_phase');
    expect(canBid(s, 2)).toBe(false);
  });
});

const isPlay = (a: PlayerAction): a is Extract<PlayerAction, { type: 'play' }> => a.type === 'play';

describe('Halten und erhöhen (F4)', () => {
  it('ist ein Zug: Wert steigt, sofort Frage ans andere Team', () => {
    let s = afterAnsage();
    s = apply(s, { seat: 0, type: 'bieten' });
    s = apply(s, { seat: 3, type: 'respond', accept: true, raise: true });
    expect(s.bidding.value).toBe(3);
    expect(s.question).toEqual({ kind: 'gebot', from: 3, value: 4, to: [0, 2] });
    expect(s.bidding.lastTeam).toBe(1);
  });

  it('nicht erlaubt, wenn das haltende Team danach nicht bieten dürfte', () => {
    // B gestrichen (13), A mit 10 zu nah für die Vier: A bietet, B darf nur halten.
    let s = afterAnsage([10, 13]);
    s = apply(s, { seat: 0, type: 'bieten' });
    expect(legalActions(s, 1)).toEqual([
      { type: 'respond', accept: true },
      { type: 'respond', accept: false },
    ]);
    expect(error(s, { seat: 1, type: 'respond', accept: true, raise: true })).toBe('illegal_bid');
    expect(error(s, { seat: 1, type: 'respond', accept: false, raise: true })).toBe('not_allowed');
  });
});

describe('Gleichzeitigkeit im Kern (Entwurf 6.4)', () => {
  it('die zweite Antwort kommt zu spät', () => {
    let s = afterAnsage();
    s = apply(s, { seat: 0, type: 'bieten' });
    s = apply(s, { seat: 1, type: 'respond', accept: true });
    expect(error(s, { seat: 3, type: 'respond', accept: false })).toBe('no_question');
  });

  it('das zweite Gebot kommt zu spät, egal aus welchem Team', () => {
    let s = afterAnsage();
    s = apply(s, { seat: 0, type: 'bieten' });
    expect(error(s, { seat: 1, type: 'bieten' })).toBe('question_open');
    expect(error(s, { seat: 2, type: 'bieten' })).toBe('question_open');
  });

  it('Karte zuerst: liegt, dann gilt das Gebot', () => {
    let s = afterAnsage();
    const card = legalActions(s, 1).find(isPlay)!.card;
    s = apply(s, { seat: 1, type: 'play', card });
    s = apply(s, { seat: 0, type: 'bieten' });
    expect(s.currentTrick.cards).toEqual([card]);
    expect(s.question?.kind).toBe('gebot');
  });
});

describe('Gestrichen und die Vier (REGELN 4.8, 7.5)', () => {
  it('vierGehen nach Stand und Optionen', () => {
    expect(vierGehen([13, 7], RULES)).toEqual({ team: 0, value: 4 });
    expect(vierGehen([13, 9], RULES)).toEqual({ team: 0, value: 4 }); // P13
    expect(vierGehen([13, 10], RULES)).toBeNull(); // P14
    expect(vierGehen([13, 14], RULES)).toBeNull(); // P16
    expect(vierGehen([9, 4], { ...RULES, targetScore: 11 })).toEqual({ team: 0, value: 4 }); // P18
    expect(vierGehen([16, 12], { ...RULES, targetScore: 18 })).toEqual({ team: 0, value: 4 }); // P19
    expect(vierGehen([7, 13], RULES)).toEqual({ team: 1, value: 4 });
    expect(vierGehen([13, 7], { ...RULES, gestrichenBid: 'aus' })).toBeNull();
  });

  it('gestrichenMinLead: Mindestabstand für die Vier (W6)', () => {
    // 0 = immer, sobald genau ein Team gestrichen ist; größer = erst ab diesem Vorsprung.
    expect(vierGehen([13, 12], { ...RULES, gestrichenMinLead: 0 })).toEqual({ team: 0, value: 4 });
    expect(vierGehen([13, 8], { ...RULES, gestrichenMinLead: 6 })).toBeNull();
    expect(vierGehen([13, 7], { ...RULES, gestrichenMinLead: 6 })).toEqual({ team: 0, value: 4 });
    expect(vierGehen([13, 7], { ...RULES, gestrichenBid: 3 })).toEqual({ team: 0, value: 3 });
  });

  it('P10: Ansager des gestrichenen Teams hält → um 4', () => {
    let s = afterAnsage([13, 7]);
    expect(s.question).toEqual({ kind: 'vier', value: 4, to: [0] });
    expect(error(s, { seat: 1, type: 'play', card: s.hands[1]![0]! })).toBe('question_open');
    expect(error(s, { seat: 2, type: 'respond', accept: true })).toBe('not_asked');
    s = apply(s, { seat: 0, type: 'respond', accept: true });
    expect(s.bidding.value).toBe(4);
    expect(playOut(s).result!.points).toBe(4);
  });

  it('P11/P12: abgelehnt → das andere Team bekommt 2 bzw. 3', () => {
    const s = apply(afterAnsage([13, 7]), { seat: 0, type: 'respond', accept: false });
    expect(s.result).toMatchObject({ winner: 1, points: 2, reason: 'vierAbgelehnt', value: 4 });
    const three = afterAnsage([13, 7], { ...RULES, gestrichenDeclinePoints: 3 });
    expect(apply(three, { seat: 0, type: 'respond', accept: false }).result!.points).toBe(3);
  });

  it('P14: Abstand 3 → normal um 2, das gestrichene Team darf nicht bieten', () => {
    const s = afterAnsage([13, 10]);
    expect(s.question).toBeNull();
    expect(error(s, { seat: 0, type: 'bieten' })).toBe('illegal_bid');
    expect(error(s, { seat: 1, type: 'bieten' })).toBeNull();
  });

  it('P16: beide gestrichen → um 2, niemand bietet', () => {
    const s = afterAnsage([13, 14]);
    expect(s.question).toBeNull();
    expect([0, 1, 2, 3].map((seat) => canBid(s, seat))).toEqual([false, false, false, false]);
  });

  it('P17: nach gehaltener Vier bietet niemand mehr (A9)', () => {
    const s = apply(afterAnsage([13, 7]), { seat: 0, type: 'respond', accept: true });
    expect([0, 1, 2, 3].map((seat) => canBid(s, seat))).toEqual([false, false, false, false]);
    expect(error(s, { seat: 3, type: 'bieten' })).toBe('illegal_bid');
  });

  it('die Vier fragt den Ansager des gestrichenen Teams, auch nach einem Schlagtausch', () => {
    let s = dealHand(RULES, 0, 5, { score: [7, 13] });
    s = apply(s, { seat: 1, type: 'schlagtausch' });
    s = apply(s, { seat: 0, type: 'respond', accept: true });
    s = apply(s, { seat: 0, type: 'schlag', rank: '9' });
    s = apply(s, { seat: 1, type: 'trumpf', suit: 'gras' });
    expect(s.question).toEqual({ kind: 'vier', value: 4, to: [1] });
  });
});

/** Tisch mit vier Spielern und gesetztem Stand. */
function table(score: [number, number] = [0, 0], rules: RuleSet = RULES): TableState {
  const t = createTable(rules);
  return {
    ...t,
    seats: [0, 1, 2, 3].map((i) => ({ name: `S${i}`, kind: 'human' as const, connected: true })),
    match: { ...t.match, score },
  };
}

function act(t: TableState, action: Action): TableState {
  const r = applyTableAction(t, action);
  if (!r.ok) throw new Error(`${action.type} von ${action.seat}: ${r.error}`);
  return r.table;
}

function start(t: TableState, seed: number): TableState {
  const r = startHand(t, seed);
  if (!r.ok) throw new Error(r.error);
  return r.table;
}

/** Ansage durch die beiden Ansager der laufenden Runde. */
function announce(t: TableState): TableState {
  const h = t.hand!;
  const vorhand = (h.dealer + 1) % 4;
  t = act(t, { seat: vorhand, type: 'schlag', rank: 'U' });
  return act(t, { seat: h.dealer, type: 'trumpf', suit: 'eichel' });
}

function playOutTable(t: TableState): TableState {
  while (t.hand!.phase !== 'finished') {
    const seat = pendingSeats(t.hand!)[0]!;
    const a = legalActions(t.hand!, seat).find((x) => x.type === 'play' || x.type === 'respond')!;
    t = act(t, { ...a, seat });
  }
  return t;
}

describe('Tisch und Partie (REGELN 3.8, F7)', () => {
  it('startet erst mit vier Spielern; der erste Geber kommt aus dem Seed', () => {
    expect(startHand(createTable(RULES), 1)).toEqual({ ok: false, error: 'seats_open' });
    const dealers = new Set([1, 2, 3, 4, 5, 6, 7, 8].map((seed) => start(table(), seed).dealer));
    expect(dealers.size).toBeGreaterThan(1);
    const t = start(table(), 3);
    expect(startHand(t, 4)).toEqual({ ok: false, error: 'hand_running' });
  });

  it('P11 am Tisch: abgelehnte Vier → 13:9, der Geber wandert weiter', () => {
    let t = start(table([13, 7]), 2);
    t = announce(t);
    const asked = t.hand!.question!.to[0]!;
    t = act(t, { seat: asked, type: 'respond', accept: false });
    expect(t.match.score).toEqual([13, 9]);
    expect(t.match.winner).toBeNull();
    expect(t.history).toHaveLength(1);
    const next = start(t, 3);
    expect(next.dealer).toBe((t.dealer + 1) % 4);
    expect(next.hand!.carry.score).toEqual([13, 9]);
  });

  it('P15/P21/P22: wer das Ziel erreicht, gewinnt die Partie; danach neue Partie 0:0', () => {
    // P21 ohne automatische Vier: Bei 14:0 gingen in Südtirol sonst die Vier (REGELN 4.8).
    let t = start(table([14, 0], { ...RULES, gestrichenBid: 'aus' }), 7);
    t = announce(t);
    t = playOutTable(t);
    const r = t.hand!.result!;
    if (r.winner === 0) {
      // P21: 16:0, Schneider
      expect(t.match).toMatchObject({ score: [16, 0], winner: 0 });
      expect(t.matches).toEqual([{ no: 1, score: [16, 0], winner: 0, hands: 1, schneider: true }]);
    } else {
      expect(t.match).toMatchObject({ score: [14, 2], winner: null });
    }
    // P22: 12:12, Gebot auf 3, wer gewinnt, erreicht 15.
    let u = start(table([12, 12]), 9);
    u = announce(u);
    const bidder = pendingSeats(u.hand!)[0]!;
    u = act(u, { seat: bidder, type: 'bieten' });
    u = act(u, { seat: pendingSeats(u.hand!)[0]!, type: 'respond', accept: true });
    u = playOutTable(u);
    const w = u.hand!.result!.winner;
    expect(u.match.score[w]).toBe(15);
    expect(u.match.winner).toBe(w);
    expect(u.matches[0]).toMatchObject({ no: 1, winner: w, schneider: false });
    const fresh = start(u, 10);
    expect(fresh.match).toEqual({ no: 2, score: [0, 0], winner: null, hands: 0 });
    expect(fresh.matches).toHaveLength(1);
  });

  it('tableViewFor zeigt Stand, gestrichen und die Sicht des eigenen Sitzes', () => {
    const t = announce(start(table([13, 5]), 4));
    const view = tableViewFor(t, 2);
    expect(view.match.gestrichen).toEqual([true, false]);
    expect(view.match.score).toEqual([13, 5]);
    expect(view.hand).toEqual(handViewFor(t.hand!, 2));
    expect(tableViewFor(t, null).hand!.hand).toEqual([]);
  });
});

describe('Spielschnittstelle für den Host (watten/game.ts)', () => {
  it('parseAction nimmt nur bekannte Felder und lehnt Kaputtes ab', () => {
    expect(parseAction({ type: 'schlag', rank: '6', extra: 1 })).toEqual({
      type: 'schlag',
      rank: '6',
    });
    expect(parseAction({ type: 'schlag', rank: '5' })).toBeNull();
    expect(parseAction({ type: 'trumpf', suit: 'herz' })).toEqual({ type: 'trumpf', suit: 'herz' });
    expect(parseAction({ type: 'trumpf', suit: 'rot' })).toBeNull();
    expect(parseAction({ type: 'bieten', value: 7 })).toEqual({ type: 'bieten' });
    expect(parseAction({ type: 'respond', accept: true })).toEqual({
      type: 'respond',
      accept: true,
    });
    expect(parseAction({ type: 'respond', accept: true, raise: true })).toEqual({
      type: 'respond',
      accept: true,
      raise: true,
    });
    expect(parseAction({ type: 'respond', accept: false, raise: false })).toEqual({
      type: 'respond',
      accept: false,
    });
    expect(parseAction({ type: 'respond', accept: 'ja' })).toBeNull();
    expect(parseAction({ type: 'respond', accept: true, raise: 1 })).toBeNull();
    expect(parseAction({ type: 'play', card: 'S6' })).toEqual({ type: 'play', card: 'S6' });
    expect(parseAction({ type: 'play', card: 'E6' })).toBeNull();
    expect(parseAction({ type: 'bid' })).toBeNull();
    expect(parseAction(null)).toBeNull();
  });

  it('pendingSeats: die Gefragten, sonst wer am Zug ist, nach der Runde niemand', () => {
    let s = afterAnsage();
    expect(pendingSeats(s)).toEqual([1]);
    s = apply(s, { seat: 1, type: 'bieten' });
    expect(pendingSeats(s)).toEqual([0, 2]);
    s = apply(s, { seat: 2, type: 'respond', accept: false });
    expect(pendingSeats(s)).toEqual([]);
  });

  it('fallbackAction ist die vorsichtige Wahl: halten, ablehnen oder erste Karte, nie bieten', () => {
    let s = afterAnsage();
    expect(fallbackAction(handViewFor(s, 1)).type).toBe('play');
    s = apply(s, { seat: 1, type: 'bieten' });
    expect(fallbackAction(handViewFor(s, 0))).toEqual({ type: 'respond', accept: true });
    const ansage = apply(dealHand(RULES, 0, 5), { seat: 1, type: 'schoenere' });
    expect(fallbackAction(handViewFor(ansage, 0))).toEqual({ type: 'respond', accept: false });
  });

  it('changeRules übernimmt geprüfte Regeln; bayerisch erst mit W4', () => {
    const t = createTable(RULES);
    expect(changeRules(t, { ...RULES, targetScore: 18 })?.table.rules.targetScore).toBe(18);
    expect(changeRules(t, { ...RULES, targetScore: 21 })).toBeNull();
    expect(changeRules(t, defaultRules('bayerisch'))).toBeNull();
  });
});

describe('Ganze Partien per Seed mit zufälligen erlaubten Aktionen samt Bieten', () => {
  it('80 Partien bis zum Ende; jede Runde lässt sich nachspielen', () => {
    const targets = [11, 15, 18] as const;
    for (let seed = 0; seed < 80; seed++) {
      const rng = createRng(seed + 500);
      const rules: RuleSet = {
        ...RULES,
        targetScore: targets[seed % 3]!,
        bidOnlyOnTurn: seed % 5 === 0,
      };
      let t = table([0, 0], rules);
      let rounds = 0;
      while (t.matches.length === 0) {
        t = start(t, seed * 1000 + rounds);
        rounds++;
        while (t.hand!.phase !== 'finished') {
          const h = t.hand!;
          const seats = [0, 1, 2, 3].filter((x) => legalActions(h, x).length > 0);
          expect(seats.length).toBeGreaterThan(0);
          const seat: Seat = seats[Math.floor(rng() * seats.length)]!;
          const options = legalActions(h, seat);
          // Bieten selten wählen, damit die Runden auch zu Ende gespielt werden.
          const pick = options.filter((a) => a.type !== 'bieten' || rng() < 0.1);
          const choice = (pick.length > 0 ? pick : options)[
            Math.floor(rng() * (pick.length || options.length))
          ]!;
          t = act(t, { ...choice, seat });
        }
        expect(replay(t.logs.at(-1)!)).toEqual(t.hand);
        expect(rounds).toBeLessThan(100);
      }
      const m = t.matches[0]!;
      expect(Math.max(...m.score)).toBeGreaterThanOrEqual(rules.targetScore);
      expect(m.score[m.winner]).toBeGreaterThanOrEqual(rules.targetScore);
      expect(t.history).toHaveLength(rounds);
    }
  });
});
