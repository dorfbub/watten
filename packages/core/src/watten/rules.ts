/**
 * Tischregeln für Watten: alle Optionen aus REGELN 6, flach in einem `RuleSet`. Alles, was
 * sich Runden aussuchen können sollen, gehört hier hinein – nicht als Konstante in die
 * Spiellogik.
 *
 * Optionen der jeweils anderen Variante sind wirkungslos und stehen immer auf ihrem Standard.
 */

import { VARIANT_IDS, type Variant } from './cards';

/** Wählbare Spielziele (REGELN 3.8). */
export const TARGET_SCORES = [11, 15, 18] as const;
export type TargetScore = (typeof TARGET_SCORES)[number];

/**
 * Spielstärke der Bots am Tisch. Keine Spielregel, aber eine Einstellung des Gastgebers, die mit
 * den Regeln in Sicht und Speicherstand reist; der Kern selbst wertet sie nicht aus.
 */
export const BOT_STRENGTHS = ['anfaenger', 'normal', 'stark'] as const;
export type BotStrength = (typeof BOT_STRENGTHS)[number];

/**
 * Kennung des Kartenbilds, z. B. `bayerisch`. Wie `botStrength` keine Spielregel, sondern eine
 * Einstellung des Gastgebers für alle am Tisch. Der Kern kennt die Sätze nicht: Er prüft nur die
 * Form der Kennung; welche Sätze es gibt, weiß die Oberfläche.
 */
export type CardSetId = string;
export const DEFAULT_CARD_SET: CardSetId = 'bayerisch';
/** Standard für Südtirol: Das Salzburger Blatt hat die Weli. */
export const SUEDTIROL_CARD_SET: CardSetId = 'salzburger';
const CARD_SET_ID = /^[a-z][a-z0-9-]{0,31}$/;

/** Hat die Kennung eines Kartenbilds die erlaubte Form (Kleinbuchstaben, Ziffern, Bindestrich)? */
export function isCardSetId(value: unknown): value is CardSetId {
  return typeof value === 'string' && CARD_SET_ID.test(value);
}

export const GESTRICHEN_BIDS = ['aus', 3, 4] as const;
export const GESTRICHEN_DECLINE_POINTS = [2, 3] as const;
export const GUATE_ZU_SCHELLEN_ASS = ['sieben', 'weli'] as const;
export const TRUMPF_ODER_KRITISCH_PARTNER = ['nurTrumpf', 'wieGegner'] as const;
export const MASCHINE_RULES = ['aus', 'aufdecken'] as const;

/** Die Optionen heißen wie in der Tabelle in REGELN 6; dort stehen auch die Abschnitte. */
export interface RuleSet {
  variant: Variant;
  targetScore: TargetScore;
  /** Verdeckte Ansage; bayerisch immer `false`. */
  blind: boolean;
  /** Bieten nur, wenn das eigene Team am Zug ist. */
  bidOnlyOnTurn: boolean;
  /** „Nichts“ ansagen. Kommt erst mit W6, bis dahin immer `false`. */
  allowNichts: boolean;
  schoenere: boolean;
  schlagtausch: boolean;
  /** Geber sieht oberste und unterste Karte des Reststapels (Südtirol). */
  dealerSeesStock: boolean;
  /** Ausgespielter Guate löst Trumpfzwang aus (Südtirol). */
  zugebenAufGuaten: boolean;
  /** Die Weli ist immer der kleinste Trumpf (Südtirol). */
  weliAlwaysTrump: boolean;
  /** Bei Schlag Weli ist die Trumpf-7 Guate (Südtirol). */
  weliGuate: boolean;
  /** Guate bei Schlag Ass und Trumpf Schellen (Südtirol). */
  guateZuSchellenAss: (typeof GUATE_ZU_SCHELLEN_ASS)[number];
  /** Erster Stich bleibt bis nach dem zweiten offen (Südtirol, nur mit `blind`). */
  ersterStichOffen: boolean;
  /** Automatisches Gebot, wenn genau ein Team gestrichen ist. */
  gestrichenBid: (typeof GESTRICHEN_BIDS)[number];
  /** Mindestabstand dafür (ganze Zahl ≥ 0). */
  gestrichenMinLead: number;
  /** Punkte für das andere Team, wenn das gestrichene ablehnt. */
  gestrichenDeclinePoints: (typeof GESTRICHEN_DECLINE_POINTS)[number];
  /** Kritische beim Abheben behalten (bayerisch). */
  abhebenKritische: boolean;
  /** „Trumpf oder Kritisch“ nur im ersten Stich (bayerisch). */
  trumpfOderKritischOnlyFirstTrick: boolean;
  /** Pflicht des Partners bei „Trumpf oder Kritisch“ (bayerisch). */
  trumpfOderKritischPartner: (typeof TRUMPF_ODER_KRITISCH_PARTNER)[number];
  /** Alle drei Kritischen (bayerisch). */
  maschine: (typeof MASCHINE_RULES)[number];
  botStrength: BotStrength;
  cardSet: CardSetId;
}

