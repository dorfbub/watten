import { describe, expect, it } from 'vitest';
import {
  type Action,
  type Card,
  type HandState,
  type RuleSet,
  type Schlag,
  type Trumpf,
  type TableState,
  VARIANTS,
  applyAction,
  applyTableAction,
  createTable,
  dealHand,
  defaultRules,
  handViewFor,
  isPlausibleTable,
  legalActions,
  parseAction,
  parseRuleOptions,
  pendingSeats,
  replay,
  startHand,
  trickWinner,
} from '../../src/watten';
import { createRng } from '../../src/rng';

/** „Nichts“ ansagen (W6, REGELN 3.3, A22–A26, Testtabelle 7.6). */

const RULES: RuleSet = { ...defaultRules('suedtirol'), allowNichts: true };
const DEALER = 0; // Vorhand 1 sagt den Schlag, Geber 0 den Trumpf; 2 und 3 sind blind.

const cards = (s: string): Card[] => s.split(' ').filter(Boolean) as Card[];
const SCHLAG = (s: string): Schlag => (s === '–' ? 'nichts' : s === 'Weli' ? '6' : (s as Schlag));
const TRUMPF = (s: string): Trumpf => (s === '–' ? 'nichts' : (s.toLowerCase() as Trumpf));

function apply(state: HandState, action: Action): HandState {
  const r = applyAction(state, action);
  if (!r.ok) throw new Error(`${action.type} von ${action.seat}: ${r.error}`);
  return r.state;
}

function error(state: HandState, action: Action): string | null {
  const r = applyAction(state, action);
  return r.ok ? null : r.error;
}

type RankRow = [
  nr: string,
  schlag: string,
  trumpf: string,
  opt: Partial<RuleSet>,
  played: string,
  winner: Card,
];

const N_RANK: RankRow[] = [
  ['N1', '–', 'Herz', {}, 'E10 H7 HA EA', 'HA'],
  ['N2', '–', 'Herz', {}, 'HU HK EA E10', 'HK'],
  ['N3', '–', 'Herz', {}, 'S6 EA H7 SA', 'H7'],
  ['N4', '–', 'Herz', { weliAlwaysTrump: true }, 'SA S6 EA GA', 'S6'],
  ['N5', '10', '–', {}, 'HA E10 H10 GA', 'E10'],
  ['N6', '10', '–', {}, 'HU HK EA H8', 'HK'],
  ['N7', 'Weli', '–', {}, 'EA E10 S6 SA', 'S6'],
  ['N8', '–', '–', {}, 'G9 GA HA E10', 'GA'],
  ['N9', '–', '–', {}, 'S7 S6 EA HA', 'S7'],
];

describe('REGELN 7.6: Rangfolge mit „nichts“', () => {
  it.each(N_RANK)('%s: Schlag %s, Trumpf %s', (_nr, schlag, trumpf, opt, played, winner) => {
    const list = cards(played);
    const ctx = { schlag: SCHLAG(schlag), trumpf: TRUMPF(trumpf), rules: { ...RULES, ...opt } };
    expect(list[trickWinner(list, ctx)]).toBe(winner);
  });
});

type FollowRow = [
  nr: string,
  schlag: string,
  trumpf: string,
  trick: string,
  hand: string,
  allowed: string,
];

const N_FOLLOW: FollowRow[] = [
  ['N10', '–', 'Herz', 'H7', 'HU E9 S8', 'HU'],
  ['N11', '10', '–', 'H7', 'HA E10 S8', 'frei'],
  ['N12', '–', '–', 'E7', 'EA H9 S8', 'frei'],
];

describe('REGELN 7.6: Zugeben mit „nichts“', () => {
  it.each(N_FOLLOW)('%s: Schlag %s, Trumpf %s', (_nr, schlag, trumpf, trick, hand, allowed) => {
    const ctx = {
      schlag: SCHLAG(schlag),
      trumpf: TRUMPF(trumpf),
      rules: RULES,
      trick: cards(trick),
    };
    const result = VARIANTS.suedtirol!.legalCards(cards(hand), ctx);
    expect(result).toEqual(allowed === 'frei' ? cards(hand) : cards(allowed));
  });
});

