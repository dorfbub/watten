import type { Bot, BotStrength, RuleSet } from '@schafkopf/core';
import { createNormalBot } from './normalBot';
import { createRandomBot } from './randomBot';

/** Was der Gastgeber zusätzlich mitgeben kann; „Stark“ (W11) wird hier Uhr und Budget brauchen. */
export interface BotFactoryOptions {
  /** Uhr in Millisekunden. */
  now?: () => number;
  /** Rechenbudget je Entscheidung in Millisekunden. */
  budgetMs?: number;
}

/**
 * Bot der gewählten Stärke: „Anfänger“ spielt zufällig, „Normal“ nach Faustregeln (W10), „Stark“
 * vorerst wie „Normal“ (Suche folgt mit W11).
 */
export function createBotOfStrength(
  strength: BotStrength,
  seed: number,
  rules?: RuleSet,
  options: BotFactoryOptions = {},
): Bot {
  void rules;
  void options;
  // Bis „Stark“ (W11) kommt, spielt es wie „Normal“; „Anfänger“ ist der Zufallsbot.
  return strength === 'anfaenger' ? createRandomBot(seed) : createNormalBot(seed);
}
