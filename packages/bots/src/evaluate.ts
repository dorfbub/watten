import {
  type Card,
  type HandView,
  NICHTS,
  type RankContext,
  type Rng,
  type RuleSet,
  SEATS,
  SUITS,
  type Schlag,
  type Seat,
  type Trumpf,
  createDeck,
  createRng,
  pick,
  shuffle,
  teamOf,
  trickWinner,
  variantOf,
} from '@schafkopf/core';
import { trumpfFor } from './normalBot';
import { type Sim, cloneSim, playout } from './playout';

/**
 * Bewertung von Möglichkeiten über dieselben Kartenverteilungen (gepaart) – für den Trainer
 * (W16) und als Grundlage von „Stark“. Ergebnis je Möglichkeit und Verteilung: gewinnt das eigene
 * Team die Runde? Daraus rechnet der Trainer Erwartungswerte und ob ein Unterschied mehr ist als
 * Zufall der Stichprobe.
 */
export interface EvalOptions {
  seed?: number;
  /** Verteilungen (Standard `EVAL_SAMPLES`). */
  samples?: number;
  /** Uhr und Zeitbudget; dann bricht die Suche zusätzlich nach der Zeit ab. */
  now?: () => number;
  budgetMs?: number;
}

export const EVAL_SAMPLES = 120;
/** Mindestens so viele Verteilungen auch bei knapper Zeit. */
const MIN_SAMPLES = 12;

export interface Outcomes<T> {
  options: T[];
  /** `wins[i][k]`: gewinnt mit Möglichkeit `i` auf Verteilung `k` das eigene Team? */
  wins: boolean[][];
}

interface Knowledge {
  view: HandView;
  rules: RuleSet;
  me: Seat;
  /** Karten, die nicht mehr verteilt werden dürfen (gefallen, gesehen). */
  seen: ReadonlySet<Card>;
}

function deadlineOf(o: EvalOptions): () => boolean {
  if (!o.now || !o.budgetMs) return () => false;
  const end = o.now() + o.budgetMs;
  return () => o.now!() > end;
}

/** Verteilt die ungesehenen Karten auf die anderen (passend zu ihren Kartenzahlen). */
function dealOthers(k: Knowledge, rng: Rng): Card[][] {
  const v = k.view;
  const known = new Set<Card>([...v.hand, ...k.seen, ...v.currentTrick.cards]);
  if (v.cutCard) known.add(v.cutCard);
  if (v.stockTop) known.add(v.stockTop);
  const need = v.handSizes.reduce((sum, n, s) => (s === k.me ? sum : sum + n), 0);
  let free = createDeck(k.rules.variant).filter((c) => !known.has(c));
  if (free.length < need) {
    const sure = new Set([...v.hand, ...v.currentTrick.cards]);
    free = createDeck(k.rules.variant).filter((c) => !sure.has(c));
  }
  const pool = shuffle(free, rng);
  const hands: Card[][] = [];
  let i = 0;
  for (let s = 0; s < SEATS; s++) {
    hands.push(s === k.me ? [...v.hand] : pool.slice(i, (i += v.handSizes[s]!)));
  }
  return hands;
}

const knowingOf = (k: Knowledge): boolean[] => {
  const forehand = (k.view.dealer + 1) % SEATS;
  return Array.from(
    { length: SEATS },
    (_, s) => !k.rules.blind || s === forehand || s === k.view.dealer,
  );
};

/** Schlag und Trumpf: bekannt, oder passend zu den gesehenen Stichen gezogen (für Blinde). */
function contextFor(
  k: Knowledge,
  tricks: readonly { leader: Seat; winner: Seat; cards: Card[] }[],
  rng: Rng,
): RankContext {
  const v = k.view;
  if (v.schlag !== null && v.trumpf !== null)
    return { schlag: v.schlag, trumpf: v.trumpf, rules: k.rules };
  const schlaege: Schlag[] = [...variantOf(k.rules).schlaege(k.rules)];
  const trumpfe: Trumpf[] = [...SUITS];
  if (k.rules.allowNichts) {
    schlaege.push(NICHTS);
    trumpfe.push(NICHTS);
  }
  let ctx: RankContext = {
    schlag: pick(schlaege, rng),
    trumpf: pick(trumpfe, rng),
    rules: k.rules,
  };
  for (let tries = 0; tries < 40; tries++) {
    if (tricks.every((t) => (t.leader + trickWinner(t.cards, ctx)) % SEATS === t.winner)) break;
    ctx = { schlag: pick(schlaege, rng), trumpf: pick(trumpfe, rng), rules: k.rules };
  }
  return ctx;
}