/** Der Gastgeber darf jedes Feld stellen (vor dem ersten Spiel). */
export type RuleOptions = RuleSet;

/** Optionen, die nur Südtirol bzw. nur das bayerische Spiel kennt (Spalte „–“ in REGELN 6). */
const SUEDTIROL_ONLY = [
  'blind',
  'allowNichts',
  'dealerSeesStock',
  'zugebenAufGuaten',
  'weliAlwaysTrump',
  'weliGuate',
  'guateZuSchellenAss',
  'ersterStichOffen',
] as const satisfies readonly (keyof RuleSet)[];

const BAYERISCH_ONLY = [
  'abhebenKritische',
  'trumpfOderKritischOnlyFirstTrick',
  'trumpfOderKritischPartner',
  'maschine',
] as const satisfies readonly (keyof RuleSet)[];

function suedtirolDefaults(): RuleSet {
  return {
    variant: 'suedtirol',
    targetScore: 15,
    blind: true,
    bidOnlyOnTurn: false,
    allowNichts: false,
    schoenere: true,
    schlagtausch: true,
    dealerSeesStock: false,
    zugebenAufGuaten: true,
    weliAlwaysTrump: false,
    weliGuate: false,
    guateZuSchellenAss: 'sieben',
    ersterStichOffen: true,
    gestrichenBid: 4,
    gestrichenMinLead: 4,
    gestrichenDeclinePoints: 2,
    // Wirkungslos in Südtirol; Standard des bayerischen Spiels.
    abhebenKritische: true,
    trumpfOderKritischOnlyFirstTrick: true,
    trumpfOderKritischPartner: 'nurTrumpf',
    maschine: 'aus',
    botStrength: 'normal',
    cardSet: SUEDTIROL_CARD_SET,
  };
}

/** Standardwerte je Variante (Spalten „Standard S“ und „Standard B“ in REGELN 6). */
export function defaultRules(variant: Variant): RuleSet {
  const suedtirol = suedtirolDefaults();
  if (variant === 'suedtirol') return suedtirol;
  return {
    ...suedtirol,
    variant: 'bayerisch',
    blind: false, // bayerisch wird immer offen angesagt
    schoenere: false,
    schlagtausch: false,
    gestrichenBid: 3,
    gestrichenMinLead: 0,
    cardSet: DEFAULT_CARD_SET,
  };
}

/** Standard eines neuen Tisches: Südtiroler Watten, blind. */
export const DEFAULT_RULES: RuleSet = defaultRules('suedtirol');

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isBool(v: unknown): v is boolean {
  return typeof v === 'boolean';
}

function isOneOf<const T extends string | number>(list: readonly T[], v: unknown): v is T {
  return (list as readonly unknown[]).includes(v);
}

