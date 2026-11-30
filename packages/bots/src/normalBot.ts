import {
  type Bot,
  type Card,
  DEFAULT_RULES,
  type HandView,
  type PlayerAction,
  RANKS,
  type Rank,
  type RankContext,
  type RuleSet,
  SEATS,
  type Schlag,
  SUITS,
  type Seat,
  type SeedInput,
  type Suit,
  WELI,
  createDeck,
  guateOf,
  isTrump,
  naturalIndex,
  rankOf,
  rechterOf,
  suitOf,
  teamOf,
  trickWinner,
  variantOf,
} from '@schafkopf/core';

/**
 * Bot „Normal“ (W10): spielt nach den Faustregeln aus `docs/STRATEGIEN-WATTEN.md`. Die Kennungen
 * dort stehen hier als Kommentar an der Stelle, die sie umsetzt. Er sieht nur seine `HandView`
 * und merkt sich, welche Karten er hat fallen sehen.
 */
/**
 * Gedächtnis für gefallene Karten einer Runde. Eine neue Runde erkennt es am Geber (er wandert
 * jede Runde weiter) – nicht daran, ob der Bot zu Rundenbeginn gefragt wurde, das wird er oft nicht.
 */
export function createCardMemory() {
  let seen = new Set<Card>();
  let dealer: Seat | null = null;
  return {
    update(view: HandView): Set<Card> {
      if (view.dealer !== dealer) {
        seen = new Set();
        dealer = view.dealer;
      }
      for (const c of view.currentTrick.cards) seen.add(c);
      for (const c of view.lastTrick?.cards ?? []) seen.add(c);
      for (const c of view.openFirstTrick?.cards ?? []) seen.add(c);
      return seen;
    },
  };
}

export function createNormalBot(seed: SeedInput): Bot {
  // Der Seed hält die Schnittstelle gleich mit den anderen Bots; „Normal“ entscheidet bisher
  // ohne Zufall.
  void seed;
  const memory = createCardMemory();

  return {
    decide(view: HandView, rules: RuleSet = DEFAULT_RULES): PlayerAction {
      const seen = memory.update(view);
      const action = choose(view, rules, seen);
      // Nie etwas Unerlaubtes: Was die Heuristik vorschlägt, muss in `legalActions` stehen.
      const legal = view.legalActions.find((a) => JSON.stringify(a) === JSON.stringify(action));
      return legal ?? view.legalActions[0]!;
    },
  };
}

function choose(view: HandView, rules: RuleSet, seen: Set<Card>): PlayerAction {
  const actions = view.legalActions;
  const q = view.question;
  if (q) return answer(view, rules, seen);
  if (actions.some((a) => a.type === 'schlag')) return chooseSchlag(view, actions);
  if (actions.some((a) => a.type === 'trumpf')) return chooseTrumpf(view, rules);
  if (actions.some((a) => a.type === 'play')) {
    // bieten-sicher: Wer die Runde fast sicher hat, treibt den Wert – nicht über MAX_BID hinaus.
    if (
      actions.some((a) => a.type === 'bieten') &&
      view.bidding.value < MAX_BID &&
      winChance(view, rules, seen) >= 0.8
    ) {
      return { type: 'bieten' };
    }
    return { type: 'play', card: chooseCard(view, rules, seen) };
  }
  return actions[0]!;
}

/**
 * Höher bietet „Normal“ nicht von sich aus (`bieten-sicher`). Sonst treiben sich zwei Bots, die
 * beide ihre Runde für sicher halten, endlos hoch; im Spiel hat „sicher“ ohnehin Grenzen.
 */
export const MAX_BID = 5;

// --- Ansage ---------------------------------------------------------------------------------

const count = (hand: readonly Card[], rank: Rank) => hand.filter((c) => rankOf(c) === rank).length;
const suitLength = (hand: readonly Card[], suit: Suit) =>
  hand.filter((c) => suitOf(c) === suit).length;

