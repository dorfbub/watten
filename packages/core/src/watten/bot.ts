import type { PlayerAction } from './hand';
import type { RuleSet } from './rules';
import type { HandView } from './view';

/**
 * Schnittstelle für Computer-Gegner. Ein Bot sieht dasselbe wie ein Mensch (eine `HandView`) und
 * antwortet mit einer Aktion. Er wird gefragt, wenn sein Sitz handeln muss: am Zug oder in einer
 * Rückfrage gefragt. `rules` sind die öffentlichen Tischregeln.
 */
export interface Bot {
  decide(view: HandView, rules?: RuleSet): PlayerAction;
}
