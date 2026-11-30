import {
  type Bot,
  type HandView,
  type PlayerAction,
  type Rng,
  type SeedInput,
  createRng,
  pick,
} from '@schafkopf/core';

/** So oft greift der Zufallsbot zu einer seltenen Aktion (bieten, erhöhen, Schönere, Schlagtausch). */
export const RARE_ACTION_CHANCE = 0.08;

/** Seltene Aktionen: Sie verlängern die Runde oder treiben den Wert und sollen nicht dauernd kommen. */
function isRare(action: PlayerAction): boolean {
  switch (action.type) {
    case 'bieten':
    case 'schoenere':
    case 'schlagtausch':
      return true;
    case 'respond':
      return action.raise === true;
    default:
      return false;
  }
}

/**
 * Einfachster Watten-Bot (W7): wählt zufällig unter den erlaubten Aktionen seiner Sicht. Bieten,
 * Erhöhen, Schönere und Schlagtausch kommen nur selten, ein Gebot hält er meistens. Er sieht
 * dasselbe wie ein Mensch und kann deshalb nie etwas Unerlaubtes tun. Platzhalter für alle drei
 * Spielstärken, bis „Normal“ (W10) und „Stark“ (W11) da sind.
 */
export function createRandomBot(seed: SeedInput): Bot {
  const rng: Rng = createRng(seed);
  return {
    decide(view: HandView): PlayerAction {
      const actions = view.legalActions;
      if (actions.length === 0) throw new Error('Bot gefragt, obwohl er nichts tun kann');
      const rare = actions.filter(isRare);
      const common = actions.filter((a) => !isRare(a));
      if (common.length === 0 || (rare.length > 0 && rng() < RARE_ACTION_CHANCE)) {
        return pick(rare, rng);
      }
      // Ein Gebot meistens halten (drei zu eins), sonst gleich verteilt.
      const accept = common.find((a) => a.type === 'respond' && a.accept);
      if (accept && view.question?.kind === 'gebot' && rng() < 0.75) return accept;
      return pick(common, rng);
    },
  };
}