/** Schwaches Blatt (`ansage-schoenere`): kein Rang doppelt, kein Ass, kein König, keine Weli. */
function weak(hand: readonly Card[]): boolean {
  if (hand.includes(WELI)) return false;
  if (RANKS.some((r) => count(hand, r) >= 2)) return false;
  return !hand.some((c) => rankOf(c) === 'A' || rankOf(c) === 'K');
}

function chooseSchlag(view: HandView, actions: PlayerAction[]): PlayerAction {
  const hand = view.hand;
  // ansage-schoenere: nur mit ganz schwachem Blatt.
  if (weak(hand) && actions.some((a) => a.type === 'schoenere')) return { type: 'schoenere' };
  // ansage-schlag-meiste: meiste Karten, Weli doppelt; bei Gleichstand lange Farben, hoher Rang.
  let best: { rank: Rank; score: number } | null = null;
  for (const a of actions) {
    if (a.type !== 'schlag' || a.rank === 'nichts') continue;
    const rank = a.rank;
    const mine = hand.filter((c) => rankOf(c) === rank);
    const n = rank === '6' ? (hand.includes(WELI) ? 2 : 0) : mine.length;
    const length = mine.reduce((sum, c) => sum + suitLength(hand, suitOf(c)), 0);
    const score = n * 100 + length * 5 + (RANKS.length - RANKS.indexOf(rank));
    if (!best || score > best.score) best = { rank, score };
  }
  return best ? { type: 'schlag', rank: best.rank } : actions[0]!;
}

function chooseTrumpf(view: HandView, rules: RuleSet): PlayerAction {
  return { type: 'trumpf', suit: trumpfFor(view.hand, view.schlag, rules) };
}

/**
 * `ansage-trumpf-rechter`: Farbe des eigenen Rechten, sonst des Guaten, sonst die längste und
 * stärkste. Auch für die Suche von „Stark“ und den Trainer (der Gegner sagt so an).
 */
export function trumpfFor(hand: readonly Card[], schlag: Schlag | null, rules: RuleSet): Suit {
  let best: { suit: Suit; score: number } | null = null;
  for (const suit of SUITS) {
    let score = suitLength(hand, suit) * 10;
    score += hand
      .filter((c) => suitOf(c) === suit)
      .reduce((sum, c) => sum + (RANKS.length - naturalIndex(c)), 0);
    if (schlag !== null && schlag !== 'nichts') {
      const ctx: RankContext = { schlag, trumpf: suit, rules };
      const rechter = rechterOf(ctx);
      const guate = guateOf(ctx);
      if (schlag !== '6' && rechter && hand.includes(rechter)) score += 1000;
      if (guate && hand.includes(guate)) score += 500;
    }
    if (!best || score > best.score) best = { suit, score };
  }
  return best!.suit;
}

// --- Antworten auf Rückfragen ---------------------------------------------------------------

function answer(view: HandView, rules: RuleSet, seen: Set<Card>): PlayerAction {
  const q = view.question!;
  const respond = (accept: boolean, raise = false): PlayerAction =>
    raise ? { type: 'respond', accept, raise: true } : { type: 'respond', accept };
  switch (q.kind) {
    case 'schoenere':
      return respond(weak(view.hand));
    case 'schlagtausch':
      // ansage-schlagtausch: annehmen, wenn man selbst einen Rang doppelt hat.
      return respond(RANKS.some((r) => count(view.hand, r) >= 2));
    case 'gebot': {
      // bieten-halten-schwelle: halten ab 1 / (2 · neuer Wert); mit fast sicherer Runde erhöhen.
      const p = winChance(view, rules, seen);
      const accept = p > 1 / (2 * q.value);
      const canRaise = view.legalActions.some((a) => a.type === 'respond' && a.raise);
      return respond(accept, accept && canRaise && p >= 0.8 && q.value < MAX_BID);
    }
    case 'vier': {
      // bieten-vier: halten ab (Wert − Ablehnung) / (2 · Wert).
      const p = winChance(view, rules, seen);
      const d = rules.gestrichenDeclinePoints;
      return respond(p > (q.value - d) / (2 * q.value));
    }
    default:
      return view.legalActions[0]!;
  }
}