/**
 * Prüft Einstellungen aus unsicherer Quelle (Netz, Speicherstand) und gibt sie als frisches
 * Objekt zurück – oder `null`, wenn irgendetwas nicht passt. Jedes Feld muss da sein und eine
 * gültige Form haben, unbekannte Felder fallen weg. Optionen der anderen Variante werden auf
 * ihren Standard zurückgesetzt, damit nie z. B. „bayerisch mit `weliGuate`“ gespeichert ist.
 */
export function parseRuleOptions(raw: unknown): RuleOptions | null {
  if (!isObj(raw)) return null;
  const {
    variant,
    targetScore,
    blind,
    bidOnlyOnTurn,
    allowNichts,
    schoenere,
    schlagtausch,
    dealerSeesStock,
    zugebenAufGuaten,
    weliAlwaysTrump,
    weliGuate,
    guateZuSchellenAss,
    ersterStichOffen,
    gestrichenBid,
    gestrichenMinLead,
    gestrichenDeclinePoints,
    abhebenKritische,
    trumpfOderKritischOnlyFirstTrick,
    trumpfOderKritischPartner,
    maschine,
    botStrength,
    cardSet,
  } = raw;
  if (!isOneOf(VARIANT_IDS, variant)) return null;
  if (!isOneOf(TARGET_SCORES, targetScore)) return null;
  if (!isBool(blind) || !isBool(bidOnlyOnTurn) || !isBool(allowNichts)) return null;
  if (!isBool(schoenere) || !isBool(schlagtausch) || !isBool(dealerSeesStock)) return null;
  if (!isBool(zugebenAufGuaten) || !isBool(weliAlwaysTrump) || !isBool(weliGuate)) return null;
  if (!isOneOf(GUATE_ZU_SCHELLEN_ASS, guateZuSchellenAss)) return null;
  if (!isBool(ersterStichOffen)) return null;
  if (!isOneOf(GESTRICHEN_BIDS, gestrichenBid)) return null;
  if (!Number.isSafeInteger(gestrichenMinLead) || (gestrichenMinLead as number) < 0) return null;
  if (!isOneOf(GESTRICHEN_DECLINE_POINTS, gestrichenDeclinePoints)) return null;
  if (!isBool(abhebenKritische) || !isBool(trumpfOderKritischOnlyFirstTrick)) return null;
  if (!isOneOf(TRUMPF_ODER_KRITISCH_PARTNER, trumpfOderKritischPartner)) return null;
  if (!isOneOf(MASCHINE_RULES, maschine)) return null;
  if (!isOneOf(BOT_STRENGTHS, botStrength)) return null;
  if (!isCardSetId(cardSet)) return null;

  const options: RuleOptions = {
    variant,
    targetScore,
    blind,
    bidOnlyOnTurn,
    allowNichts,
    schoenere,
    schlagtausch,
    dealerSeesStock,
    zugebenAufGuaten,
    weliAlwaysTrump,
    weliGuate,
    guateZuSchellenAss,
    ersterStichOffen,
    gestrichenBid,
    gestrichenMinLead: gestrichenMinLead as number,
    gestrichenDeclinePoints,
    abhebenKritische,
    trumpfOderKritischOnlyFirstTrick,
    trumpfOderKritischPartner,
    maschine,
    botStrength,
    cardSet,
  };
  const inactive = variant === 'suedtirol' ? BAYERISCH_ONLY : SUEDTIROL_ONLY;
  const defaults = defaultRules(variant);
  const reset = Object.fromEntries(inactive.map((key) => [key, defaults[key]]));
  const result: RuleOptions = { ...options, ...(reset as Partial<RuleOptions>) };
  // „Nichts ansagen“ kennt der Kern erst ab W6.
  return result.allowNichts ? null : result;
}

/** Übernimmt geprüfte Einstellungen in ein `RuleSet`. */
export function withRuleOptions(rules: RuleSet, options: RuleOptions): RuleSet {
  return { ...rules, ...options };
}
