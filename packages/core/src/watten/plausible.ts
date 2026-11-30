/**
 * Ist ein gelesener Tischzustand (etwa aus dem Speicherstand des Gastgebers) plausibel? Das
 * Spielwissen dafür steht hier im Kern, damit `packages/net` nur Form und Nachspielen prüft
 * (Entwurf 9.3).
 *
 * Geprüft wird die Form, nicht die Geschichte: Ob die laufende Runde wirklich so entstanden ist,
 * zeigt erst `replay` des letzten Protokolls (das macht der Host).
 */

import { isSeed } from '../rng';
import { NICHTS, RANKS, SUITS, isCard } from './cards';
import { dealHand } from './deal';
import { SEATS } from './hand';
import { parseRuleOptions } from './rules';
import { MAX_LOGS, type TableState } from './table';
import { VARIANTS } from './variants';

type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isInt = (v: unknown, min: number, max = Number.MAX_SAFE_INTEGER): v is number =>
  Number.isInteger(v) && (v as number) >= min && (v as number) <= max;
const isSeat = (v: unknown): boolean => isInt(v, 0, SEATS - 1);
const isTeam = (v: unknown): boolean => v === 0 || v === 1;
const isScore = (v: unknown): v is [number, number] =>
  Array.isArray(v) && v.length === 2 && v.every((n) => isInt(n, 0));

/** Hat der Wert jeden Schlüssel der Vorlage? Fängt Stände ab, denen ein neues Feld fehlt. */
const hasKeys = (v: Obj, template: object): boolean =>
  Object.keys(template).every((key) => key in v);

const TABLE_KEYS: Record<keyof TableState, null> = {
  rules: null,
  seats: null,
  dealer: null,
  handNo: null,
  hand: null,
  match: null,
  matches: null,
  logs: null,
  history: null,
};

/** Regeln, die der Kern kennt und spielen kann (bayerisch erst mit W4). */
function isRules(v: unknown): boolean {
  if (!isObj(v)) return false;
  const parsed = parseRuleOptions(v);
  return parsed !== null && VARIANTS[parsed.variant] !== undefined;
}

function isPlayer(v: unknown): boolean {
  if (v === null) return true;
  return (
    isObj(v) &&
    typeof v.name === 'string' &&
    typeof v.connected === 'boolean' &&
    (v.kind === 'human' || v.kind === 'bot')
  );
}

function isResult(v: unknown): boolean {
  if (!isObj(v)) return false;
  return (
    isTeam(v.winner) &&
    isInt(v.points, 0) &&
    ['stiche', 'gegangen', 'vierAbgelehnt', 'maschine'].includes(v.reason as string) &&
    (v.schlag === NICHTS || (RANKS as readonly unknown[]).includes(v.schlag)) &&
    (v.trumpf === NICHTS || (SUITS as readonly unknown[]).includes(v.trumpf)) &&
    isScore(v.tricks) &&
    isInt(v.value, 0)
  );
}

function isCarry(v: unknown): boolean {
  return isObj(v) && isScore(v.score);
}

/** Die laufende Partie: Stand unter dem Ziel, solange niemand gewonnen hat. */
function isMatch(v: unknown, target: number): boolean {
  if (!isObj(v) || !isInt(v.no, 1) || !isInt(v.hands, 0) || !isScore(v.score)) return false;
  const [a, b] = v.score;
  if (v.winner === null) return a < target && b < target;
  if (!isTeam(v.winner)) return false;
  const won = v.score[v.winner as 0 | 1]!;
  return won >= target && v.score[1 - (v.winner as number)]! < target;
}

function isMatchSummary(v: unknown): boolean {
  return (
    isObj(v) &&
    isInt(v.no, 1) &&
    isScore(v.score) &&
    isTeam(v.winner) &&
    isInt(v.hands, 1) &&
    typeof v.schneider === 'boolean'
  );
}

/** Form einer Runde gegen ein frisch gegebenes Spiel derselben Regeln. */
function isHand(v: unknown, table: Obj): boolean {
  if (!isObj(v)) return false;
  const template = dealHand(table.rules as TableState['rules'], 0, 1);
  if (!hasKeys(v, template)) return false;
  if (!['abheben', 'ansage', 'playing', 'finished'].includes(v.phase as string)) return false;
  if (!isSeat(v.turn) || v.dealer !== table.dealer || !isSeed(v.seed)) return false;
  if (!Array.isArray(v.hands) || v.hands.length !== SEATS) return false;
  if (!v.hands.every((h) => Array.isArray(h) && h.length <= 5 && h.every(isCard))) return false;
  if (!Array.isArray(v.stock) || !v.stock.every(isCard) || !isCard(v.cutCard)) return false;
  if (!Array.isArray(v.tricks) || v.tricks.length > 5) return false;
  if (!isCarry(v.carry)) return false;
  if (v.result !== null && !isResult(v.result)) return false;
  if ((v.phase === 'finished') !== (v.result !== null)) return false;
  // Solange die Runde läuft, ist der Übertrag der Stand der Partie.
  if (v.phase !== 'finished') {
    const carry = (v.carry as { score: number[] }).score;
    const score = (table.match as { score: number[] }).score;
    if (carry[0] !== score[0] || carry[1] !== score[1]) return false;
  }
  return true;
}

function isLog(v: unknown, handNo: number): boolean {
  return (
    isObj(v) &&
    isInt(v.handNo, 1, handNo) &&
    isRules(v.rules) &&
    isSeat(v.dealer) &&
    isSeed(v.seed) &&
    isCarry(v.carry) &&
    Array.isArray(v.actions)
  );
}

function isSummary(v: unknown, handNo: number): boolean {
  return isObj(v) && isInt(v.handNo, 1, handNo) && isSeat(v.dealer) && isResult(v.result);
}

/**
 * Plausibilität eines Tischzustands aus unsicherer Quelle: Regeln, Sitze, Partie, Runde,
 * Protokolle und Verlauf in der richtigen Form und ohne Widersprüche untereinander.
 */
export function isPlausibleTable(raw: unknown): raw is TableState {
  if (!isObj(raw) || !hasKeys(raw, TABLE_KEYS)) return false;
  const { rules, seats, dealer, handNo, hand, match, matches, logs, history } = raw;
  if (!isRules(rules)) return false;
  const target = (rules as TableState['rules']).targetScore;
  if (!Array.isArray(seats) || seats.length !== SEATS || !seats.every(isPlayer)) return false;
  if (!isSeat(dealer) || !isInt(handNo, 0)) return false;
  if (!isMatch(match, target)) return false;
  if (!Array.isArray(matches) || !matches.every(isMatchSummary)) return false;
  if (!Array.isArray(logs) || logs.length > MAX_LOGS || !logs.every((l) => isLog(l, handNo))) {
    return false;
  }
  if (!Array.isArray(history) || history.length > handNo) return false;
  if (!history.every((h) => isSummary(h, handNo))) return false;
  if (hand === null) return handNo === 0 && logs.length === 0;
  if (handNo < 1 || seats.some((s) => s === null)) return false;
  // Zur laufenden Runde gehört ihr Protokoll als letztes.
  if ((logs.at(-1) as { handNo: number } | undefined)?.handNo !== handNo) return false;
  return isHand(hand, raw);
}
