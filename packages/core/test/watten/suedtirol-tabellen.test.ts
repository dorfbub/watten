import { describe, expect, it } from 'vitest';
import {
  type Card,
  type Rank,
  type RuleSet,
  type Suit,
  VARIANTS,
  defaultRules,
  trickWinner,
} from '../../src/watten';

/** Testtabellen aus REGELN 7.1 und 7.2 (Südtirol), Spalten wie dort. */

const SUIT: Record<string, Suit> = {
  Eichel: 'eichel',
  Gras: 'gras',
  Herz: 'herz',
  Schellen: 'schellen',
};
const RANK = (s: string): Rank => (s === 'Weli' ? '6' : (s as Rank));
const cards = (s: string): Card[] => s.split(' ').filter(Boolean) as Card[];
const rules = (options: Partial<RuleSet> = {}): RuleSet => ({
  ...defaultRules('suedtirol'),
  ...options,
});

type RankRow = [
  nr: string,
  schlag: string,
  trumpf: string,
  opt: Partial<RuleSet>,
  played: string,
  winner: Card,
];

const R: RankRow[] = [
  ['R1', '10', 'Herz', {}, 'H7 HU SA S9', 'HU'],
  ['R2', '10', 'Herz', {}, 'S7 S10 E9 EA', 'S10'],
  ['R3', '10', 'Herz', {}, 'S10 E10 HA S6', 'S10'],
  ['R4', '10', 'Herz', {}, 'H10 E9 HA G10', 'H10'],
  ['R5', '10', 'Herz', {}, 'H10 HU E10 HA', 'HU'],
  ['R6', '10', 'Herz', {}, 'EA E7 H7 EK', 'H7'],
  ['R7', '10', 'Herz', {}, 'EK GA SA EA', 'EA'],
  ['R8', '10', 'Herz', {}, 'E7 GA SA E8', 'E8'],
  ['R9', '10', 'Herz', {}, 'HA HK E10 HO', 'E10'],
  ['R10', 'A', 'Gras', {}, 'EA G7 GA GK', 'G7'],
  ['R11', 'A', 'Gras', {}, 'GK EA SA G8', 'EA'],
  ['R12', 'A', 'Gras', {}, 'GA EA G7 HA', 'G7'],
  ['R13', '7', 'Eichel', {}, 'H7 E8 E7 G7', 'E8'],
  ['R14', '7', 'Eichel', {}, 'H7 G7 EA S7', 'H7'],
  ['R15', 'U', 'Gras', {}, 'GK GA GO GU', 'GO'],
  ['R16', 'Weli', 'Eichel', {}, 'EA S6 EU E7', 'S6'],
  ['R17', 'Weli', 'Eichel', { weliGuate: true }, 'EA S6 E7 EK', 'E7'],
  ['R18', 'Weli', 'Schellen', {}, 'S7 SA S6 EA', 'S6'],
  ['R19', '9', 'Schellen', {}, 'S6 S8 EA HK', 'S8'],
  ['R20', '9', 'Schellen', {}, 'S6 EA HK GA', 'S6'],
  ['R21', '9', 'Herz', {}, 'SK S6 S7 EA', 'SK'],
  ['R22', '9', 'Herz', {}, 'S6 S7 EA GA', 'S7'],
  ['R23', '9', 'Herz', { weliAlwaysTrump: true }, 'SK S6 S7 EA', 'S6'],
  ['R24', '9', 'Herz', { weliAlwaysTrump: true }, 'S6 H7 EA GA', 'H7'],
  ['R25', 'A', 'Schellen', {}, 'SA S6 S7 SK', 'S7'],
  ['R26', 'A', 'Schellen', { guateZuSchellenAss: 'weli' }, 'SA S6 S7 SK', 'S6'],
  ['R27', 'A', 'Schellen', { guateZuSchellenAss: 'weli' }, 'S7 SK EA GA', 'EA'],
  ['R28', 'K', 'Herz', {}, 'HO HK HA EK', 'HA'],
];

describe('REGELN 7.1: Rangfolge Südtirol', () => {
  it.each(R)('%s: Schlag %s, Trumpf %s', (_nr, schlag, trumpf, opt, played, winner) => {
    const list = cards(played);
    const ctx = { schlag: RANK(schlag), trumpf: SUIT[trumpf]!, rules: rules(opt) };
    expect(list[trickWinner(list, ctx)]).toBe(winner);
  });
});

type FollowRow = [
  nr: string,
  schlag: string,
  trumpf: string,
  opt: Partial<RuleSet>,
  trick: string,
  hand: string,
  allowed: string | 'frei',
];

/**
 * Z7 (blinder Spieler), Z21 (offenes Watten) und Z22 (Ausspieler) hängen am Sitz und stehen in
 * `suedtirol-runde.test.ts`; hier die Pflicht eines Wissenden, der nicht ausspielt.
 */
const Z: FollowRow[] = [
  ['Z1', '10', 'Herz', {}, 'H7', 'HA E9 S8', 'HA'],
  ['Z2', '10', 'Herz', {}, 'H7', 'HA E10 S8', 'HA E10'],
  ['Z3', '10', 'Herz', {}, 'H7', 'H10 E9 S8', 'frei'],
  ['Z4', '10', 'Herz', {}, 'H7', 'HU H10 E9', 'frei'],
  ['Z5', '10', 'Herz', {}, 'H7', 'HU H8 E9', 'HU H8'],
  ['Z6', '10', 'Herz', {}, 'H7', 'H10 H8 E9', 'H10 H8'],
  ['Z8', '10', 'Herz', {}, 'H7', 'E10 S8 GA', 'frei'],
  ['Z9', '10', 'Herz', {}, 'HU', 'H8 E9 S8', 'H8'],
  ['Z10', '10', 'Herz', { zugebenAufGuaten: false }, 'HU', 'H8 E9 S8', 'frei'],
  ['Z11', '10', 'Herz', {}, 'H10', 'H8 E9 S8', 'H8'],
  ['Z12', '10', 'Herz', {}, 'E10', 'H8 E9 S8', 'frei'],
  ['Z13', '10', 'Herz', {}, 'EA', 'H8 E9 S8', 'frei'],
  ['Z14', '10', 'Herz', {}, 'H7 S10', 'H8 E9 GA', 'H8'],
  ['Z15', '10', 'Schellen', {}, 'S6', 'S9 H8 E7', 'S9'],
  ['Z16', '10', 'Schellen', {}, 'S7', 'S6 H8 E7', 'S6'],
  ['Z17', '10', 'Herz', {}, 'S6', 'H9 E8 S7', 'frei'],
  ['Z18', '10', 'Herz', { weliAlwaysTrump: true }, 'S6', 'H9 E8 S7', 'H9'],
  ['Z19', 'Weli', 'Herz', {}, 'S6', 'H9 E8 S7', 'H9'],
  ['Z20', 'Weli', 'Herz', {}, 'H7', 'S6 E8 G7', 'frei'],
];

describe('REGELN 7.2: Zugeben Südtirol (Wissender, nicht Ausspieler)', () => {
  it.each(Z)('%s: Schlag %s, Trumpf %s', (_nr, schlag, trumpf, opt, trick, hand, allowed) => {
    const ctx = {
      schlag: RANK(schlag),
      trumpf: SUIT[trumpf]!,
      rules: rules(opt),
      trick: cards(trick),
    };
    const result = VARIANTS.suedtirol!.legalCards(cards(hand), ctx);
    expect(result).toEqual(allowed === 'frei' ? cards(hand) : cards(allowed));
  });
});