describe('Ansage mit „nichts“ (A22)', () => {
  it('ohne `allowNichts` gibt es kein „nichts“, und der Kern lehnt es ab', () => {
    const plain = defaultRules('suedtirol');
    const s = dealHand(plain, DEALER, 7);
    expect(legalActions(s, 1)).not.toContainEqual({ type: 'schlag', rank: 'nichts' });
    expect(error(s, { seat: 1, type: 'schlag', rank: 'nichts' })).toBe('illegal_schlag');
    const t = apply(s, { seat: 1, type: 'schlag', rank: 'K' });
    expect(error(t, { seat: 0, type: 'trumpf', suit: 'nichts' })).toBe('illegal_trumpf');
  });

  it('mit `allowNichts`: beide Ansager dürfen „nichts“ sagen, unabhängig voneinander', () => {
    let s = dealHand(RULES, DEALER, 7);
    const schlagActions = legalActions(s, 1);
    expect(schlagActions.at(-3)).toEqual({ type: 'schlag', rank: 'nichts' }); // vor Schönere, Schlagtausch
    expect(schlagActions[0]).toEqual({ type: 'schlag', rank: 'A' }); // Notfallzug bleibt ein Rang
    s = apply(s, { seat: 1, type: 'schlag', rank: 'nichts' });
    expect(legalActions(s, 0).at(-1)).toEqual({ type: 'trumpf', suit: 'nichts' });
    s = apply(s, { seat: 0, type: 'trumpf', suit: 'nichts' });
    expect(s.phase).toBe('playing');
    expect(s.ansage).toMatchObject({ schlag: 'nichts', trumpf: 'nichts' });
  });

  it('Blindwatten: Blinde erfahren nicht, dass „nichts“ gesagt wurde', () => {
    const base = dealHand(RULES, DEALER, 7);
    const viaNichts = apply(apply(base, { seat: 1, type: 'schlag', rank: 'nichts' }), {
      seat: 0,
      type: 'trumpf',
      suit: 'nichts',
    });
    const viaRank = apply(apply(base, { seat: 1, type: 'schlag', rank: 'O' }), {
      seat: 0,
      type: 'trumpf',
      suit: 'herz',
    });
    for (const seat of [2, 3]) {
      expect(handViewFor(viaNichts, seat)).toEqual(handViewFor(viaRank, seat));
    }
    expect(handViewFor(viaNichts, 1)).toMatchObject({ schlag: 'nichts', trumpf: 'nichts' });
  });

  it('parseAction nimmt „nichts“ an, sonst nichts Neues', () => {
    expect(parseAction({ type: 'schlag', rank: 'nichts' })).toEqual({
      type: 'schlag',
      rank: 'nichts',
    });
    expect(parseAction({ type: 'trumpf', suit: 'nichts' })).toEqual({
      type: 'trumpf',
      suit: 'nichts',
    });
    expect(parseAction({ type: 'trumpf', suit: 'nix' })).toBeNull();
  });

  it('die Option lässt sich jetzt einschalten', () => {
    expect(parseRuleOptions(RULES)?.allowNichts).toBe(true);
  });
});

describe('ganze Partien mit „nichts“', () => {
  it('40 Partien mit zufälligen Zügen (auch „nichts“): regelkonform, nachspielbar, plausibel', () => {
    let nichtsSeen = 0;
    for (let m = 0; m < 40; m++) {
      const rng = createRng([m, 99, 3, 7]);
      let table: TableState = createTable(RULES);
      table = {
        ...table,
        seats: table.seats.map((_, i) => ({ name: `S${i}`, kind: 'bot', connected: true })),
      };
      let n = 0;
      while (table.matches.length === 0) {
        const started = startHand(table, [m, n++, 5, 1]);
        if (!started.ok) throw new Error(started.error);
        table = started.table;
        while (table.hand!.phase !== 'finished') {
          const seat = pendingSeats(table.hand!)[0]!;
          const actions = legalActions(table.hand!, seat).filter(
            (a) => a.type !== 'bieten' || rng() < 0.1,
          );
          const action = actions[Math.floor(rng() * actions.length)]!;
          if (
            (action.type === 'schlag' && action.rank === 'nichts') ||
            (action.type === 'trumpf' && action.suit === 'nichts')
          )
            nichtsSeen++;
          const r = applyTableAction(table, { ...action, seat });
          if (!r.ok) throw new Error(r.error);
          table = r.table;
        }
        expect(JSON.stringify(replay(table.logs.at(-1)!))).toBe(JSON.stringify(table.hand));
        expect(isPlausibleTable(JSON.parse(JSON.stringify(table)))).toBe(true);
      }
    }
    expect(nichtsSeen).toBeGreaterThan(10);
  });
});
