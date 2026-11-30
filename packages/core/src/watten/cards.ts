/**
 * Kartenmodell für Watten: einfachdeutsches Blatt, im Südtiroler Spiel mit der Weli.
 *
 * Eine Karte ist ein kurzer String aus Farbkürzel + Rang, z. B. "EA" (Eichel-Ass),
 * "HO" (Herz-Ober), "S10" (Schellen-Zehner) oder "S6" (Weli). Strings lassen sich direkt
 * vergleichen, serialisieren und über das Netz schicken.
 *
 * Augen gibt es beim Watten nicht, gezählt werden nur Stiche (REGELN 2).
 */

export const VARIANT_IDS = ['suedtirol', 'bayerisch'] as const;
export type Variant = (typeof VARIANT_IDS)[number];

export const SUITS = ['eichel', 'gras', 'herz', 'schellen'] as const;
export type Suit = (typeof SUITS)[number];

/**
 * Natürliche Reihenfolge einer Farbe (hoch → niedrig). Anders als im Schafkopf steht der Zehner
 * unter dem Unter. Die 6 gibt es nur als Weli (`S6`).
 */
export const RANKS = ['A', 'K', 'O', 'U', '10', '9', '8', '7', '6'] as const;
export type Rank = (typeof RANKS)[number];

/**
 * „Nichts“ als Schlag bzw. Trumpf (Option `allowNichts`, REGELN 3.3, A22): Dann gibt es keinen
 * Schlag bzw. keinen Trumpf.
 */
export const NICHTS = 'nichts' as const;
/** Was als Schlag angesagt sein kann. */
export type Schlag = Rank | typeof NICHTS;
/** Was als Trumpf angesagt sein kann. */
export type Trumpf = Suit | typeof NICHTS;

const SUIT_CODE = { eichel: 'E', gras: 'G', herz: 'H', schellen: 'S' } as const;
type SuitCode = (typeof SUIT_CODE)[Suit];
const CODE_SUIT: Record<string, Suit> = { E: 'eichel', G: 'gras', H: 'herz', S: 'schellen' };

/** `S6` ist die Weli; `E6`, `G6` und `H6` gibt es in keinem Blatt (`isCard` lehnt sie ab). */
export type Card = `${SuitCode}${Rank}`;

/**
 * Die Weli: im Kartenmodell eine gewöhnliche Karte mit Farbe Schellen und Rang 6. Ihre
 * Sonderrollen ergeben sich erst aus Schlag, Trumpf und Regeln.
 */
export const WELI = 'S6' satisfies Card;

export function card(suit: Suit, rank: Rank): Card {
  return `${SUIT_CODE[suit]}${rank}`;
}

export function suitOf(c: Card): Suit {
  return CODE_SUIT[c.charAt(0)]!;
}

export function rankOf(c: Card): Rank {
  return c.slice(1) as Rank;
}

/** Stelle in `RANKS` (0 = Ass); kleinere Zahl = höher. Für Farbe und Guate („eins drüber“). */
export function naturalIndex(c: Card): number {
  return RANKS.indexOf(rankOf(c));
}

/** Blatt der Variante: bayerisch 32 Karten (7 bis Ass), Südtirol 33 (dazu die Weli). */
export function createDeck(variant: Variant): Card[] {
  const ranks = RANKS.filter((r) => r !== '6');
  const deck = SUITS.flatMap((suit) => ranks.map((rank) => card(suit, rank)));
  return variant === 'suedtirol' ? [...deck, WELI] : deck;
}

const ALL_CARDS = new Set<string>(createDeck('suedtirol'));

/**
 * Ist der Wert eine der 33 Karten des Südtiroler Blatts? Ob sie ins Blatt der gespielten
 * Variante gehört, ergibt sich beim Anwenden: Was nicht gegeben wurde, ist nie in einer Hand.
 */
export function isCard(value: unknown): value is Card {
  return typeof value === 'string' && ALL_CARDS.has(value);
}