// --- Gewinnchance ---------------------------------------------------------------------------

function contextOf(view: HandView, rules: RuleSet): RankContext | null {
  return view.schlag !== null && view.trumpf !== null
    ? { schlag: view.schlag, trumpf: view.trumpf, rules }
    : null;
}

/** Karten, die noch irgendwo stecken können: Blatt minus eigene Hand minus Gesehenes. */
function unseen(view: HandView, rules: RuleSet, seen: Set<Card>): Card[] {
  return createDeck(rules.variant).filter((c) => !view.hand.includes(c) && !seen.has(c));
}

/** Schlägt keine ungesehene Karte `c`, wenn `c` nach `trick` gelegt wird? */
function isSure(
  c: Card,
  trick: readonly Card[],
  others: readonly Card[],
  ctx: RankContext,
): boolean {
  if (trickWinner([...trick, c], ctx) !== trick.length) return false;
  return others.every((u) => trickWinner([...trick, c, u], ctx) === trick.length);
}

/**
 * Gewinnchance der eigenen Partei (siehe „Gewinnchance“ im Dokument): Stichstand, sichere Stecher
 * und weitere starke Karten. Eine grobe logistische Schätzung, keine Rechnung.
 */
export function winChance(view: HandView, rules: RuleSet, seen: Set<Card>): number {
  const me = seatOf(view);
  if (me === null) return 0.5;
  const mine = view.tricksWon[teamOf(me)];
  const theirs = view.tricksWon[1 - teamOf(me)]!;
  if (mine >= 3) return 1;
  if (theirs >= 3) return 0;
  const ctx = contextOf(view, rules);
  let sure = 0;
  let strong = 0;
  if (ctx) {
    const others = unseen(view, rules, seen);
    for (const c of view.hand) {
      if (isSure(c, [], others, ctx)) sure++;
      else if (variantOf(rules).tier(c, c, ctx) <= 5) strong++;
    }
  } else {
    strong = view.hand.filter((c) => rankOf(c) === 'A' || c === WELI).length * 0.5;
  }
  const z = 1.3 * (mine - theirs) + 1.6 * sure + 0.45 * strong - 0.4;
  return Math.min(0.98, Math.max(0.02, 1 / (1 + Math.exp(-z))));
}

/**
 * Den eigenen Sitz leitet der Bot aus der Rolle ab: Vorhand = Geber + 1, Abheber = Geber − 1,
 * Partner des Gebers = Geber + 2.
 */
export function seatOf(view: HandView): Seat | null {
  const offset = { geber: 0, vorhand: 1, partnerGeber: 2, abheber: 3 } as const;
  return view.role === null ? null : (view.dealer + offset[view.role]) % SEATS;
}

// --- Kartenspiel ----------------------------------------------------------------------------

/** Stärke einer Karte als Ausspiel (größer = stärker); ohne Wissen nach natürlicher Reihenfolge. */
function strength(c: Card, ctx: RankContext | null): number {
  if (!ctx) return 100 - naturalIndex(c);
  const tier = variantOf(ctx.rules).tier(c, c, ctx);
  return (8 - tier) * 100 + (tier >= 5 ? 20 - naturalIndex(c) : 0);
}

const weakest = (cards: Card[], ctx: RankContext | null) =>
  cards.reduce((a, b) => (strength(b, ctx) < strength(a, ctx) ? b : a));
const strongest = (cards: Card[], ctx: RankContext | null) =>
  cards.reduce((a, b) => (strength(b, ctx) > strength(a, ctx) ? b : a));

