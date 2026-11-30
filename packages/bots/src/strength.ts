import type { Bot, BotStrength, RuleSet } from '@schafkopf/core';
import { createRandomBot } from './randomBot';

/** Was der Gastgeber zusätzlich mitgeben kann; „Stark“ (W11) wird hier Uhr und Budget brauchen. */
export interface BotFactoryOptions {
  /** Uhr in Millisekunden. */
  now?: () => number;
  /** Rechenbudget je Entscheidung in Millisekunden. */
  budgetMs?: number;
}

/**
 * Bot der gewählten Stärke. Bis „Normal“ (W10) und „Stark“ (W11) da sind, spielen alle drei
 * Stufen den Zufallsbot; die Schnittstelle bleibt, damit Host und Oberfläche nichts ändern müssen.
 */
export function createBotOfStrength(
  strength: BotStrength,
  seed: number,
  rules?: RuleSet,
  options: BotFactoryOptions = {},
): Bot {
  void strength;
  void rules;
  void options;
  return createRandomBot(seed);
}
