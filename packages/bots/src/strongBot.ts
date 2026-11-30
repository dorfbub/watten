import {
  type Bot,
  type Card,
  DEFAULT_RULES,
  type HandView,
  NICHTS,
  type PlayerAction,
  type RankContext,
  type Rng,
  type RuleSet,
  SEATS,
  SUITS,
  type Schlag,
  type Seat,
  type SeedInput,
  type Trumpf,
  createDeck,
  createRng,
  pick,
  shuffle,
  teamOf,
  trickWinner,
  variantOf,
} from '@schafkopf/core';
import { MAX_BID, createCardMemory, createNormalBot, seatOf } from './normalBot';
import { type Sim, cloneSim, playCard, playout } from './playout';

/**
 * Bot „Stark“ (W11): sagt an wie „Normal“, entscheidet Karten und Bieten aber mit einer
 * Monte-Carlo-Suche über mögliche Kartenverteilungen, wie „Stark“ im Schafkopf:
 *
 *  1. Die Karten, die er nicht gesehen hat, verteilt er zufällig auf die anderen (passend zu ihren
 *     Kartenzahlen). Kennt er Schlag und Trumpf nicht (blind), zieht er auch die – passend zu den
 *     Stichen, die er gesehen hat (offener erster Stich, letzter Stich).
 *  2. Jede erlaubte Karte spielt er auf jeder Verteilung bis zum Ende durch (`playout.ts`); alle
 *     ziehen dabei nach einfachen Faustregeln.
 *  3. Gezählt wird nur, ob sein Team die Runde gewinnt: Eine Runde zählt ihren Wert, egal wie
 *     hoch man gewinnt.
 *
 * Dieselbe Gewinnchance entscheidet das Bieten (`bieten-halten-schwelle` mit gerechneter statt
 * geschätzter Chance, selbst bieten ab 60 %, selten ein Bluff).
 *
 * Aufwand: höchstens `samples` Verteilungen je Entscheidung, deterministisch über den Seed; mit
 * Uhr (`now`, `budgetMs`) bricht die Suche zusätzlich nach der Zeit ab.
 */
export interface StrongBotOptions {
  rules?: RuleSet;
  /** Verteilungen je Kartenwahl. */
  samples?: number;
  /** Verteilungen für die Gewinnchance beim Bieten. */
  bidSamples?: number;
  /** Uhr in Millisekunden; nur zusammen mit `budgetMs` wirksam. */
  now?: () => number;
  budgetMs?: number;
  /** Wie oft er mit 40–50 % Chance trotzdem bietet (Bluff in Maßen). */
  bluff?: number;
}

export const STRONG_DEFAULTS = { samples: 80, bidSamples: 160, bluff: 0.03 } as const;

/** Ab dieser Gewinnchance bietet „Stark“ selbst: Mit mehr als 50 % lohnt jeder Punkt mehr. */
export const STRONG_BID_CHANCE = 0.6;

export function createStrongBot(seed: SeedInput, options: StrongBotOptions = {}): Bot {
  const normal = createNormalBot(seed);
  const rng = createRng([
    0x5bd1e995,
    0x9e3779b9,
    0x85ebca6b,
    typeof seed === 'number' ? seed >>> 0 : 7,
  ]);
  const memory = createCardMemory();
  const opts = { ...STRONG_DEFAULTS, ...options };

  return {
    decide(view: HandView, rules: RuleSet = options.rules ?? DEFAULT_RULES): PlayerAction {
      // „Normal“ entscheidet immer mit: Ansage, Schönere und Gleichstände kommen von ihm.
      const suggestion = normal.decide(view, rules);
      const seen = memory.update(view);
      if (view.phase !== 'playing') return suggestion;
      const me = seatOf(view);
      if (me === null) return suggestion;
      const search = new Search(view, rules, me, seen, rng, opts);
      const action = decidePlaying(view, rules, suggestion, search, rng, opts.bluff);
      const legal = view.legalActions.find((a) => JSON.stringify(a) === JSON.stringify(action));
      return legal ?? suggestion;
    },
  };
}

function decidePlaying(
  view: HandView,
  rules: RuleSet,
  suggestion: PlayerAction,
  search: Search,
  rng: Rng,
  bluff: number,
): PlayerAction {
  const q = view.question;
  const actions = view.legalActions;
  if (q?.kind === 'gebot') {
    const p = search.chance();
    const accept = p > 1 / (2 * q.value);
    const canRaise = actions.some((a) => a.type === 'respond' && a.raise);
    const raise = accept && canRaise && q.value < MAX_BID && p > STRONG_BID_CHANCE;
    return raise ? { type: 'respond', accept, raise: true } : { type: 'respond', accept };
  }
  if (q?.kind === 'vier') {
    const p = search.chance();
    return {
      type: 'respond',
      accept: p > (q.value - rules.gestrichenDeclinePoints) / (2 * q.value),
    };
  }
  if (q) return suggestion;
  const plays = actions.flatMap((a) => (a.type === 'play' ? [a.card] : []));
  if (plays.length === 0) return suggestion;
  if (actions.some((a) => a.type === 'bieten') && view.bidding.value < MAX_BID) {
    const p = search.chance();
    if (p > STRONG_BID_CHANCE) return { type: 'bieten' };
    if (p > 0.4 && p <= 0.5 && view.bidding.value === 2 && rng() < bluff) return { type: 'bieten' };
  }
  if (plays.length === 1) return { type: 'play', card: plays[0]! };
  const fallback = suggestion.type === 'play' ? suggestion.card : plays[0]!;
  return { type: 'play', card: search.bestCard(plays, fallback) };
}

