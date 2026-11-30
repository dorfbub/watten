/**
 * Mischen, Abheben, Geben (REGELN 3.2, 4.2, 5.4). Online ist das ein Schritt.
 */

import { createRng, shuffle, toSeed, type SeedInput } from '../rng';
import { type Card, createDeck } from './cards';
import { type HandCarry, type HandState, type Seat, NO_CARRY, SEATS, forehand } from './hand';
import { BASE_VALUE } from './questions';
import type { RuleSet } from './rules';

/** Gegeben wird im Uhrzeigersinn ab Vorhand, erst drei, dann zwei Karten. */
const DEAL_ROUNDS = [3, 2] as const;

/**
 * Mischt per Seed und gibt. Die Abhebekarte ist die unterste Karte des gemischten Stapels; sie
 * bleibt als letzte Karte im Reststapel und kommt nicht ins Spiel.
 *
 * Noch nicht umgesetzt: das Behalten eines Kritischen beim bayerischen Abheben
 * (`abhebenKritische`, Phase `abheben`, Paket W4). Bis dahin wird immer vollständig gegeben.
 */
export function dealHand(
  rules: RuleSet,
  dealer: Seat,
  seed: SeedInput,
  carry: Readonly<HandCarry> = NO_CARRY,
): HandState {
  const deck = shuffle(createDeck(rules.variant), createRng(seed));
  const first = forehand({ dealer });
  const hands: Card[][] = Array.from({ length: SEATS }, () => []);
  let dealt = 0;
  for (const count of DEAL_ROUNDS) {
    for (let i = 0; i < SEATS; i++) {
      hands[(first + i) % SEATS]!.push(...deck.slice(dealt, dealt + count));
      dealt += count;
    }
  }
  return {
    rules,
    dealer,
    seed: toSeed(seed),
    phase: 'ansage',
    turn: first,
    hands,
    stock: deck.slice(dealt),
    cutCard: deck.at(-1)!,
    kept: [],
    ansage: {
      step: 'schlag',
      schlag: null,
      trumpf: null,
      swapped: false,
      schoenereBy: [],
      schlagtauschAsked: false,
    },
    question: null,
    bidding: { value: BASE_VALUE, lastTeam: null, history: [] },
    tricks: [],
    currentTrick: { leader: first, cards: [] },
    carry: { score: [carry.score[0], carry.score[1]] },
    result: null,
  };
}
