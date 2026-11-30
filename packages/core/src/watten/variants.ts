/**
 * Was je Variante anders ist (Entwurf 4.2): Blatt, erlaubte Schläge, Rangfolge im Stich und die
 * Zugebepflicht der Wissenden. `hand.ts` ruft nur diese Hooks; die Testtabellen aus REGELN 7
 * laufen direkt gegen `tier`, `trickWinner` und `legalCards`, ohne `HandState`.
 *
 * Seit W5a gibt es den Eintrag `suedtirol`; `bayerisch` folgt mit W4.
 */

import {
  type Card,
  type Rank,
  type Schlag,
  type Suit,
  type Trumpf,
  type Variant,
  RANKS,
  WELI,
} from './cards';
import { card, createDeck, naturalIndex, rankOf, suitOf } from './cards';
import type { RuleSet } from './rules';

/** Stufe einer Karte im Stich (REGELN 3.5); kleinere Zahl = höher. */
export type Tier = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/** Schlag und Trumpf einer Runde samt den Regeln, die die Rangfolge beeinflussen. */
export interface RankContext {
  /** `'nichts'`: kein Schlag (A23). */
  schlag: Schlag;
  /** `'nichts'`: kein Trumpf (A24). */
  trumpf: Trumpf;
  rules: RuleSet;
}

/** Für die Zugebepflicht: zusätzlich die Karten, die schon im laufenden Stich liegen. */
export interface FollowContext extends RankContext {
  /** Karten im laufenden Stich, in Spielfolge (die erste ist das Ausspiel). */
  trick: readonly Card[];
}

export interface VariantDefinition {
  deck(): Card[];
  /** Erlaubte Schläge (Südtirol mit Weli). */
  schlaege(rules: RuleSet): Rank[];
  /** Stufe einer Karte; `led` ist die ausgespielte Karte des Stichs. */
  tier(c: Card, led: Card, ctx: RankContext): Tier;
  /** Erlaubte Karten eines wissenden Spielers, der nicht ausspielt. */
  legalCards(hand: readonly Card[], ctx: FollowContext): Card[];
  /** Abheben: Südtirol nur ansehen, bayerisch ggf. Kette des Behaltens (W4). */
  cut: 'ansehen' | 'kritischeBehalten';
}

// --- Südtirol -------------------------------------------------------------------------------

/** Die Ränge in natürlicher Reihenfolge ohne die 6 (für Guate „eins drüber“, Schlag Ass → 7). */
const RING = RANKS.filter((r) => r !== '6');

/**
 * Farbe, zu der eine Karte in dieser Runde gehört (REGELN 4.5): Die Weli wechselt als Schlag und
 * mit `weliAlwaysTrump` in die Trumpffarbe, sonst ist sie die kleinste Schellen.
 */
export function effectiveSuit(c: Card, ctx: RankContext): Suit {
  if (ctx.trumpf === 'nichts') return suitOf(c);
  if (c === WELI && (ctx.schlag === '6' || ctx.rules.weliAlwaysTrump)) return ctx.trumpf;
  return suitOf(c);
}

/**
 * Der Rechte: Schlagrang in Trumpffarbe; bei Schlag Weli die Weli selbst (auch ohne Trumpf die
 * höchste Karte, A24). Ohne Schlag oder ohne Trumpf gibt es keinen (A23, A24).
 */
export function rechterOf(ctx: RankContext): Card | null {
  if (ctx.schlag === '6') return WELI;
  if (ctx.schlag === 'nichts' || ctx.trumpf === 'nichts') return null;
  return card(ctx.trumpf, ctx.schlag);
}

/**
 * Der Guate (REGELN 4.3): Trumpfkarte einen Rang über dem Schlag; Schlag Ass → Trumpf-7 (bei
 * Trumpf Schellen mit `guateZuSchellenAss: 'weli'` die Weli); Schlag Weli → keiner (mit
 * `weliGuate` die Trumpf-7).
 */
export function guateOf(ctx: RankContext): Card | null {
  const { schlag, trumpf, rules } = ctx;
  // Ohne Schlag oder ohne Trumpf gibt es keinen Guaten (A23, A24).
  if (schlag === 'nichts' || trumpf === 'nichts') return null;
  if (schlag === '6') return rules.weliGuate ? card(trumpf, '7') : null;
  if (schlag === 'A') {
    return trumpf === 'schellen' && rules.guateZuSchellenAss === 'weli' ? WELI : card(trumpf, '7');
  }
  return card(trumpf, RING[RING.indexOf(schlag) - 1]!);
}

