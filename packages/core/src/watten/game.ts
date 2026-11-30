/**
 * Spielschnittstelle für den Host (packages/net, Entwurf 9.1): dieselben fünf Funktionen wie im
 * Schafkopf-Kern (`core/game.ts`), damit `host.ts` beim Umschalten (W7) unverändert bleibt.
 */

import { NICHTS, RANKS, SUITS, type Schlag, type Trumpf, isCard } from './cards';
import type { HandState, PlayerAction, Seat } from './hand';
import { parseRuleOptions, withRuleOptions } from './rules';
import type { TableState } from './table';
import { VARIANTS } from './variants';
import type { HandView } from './view';

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null;

/**
 * Prüft die Form einer Aktion (etwa aus dem Netz) und liefert sie als frisches Objekt mit nur den
 * bekannten Feldern; `null`, wenn die Form nicht passt. Ob sie erlaubt ist, entscheidet
 * `applyAction`; einen `seat` übernimmt sie nicht.
 */
export function parseAction(raw: unknown): PlayerAction | null {
  if (!isObject(raw)) return null;
  switch (raw.type) {
    case 'schlag':
      return raw.rank === NICHTS || (RANKS as readonly unknown[]).includes(raw.rank)
        ? { type: 'schlag', rank: raw.rank as Schlag }
        : null;
    case 'trumpf':
      return raw.suit === NICHTS || (SUITS as readonly unknown[]).includes(raw.suit)
        ? { type: 'trumpf', suit: raw.suit as Trumpf }
        : null;
    case 'schoenere':
    case 'schlagtausch':
    case 'bieten':
    case 'maschine':
      return { type: raw.type };
    case 'respond':
      if (typeof raw.accept !== 'boolean') return null;
      if (raw.raise !== undefined && typeof raw.raise !== 'boolean') return null;
      return raw.raise === true
        ? { type: 'respond', accept: raw.accept, raise: true }
        : { type: 'respond', accept: raw.accept };
    case 'play':
      return isCard(raw.card) ? { type: 'play', card: raw.card } : null;
    default:
      return null;
  }
}

/** Sitze, die jetzt handeln müssen, damit es weitergeht: die Gefragten oder wer am Zug ist. */
export function pendingSeats(state: HandState): Seat[] {
  if (state.phase === 'finished') return [];
  return state.question ? [...state.question.to] : [state.turn];
}

/** Notfallzug für einen Bot, der etwas Unerlaubtes liefert: die vorsichtigste erlaubte Aktion. */
export function fallbackAction(view: HandView): PlayerAction {
  return view.legalActions[0]!;
}

/**
 * Watten kennt (noch) kein Wartefenster für Bots (F10). Die Parameter bleiben, damit `host.ts`
 * dieselbe Signatur aufruft wie im Schafkopf-Repo.
 */
export function holdsBotWindow(state: HandState, seat: Seat): boolean {
  void state;
  void seat;
  return false;
}

/** Ergebnis einer Regeländerung in der Lobby. */
export interface RuleChange {
  table: TableState;
  /** Spieler, deren Platz wegfällt, mit ihrem neuen Platz – beim Watten immer leer (vier Plätze). */
  moves: { from: Seat; to: Seat }[];
}

/**
 * Neue Tischregeln in der Lobby; `options` kommt ungeprüft. `null`, wenn die Werte nicht passen
 * oder die Variante noch nicht umgesetzt ist (bayerisch bis W4).
 */
export function changeRules(table: TableState, options: unknown): RuleChange | null {
  const parsed = parseRuleOptions(options);
  if (!parsed || !VARIANTS[parsed.variant]) return null;
  return { table: { ...table, rules: withRuleOptions(table.rules, parsed) }, moves: [] };
}
