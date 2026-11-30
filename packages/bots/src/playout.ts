/**
 * Schnelles Durchspielen einer Runde für die Suche von „Stark“ (W11). Eigene kleine Datenstruktur
 * statt `HandState`: Für die Suche zählen nur Hände, laufender Stich, Stichstand, Schlag und
 * Trumpf. Alle Sitze spielen dabei nach einfachen Faustregeln (wie „Normal“, aber ohne
 * Gedächtnis); Wissende halten die Zugebepflicht ein, Blinde legen, was sie wollen.
 */

import {
  type Card,
  type RankContext,
  SEATS,
  type Seat,
  naturalIndex,
  teamOf,
  trickWinner,
  variantOf,
} from '@schafkopf/core';

export interface Sim {
  hands: Card[][];
  /** Karten im laufenden Stich, ab `leader`. */
  trick: Card[];
  leader: Seat;
  won: [number, number];
  ctx: RankContext;
  /** Kennt der Sitz Schlag und Trumpf? */
  knowing: boolean[];
}

export const cloneSim = (s: Sim): Sim => ({
  hands: s.hands.map((h) => [...h]),
  trick: [...s.trick],
  leader: s.leader,
  won: [s.won[0], s.won[1]],
  ctx: s.ctx,
  knowing: s.knowing,
});

export const turnOf = (s: Sim): Seat => (s.leader + s.trick.length) % SEATS;

export function legalOf(s: Sim, seat: Seat): Card[] {
  const hand = s.hands[seat]!;
  if (!s.knowing[seat] || s.trick.length === 0) return hand;
  return variantOf(s.ctx.rules).legalCards(hand, { ...s.ctx, trick: s.trick });
}

/** Legt `card` für den Sitz am Zug; schließt den Stich ab, wenn er voll ist. */
export function playCard(s: Sim, card: Card): void {
  const seat = turnOf(s);
  const hand = s.hands[seat]!;
  hand.splice(hand.indexOf(card), 1);
  s.trick.push(card);
  if (s.trick.length === SEATS) {
    const winner = (s.leader + trickWinner(s.trick, s.ctx)) % SEATS;
    s.won[teamOf(winner)]++;
    s.leader = winner;
    s.trick = [];
  }
}

export const finished = (s: Sim): boolean => s.won[0] >= 3 || s.won[1] >= 3;

function strength(c: Card, ctx: RankContext): number {
  const tier = variantOf(ctx.rules).tier(c, c, ctx);
  return (8 - tier) * 100 + (tier >= 5 ? 20 - naturalIndex(c) : 0);
}

/** Zug nach einfachen Faustregeln für den Sitz am Zug. */
export function policy(s: Sim): Card {
  const seat = turnOf(s);
  const legal = legalOf(s, seat);
  if (legal.length === 1) return legal[0]!;
  const partner = (seat + 2) % SEATS;
  if (!s.knowing[seat]) {
    // Blind: nach dem Partner klein, sonst hoch (natürliche Reihenfolge).
    const partnerPlayed = s.trick.some((_, i) => (s.leader + i) % SEATS === partner);
    return legal.reduce((a, b) =>
      partnerPlayed
        ? naturalIndex(b) > naturalIndex(a)
          ? b
          : a
        : naturalIndex(b) < naturalIndex(a)
          ? b
          : a,
    );
  }
  const ctx = s.ctx;
  const weakest = (cs: Card[]) =>
    cs.reduce((a, b) => (strength(b, ctx) < strength(a, ctx) ? b : a));
  const strongest = (cs: Card[]) =>
    cs.reduce((a, b) => (strength(b, ctx) > strength(a, ctx) ? b : a));
  const team = teamOf(seat);
  if (s.trick.length === 0) {
    // Mit zwei Stichen (oder wenn der Gegner zwei hat) das Stärkste, sonst das Schwächste.
    return s.won[team] === 2 || s.won[1 - team] === 2 ? strongest(legal) : weakest(legal);
  }
  const winner = (s.leader + trickWinner(s.trick, ctx)) % SEATS;
  if (teamOf(winner) === team) return weakest(legal);
  const beaters = legal.filter((c) => trickWinner([...s.trick, c], ctx) === s.trick.length);
  if (beaters.length === 0) return weakest(legal);
  return s.trick.length === SEATS - 1 ? weakest(beaters) : strongest(beaters);
}

/** Spielt bis zum Ende; liefert das Siegerteam. */
export function playout(s: Sim): 0 | 1 {
  while (!finished(s)) playCard(s, policy(s));
  return s.won[0] >= 3 ? 0 : 1;
}