/**
 * Ein weiterer Schlag: Schlagrang, aber nicht der Rechte. Bei Schlag Weli gibt es keine; ohne
 * Trumpf sind alle vier Karten des Schlags gleichrangige Schläge (A24).
 */
function isWeitererSchlag(c: Card, ctx: RankContext): boolean {
  return (
    ctx.schlag !== '6' &&
    ctx.schlag !== 'nichts' &&
    rankOf(c) === ctx.schlag &&
    c !== rechterOf(ctx)
  );
}

/**
 * Ist die Karte in dieser Runde ein Trumpf (Trumpffarbe, also auch Rechter und Guate)? Ohne
 * Trumpf ist keine Karte Trumpf – auch die Weli als Schlag nicht (A24, A26).
 */
export function isTrump(c: Card, ctx: RankContext): boolean {
  if (ctx.trumpf === 'nichts') return false;
  return c === guateOf(ctx) || c === rechterOf(ctx) || effectiveSuit(c, ctx) === ctx.trumpf;
}

function suedtirolTier(c: Card, led: Card, ctx: RankContext): Tier {
  const guate = guateOf(ctx);
  const rechter = rechterOf(ctx);
  if (guate !== null && c === guate) return 2;
  if (rechter !== null && c === rechter) return 3;
  if (isWeitererSchlag(c, ctx)) return 4;
  if (effectiveSuit(c, ctx) === ctx.trumpf) return 5;
  if (effectiveSuit(c, ctx) === effectiveSuit(led, ctx)) return 6;
  return 7;
}

/**
 * Zugeben bei Trumpf (REGELN 4.6): Ist das Ausspiel ein Trumpf (der Guate nur mit
 * `zugebenAufGuaten`), muss der Wissende einen Trumpf spielen, sofern er einen hat, der weder
 * Rechter noch Guate ist. Statt Trumpf darf er immer einen weiteren Schlag spielen (A4); Rechter
 * und Guate erfüllen die Pflicht ebenfalls.
 */
function suedtirolLegalCards(hand: readonly Card[], ctx: FollowContext): Card[] {
  const led = ctx.trick[0];
  if (led === undefined) return [...hand];
  const guate = guateOf(ctx);
  // Ohne Trumpf gibt es keinen Trumpfzwang (A26).
  const triggers = isTrump(led, ctx) && (led !== guate || ctx.rules.zugebenAufGuaten);
  if (!triggers) return [...hand];
  const rechter = rechterOf(ctx);
  const bound = hand.some((c) => isTrump(c, ctx) && c !== rechter && c !== guate);
  if (!bound) return [...hand];
  return hand.filter((c) => isTrump(c, ctx) || isWeitererSchlag(c, ctx));
}

const SUEDTIROL: VariantDefinition = {
  deck: () => createDeck('suedtirol'),
  schlaege: () => [...RANKS],
  tier: suedtirolTier,
  legalCards: suedtirolLegalCards,
  cut: 'ansehen',
};

/** Registry der Varianten; `bayerisch` kommt mit W4. */
export const VARIANTS: Partial<Record<Variant, VariantDefinition>> = { suedtirol: SUEDTIROL };

/** Die Definition der Variante; wirft, solange sie noch nicht umgesetzt ist. */
export function variantOf(rules: Pick<RuleSet, 'variant'>): VariantDefinition {
  const def = VARIANTS[rules.variant];
  if (!def) throw new Error(`Variante ${rules.variant} ist noch nicht umgesetzt`);
  return def;
}

/**
 * Gewinner eines Stichs (Index in `cards`, also relativ zum Ausspieler): die höchste Stufe; unter
 * weiteren Schlägen der zuerst gespielte, unter Trümpfen und der ausgespielten Farbe die
 * natürliche Reihenfolge.
 */
export function trickWinner(cards: readonly Card[], ctx: RankContext): number {
  const def = variantOf(ctx.rules);
  const led = cards[0]!;
  let best = 0;
  let bestTier = def.tier(led, led, ctx);
  for (let i = 1; i < cards.length; i++) {
    const c = cards[i]!;
    const t = def.tier(c, led, ctx);
    if (t === 7) continue;
    const better =
      t < bestTier || (t === bestTier && t >= 5 && naturalIndex(c) < naturalIndex(cards[best]!));
    if (better) {
      best = i;
      bestTier = t;
    }
  }
  return best;
}