/**
 * Bewertet Möglichkeiten in der laufenden Runde (Karten, oder eine einzige „weiter so“ für die
 * reine Gewinnchance). `apply` setzt die Möglichkeit auf einer Kopie um (etwa: Karte legen).
 * `tricks`: alle gesehenen fertigen Stiche (für Blinde, um Schlag und Trumpf einzugrenzen).
 */
export function evaluatePlaying<T>(
  view: HandView,
  rules: RuleSet,
  me: Seat,
  seen: ReadonlySet<Card>,
  tricks: readonly { leader: Seat; winner: Seat; cards: Card[] }[],
  options: T[],
  apply: (sim: Sim, option: T) => void,
  o: EvalOptions = {},
): Outcomes<T> {
  const k: Knowledge = { view, rules, me, seen };
  const rng = createRng([0x2545f491, o.seed ?? 1, 0x6c8e9cf5, 0x7ac4c4b1]);
  const timeUp = deadlineOf(o);
  const wins = options.map(() => [] as boolean[]);
  const n = o.samples ?? EVAL_SAMPLES;
  const team = teamOf(me);
  for (let s = 0; s < n && !(s >= MIN_SAMPLES && timeUp()); s++) {
    const base: Sim = {
      hands: dealOthers(k, rng),
      trick: [...view.currentTrick.cards],
      leader: view.currentTrick.leader,
      won: [view.tricksWon[0], view.tricksWon[1]],
      ctx: contextFor(k, tricks, rng),
      knowing: knowingOf(k),
    };
    options.forEach((opt, i) => {
      const sim = cloneSim(base);
      apply(sim, opt);
      wins[i]!.push(playout(sim) === team);
    });
  }
  return { options, wins };
}

/**
 * Bewertet die Ansage: als Schlag-Ansager jeden Schlag (den Trumpf sagt dann der andere Ansager
 * nach `ansage-trumpf-rechter` an), als Trumpf-Ansager jeden Trumpf zum bekannten Schlag.
 */
export function evaluateAnsage(
  view: HandView,
  rules: RuleSet,
  me: Seat,
  kind: 'schlag' | 'trumpf',
  options: (Schlag | Trumpf)[],
  o: EvalOptions = {},
): Outcomes<Schlag | Trumpf> {
  const k: Knowledge = { view, rules, me, seen: new Set() };
  const rng = createRng([0x68e31da4, o.seed ?? 1, 0xb5297a4d, 0x1b56c4e9]);
  const timeUp = deadlineOf(o);
  const wins = options.map(() => [] as boolean[]);
  const n = o.samples ?? EVAL_SAMPLES;
  const team = teamOf(me);
  const forehand = (view.dealer + 1) % SEATS;
  const trumpfSeat = view.ansage.swapped ? forehand : view.dealer;
  for (let s = 0; s < n && !(s >= MIN_SAMPLES && timeUp()); s++) {
    const hands = dealOthers(k, rng);
    options.forEach((opt, i) => {
      const ctx: RankContext =
        kind === 'trumpf'
          ? { schlag: view.schlag!, trumpf: opt as Trumpf, rules }
          : {
              schlag: opt as Schlag,
              trumpf: trumpfFor(hands[trumpfSeat]!, opt as Schlag, rules),
              rules,
            };
      const sim: Sim = {
        hands: hands.map((h) => [...h]),
        trick: [],
        leader: forehand,
        won: [0, 0],
        ctx,
        knowing: knowingOf(k),
      };
      wins[i]!.push(playout(sim) === team);
    });
  }
  return { options, wins };
}
