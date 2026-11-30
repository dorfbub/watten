import type { Bot, BotStrength, RuleSet } from '@schafkopf/core';
import { createNormalBot } from './normalBot';
import { createRandomBot } from './randomBot';
import { createStrongBot } from './strongBot';

/** Was der Gastgeber zusätzlich mitgeben kann: Uhr und Zeitbudget für die Suche von „Stark“. */
export interface BotFactoryOptions {
  /** Uhr in Millisekunden. */
  now?: () => number;
  /** Rechenbudget je Entscheidung in Millisekunden. */
  budgetMs?: number;
}

/**
 * Bot der gewählten Stärke: „Anfänger“ spielt zufällig, „Normal“ nach Faustregeln (W10), „Stark“
 * mit Suche über mögliche Kartenverteilungen (W11).
 */
export function createBotOfStrength(
  strength: BotStrength,
  seed: number,
  rules?: RuleSet,
  options: BotFactoryOptions = {},
): Bot {
  switch (strength) {
    case 'anfaenger':
      return createRandomBot(seed);
    case 'normal':
      return createNormalBot(seed);
    case 'stark':
      return createStrongBot(seed, { ...options, ...(rules ? { rules } : {}) });
  }
}