/** Eine Suche über Verteilungen aus der Sicht von `me`. */
class Search {
  private readonly deadline: number | null;

  constructor(
    private readonly view: HandView,
    private readonly rules: RuleSet,
    private readonly me: Seat,
    private readonly seen: Set<Card>,
    private readonly rng: Rng,
    private readonly opts: Required<Omit<StrongBotOptions, 'rules' | 'now' | 'budgetMs'>> &
      StrongBotOptions,
  ) {
    this.deadline = opts.now && opts.budgetMs ? opts.now() + opts.budgetMs : null;
  }

  private timeUp(): boolean {
    return this.deadline !== null && this.opts.now!() > this.deadline;
  }

  /** Gewinnchance des eigenen Teams aus der jetzigen Lage. */
  chance(): number {
    let wins = 0;
    let n = 0;
    for (let i = 0; i < this.opts.bidSamples && !(i >= 8 && this.timeUp()); i++) {
      const sim = this.sample();
      if (playout(sim) === teamOf(this.me)) wins++;
      n++;
    }
    return n === 0 ? 0.5 : wins / n;
  }

  /** Die Karte mit den meisten gewonnenen Runden; bei Gleichstand der Vorschlag von „Normal“. */
  bestCard(plays: Card[], fallback: Card): Card {
    const wins = new Map<Card, number>(plays.map((c) => [c, 0]));
    for (let i = 0; i < this.opts.samples && !(i >= 6 && this.timeUp()); i++) {
      const base = this.sample();
      for (const c of plays) {
        const sim = cloneSim(base);
        playCard(sim, c);
        if (playout(sim) === teamOf(this.me)) wins.set(c, wins.get(c)! + 1);
      }
    }
    let best = fallback;
    for (const c of plays) if (wins.get(c)! > wins.get(best)!) best = c;
    return best;
  }

  /** Eine mögliche Verteilung samt Schlag und Trumpf. */
  private sample(): Sim {
    const v = this.view;
    const known = new Set<Card>([...v.hand, ...this.seen]);
    if (v.cutCard) known.add(v.cutCard);
    if (v.stockTop) known.add(v.stockTop);
    const need = v.handSizes.reduce((sum, n, s) => (s === this.me ? sum : sum + n), 0);
    let free = createDeck(this.rules.variant).filter((c) => !known.has(c));
    // Absicherung: Reicht das nicht (Gedächtnis lückenhaft), nur die eigene Hand und den Stich
    // ausnehmen.
    if (free.length < need) {
      const sure = new Set([...v.hand, ...v.currentTrick.cards]);
      free = createDeck(this.rules.variant).filter((c) => !sure.has(c));
    }
    const pool = shuffle(free, this.rng);
    const hands: Card[][] = Array.from({ length: SEATS }, () => []);
    let k = 0;
    for (let s = 0; s < SEATS; s++) {
      if (s === this.me) hands[s] = [...v.hand];
      else hands[s] = pool.slice(k, (k += v.handSizes[s]!));
    }
    const forehand = (v.dealer + 1) % SEATS;
    const knowing = Array.from(
      { length: SEATS },
      (_, s) => !this.rules.blind || s === forehand || s === v.dealer,
    );
    return {
      hands,
      trick: [...v.currentTrick.cards],
      leader: v.currentTrick.leader,
      won: [v.tricksWon[0], v.tricksWon[1]],
      ctx: this.context(),
      knowing,
    };
  }

  private ctxCache: RankContext | null = null;

  /** Schlag und Trumpf: bekannt, oder passend zu den gesehenen Stichen gezogen. */
  private context(): RankContext {
    const v = this.view;
    if (v.schlag !== null && v.trumpf !== null) {
      return (this.ctxCache ??= { schlag: v.schlag, trumpf: v.trumpf, rules: this.rules });
    }
    const schlaege: Schlag[] = [...variantOf(this.rules).schlaege(this.rules)];
    const trumpfe: Trumpf[] = [...SUITS];
    if (this.rules.allowNichts) {
      schlaege.push(NICHTS);
      trumpfe.push(NICHTS);
    }
    const tricks = [v.openFirstTrick, v.lastTrick].filter((t) => t !== null);
    let ctx: RankContext = {
      schlag: pick(schlaege, this.rng),
      trumpf: pick(trumpfe, this.rng),
      rules: this.rules,
    };
    for (let tries = 0; tries < 40; tries++) {
      const fits = tricks.every((t) => (t.leader + trickWinner(t.cards, ctx)) % SEATS === t.winner);
      if (fits) break;
      ctx = {
        schlag: pick(schlaege, this.rng),
        trumpf: pick(trumpfe, this.rng),
        rules: this.rules,
      };
    }
    return ctx;
  }
}
