import type {
  Card,
  CompletedTrick,
  HandView,
  RuleSet,
  Schlag,
  Seat,
  Trumpf,
} from '@schafkopf/core';
import type { RuleId } from './rules';

/**
 * Worum es geht: Schlag oder Trumpf ansagen, eine Karte wählen, auf eine Rückfrage antworten
 * (Gebot halten/gehen, die Vier, Schönere, Schlagtausch) oder selbst bieten.
 */
export type AskKind = 'schlag' | 'trumpf' | 'card' | 'respond' | 'bieten';

/**
 * Alles, was der Trainer bekommt – genau das, was der Mensch am Tisch selbst weiß: seine Sicht,
 * die öffentlichen Tischregeln, den eigenen Sitz und die Stiche, die er hat fallen sehen.
 */
export interface TutorInput {
  view: HandView;
  rules: RuleSet;
  seat: Seat;
  /**
   * Alle fertigen Stiche dieser Runde. Passt die Zahl nicht zu `view.tricksWon` (etwa nach dem
   * Neuladen), rechnet der Trainer nicht, sondern begründet nur mit Faustregeln.
   */
  history: readonly CompletedTrick[];
}

/** Aufwand und Zufall der Rechnung. */
export interface TutorOptions {
  seed?: number;
  samples?: number;
  now?: () => number;
  budgetMs?: number;
}

/** Eine Möglichkeit, über die der Trainer spricht. */
export type TutorOption =
  | { type: 'schlag'; rank: Schlag }
  | { type: 'trumpf'; suit: Trumpf }
  | { type: 'card'; card: Card }
  | { type: 'respond'; accept: boolean; raise?: boolean }
  /** Bieten oder nicht (`bid: false` = einfach weiterspielen). */
  | { type: 'bieten'; bid: boolean }
  | { type: 'schoenere' }
  | { type: 'schlagtausch' };

/** Platzhalter für Texte: Karten (`"EO"`), Sitze (Zahl), Ränge, Farben, Zahlen. */
export type Params = Record<string, string | number>;

/** Ein Text als Kennung plus Platzhalter; die deutschen Texte stehen in der Oberfläche. */
export interface Message {
  key: string;
  params: Params;
}

/** Bereich einer Faustregel (siehe docs/STRATEGIEN-WATTEN.md). */
export type Area = 'ansage' | 'bieten' | 'karte' | 'blind';

/** Eine Faustregel, die in der Lage greift, und die Möglichkeiten, für die sie spricht. */
export interface RuleHit {
  id: RuleId;
  area: Area;
  favored: TutorOption[];
  params: Params;
}

/** Wert einer Möglichkeit: Gewinnchance und erwartete Punkte (aus Sicht des Fragenden). */
export interface OptionValue {
  option: TutorOption;
  /** Gewinnchance der eigenen Partei in dieser Runde (0–1); `null`, wenn nicht gerechnet. */
  chance: number | null;
  /** Erwartete Punkte für die eigene Partei; `null`, wenn nicht gerechnet. */
  points: number | null;
}

export type ImportanceLevel = 'niedrig' | 'mittel' | 'hoch';

export interface Importance {
  /** Was ein naheliegender Fehlgriff kostet, in Punkten (erwartet). */
  stakePoints: number;
  level: ImportanceLevel;
  /** Meldet sich der Trainer im Automatikmodus von selbst? */
  auto: boolean;
}

export interface Advice {
  ask: AskKind;
  /** Alle Möglichkeiten, die beste zuerst. */
  options: OptionValue[];
  recommended: TutorOption;
  /** `suche`: Werte aus Probespielen; `faustregel`: ohne Rechnung. */
  basis: 'suche' | 'faustregel';
  /** Höchstens zwei Faustregeln, die die Empfehlung begründen – die wichtigste zuerst. */
  reasons: RuleHit[];
  /** Faustregeln, die hier greifen, aber für etwas anderes sprechen („hier gilt die Ausnahme“). */
  overruled: RuleHit[];
  /** Denkanstoß: eine Frage, die zur Lösung führt, ohne sie zu verraten. */
  hint: Message;
  importance: Importance;
}

export type Verdict = 'gut' | 'vertretbar' | 'fehler';

export interface Review {
  verdict: Verdict;
  move: TutorOption;
  best: TutorOption;
  /** Erwarteter Verlust gegenüber der Empfehlung in Punkten (0, wenn nicht gerechnet). */
  lossPoints: number;
  /** Dasselbe als Gewinnchance (Prozentpunkte, 0–1), wenn vergleichbar. */
  lossChance: number | null;
  rule: RuleHit | null;
  misleading: RuleHit | null;
  mention: boolean;
}