function chooseCard(view: HandView, rules: RuleSet, seen: Set<Card>): Card {
  const legal = view.legalActions.flatMap((a) => (a.type === 'play' ? [a.card] : []));
  if (legal.length === 1) return legal[0]!;
  const me = seatOf(view)!;
  const ctx = view.knows ? contextOf(view, rules) : null;
  if (!ctx) return blindCard(view, legal, me);
  const trick = view.currentTrick.cards;
  const others = unseen(view, rules, seen);
  const myTeam = teamOf(me);
  const mine = view.tricksWon[myTeam];
  const theirs = view.tricksWon[1 - myTeam]!;
  const done = view.tricksWon[0] + view.tricksWon[1];

  if (trick.length === 0) {
    const sure = legal.filter((c) => isSure(c, [], others, ctx));
    // karte-heimholen: mit zwei Stichen den sicheren Stecher.
    if (mine === 2 && sure.length > 0) return weakest(sure, ctx);
    // karte-trumpf-ziehen: mit Guatem oder Rechtem einen anderen Trumpf ausspielen.
    const guate = guateOf(ctx);
    const rechter = rechterOf(ctx);
    const holdsTop = legal.some((c) => c === guate || c === rechter);
    const plainTrumps = legal.filter((c) => isTrump(c, ctx) && c !== guate && c !== rechter);
    if (holdsTop && plainTrumps.length > 0) return weakest(plainTrumps, ctx);
    // karte-partnerstich: im zweiten Stich dem blinden Partner den Vortritt lassen.
    if (done === 1 && theirs < 2) return weakest(legal, ctx);
    // Der Gegner hat zwei Stiche: jetzt muss gestochen werden.
    if (theirs === 2 && sure.length > 0) return weakest(sure, ctx);
    return sure.length > 0 && mine + 1 >= 2 ? weakest(sure, ctx) : weakest(legal, ctx);
  }

  const leader = view.currentTrick.leader;
  const winnerSeat = (leader + trickWinner(trick, ctx)) % SEATS;
  const last = trick.length === SEATS - 1;
  // karte-partner-vorn
  if (teamOf(winnerSeat) === myTeam) return weakest(legal, ctx);
  const beaters = legal.filter((c) => trickWinner([...trick, c], ctx) === trick.length);
  // karte-abwerfen
  if (beaters.length === 0) return weakest(legal, ctx);
  // karte-billig-stechen
  if (last) return weakest(beaters, ctx);
  const sure = beaters.filter((c) => isSure(c, trick, others, ctx));
  if (sure.length > 0) return weakest(sure, ctx);
  const decisive = theirs === 2 || mine === 2;
  return decisive ? strongest(beaters, ctx) : weakest(legal, ctx);
}

/** Der Rang, der den offenen ersten Stich gewonnen hat – vermutlich ein Schlag. */
function likelySchlag(view: HandView): Rank | null {
  const t =
    view.openFirstTrick ?? (view.tricksWon[0] + view.tricksWon[1] === 1 ? view.lastTrick : null);
  if (!t) return null;
  const i = (t.winner - t.leader + SEATS) % SEATS;
  return rankOf(t.cards[i]!);
}

function blindCard(view: HandView, legal: Card[], me: Seat): Card {
  const trick = view.currentTrick;
  const partner = (me + 2) % SEATS;
  const partnerPlayed = trick.cards.some((_, i) => (trick.leader + i) % SEATS === partner);
  const low = (cards: Card[]) =>
    cards.reduce((a, b) => (naturalIndex(b) > naturalIndex(a) ? b : a));
  // blind-partner-gelegt: der wissende Partner weiß, ob sein Stich steht.
  if (partnerPlayed) return low(legal);
  // blind-hoch: vermutete Schläge zuerst, sonst die höchste Karte.
  const schlag = likelySchlag(view);
  const guess = schlag ? legal.filter((c) => rankOf(c) === schlag) : [];
  if (guess.length > 0) return guess[0]!;
  return legal.reduce((a, b) => (naturalIndex(b) < naturalIndex(a) ? b : a));
}
