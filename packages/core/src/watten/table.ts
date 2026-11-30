/**
 * Der Tisch: Sitzplätze, die laufende Partie und die Folge der Runden (Entwurf, Abschnitt 8).
 *
 * Die Funktionen heißen wie im Schafkopf-Kern (`createTable`, `startHand`, `applyTableAction`),
 * damit `packages/net` nur Typen tauscht.
 */

import { type SeedInput, createRng } from '../rng';
import { dealHand } from './deal';
import {
  type Action,
  type HandResult,
  type HandState,
  type RuleError,
  type Seat,
  type Team,
  SEATS,
  applyAction,
} from './hand';
import { type HandLog, type HandSummary, newHandLog, summarize } from './log';
import { parseAction } from './game';
import { DEFAULT_RULES, type RuleSet } from './rules';

export interface PlayerInfo {
  name: string;
  kind: 'human' | 'bot';
  connected: boolean;
}

export interface TableState {
  rules: RuleSet;
  seats: (PlayerInfo | null)[];
  dealer: Seat;
  /** Laufende Nummer der Runde, beginnend bei 1. 0 = noch in der Lobby. */
  handNo: number;
  hand: HandState | null;
  /** Die laufende Partie. */
  match: MatchState;
  /** Fertige Partien des Abends, älteste zuerst. */
  matches: MatchSummary[];
  /** Protokolle der letzten Runden; das letzte gehört zu `hand`. Enthält alle Karten – nur beim Host. */
  logs: HandLog[];
  /** Zusammenfassungen der fertigen Runden, älteste zuerst. */
  history: HandSummary[];
}

export interface MatchState {
  /** Laufende Nummer der Partie, beginnend bei 1. */
  no: number;
  /** Punkte je Team. */
  score: [number, number];
  winner: Team | null;
  /** Gespielte Runden der Partie. */
  hands: number;
}

export interface MatchSummary {
  no: number;
  score: [number, number];
  winner: Team;
  /** Anzahl Runden der Partie. */
  hands: number;
  /** Der Verlierer hat keinen Punkt. */
  schneider: boolean;
}

/** So viele Protokolle behält der Tisch (die ältesten fallen heraus); Zusammenfassungen bleiben. */
export const MAX_LOGS = 100;

export type TableResult =
  | { ok: true; table: TableState }
  | { ok: false; error: RuleError | 'no_hand' | 'seats_open' | 'hand_running' };

const newMatch = (no: number): MatchState => ({ no, score: [0, 0], winner: null, hands: 0 });

export function createTable(rules: RuleSet = DEFAULT_RULES): TableState {
  return {
    rules,
    seats: Array.from({ length: SEATS }, () => null),
    dealer: 0,
    handNo: 0,
    hand: null,
    match: newMatch(1),
    matches: [],
    logs: [],
    history: [],
  };
}

/**
 * Startet die erste bzw. nächste Runde. Den ersten Geber bestimmt der Seed (REGELN 3.1), danach
 * wandert er reihum. Ist die Partie entschieden, beginnt eine neue mit 0:0 (F7).
 */
export function startHand(table: TableState, seed: SeedInput): TableResult {
  if (table.seats.some((s) => s === null)) return { ok: false, error: 'seats_open' };
  if (table.hand && table.hand.phase !== 'finished') return { ok: false, error: 'hand_running' };
  const dealer =
    table.handNo === 0 ? Math.floor(createRng(seed)() * SEATS) : (table.dealer + 1) % SEATS;
  const match = table.match.winner === null ? table.match : newMatch(table.match.no + 1);
  const carry = { score: [match.score[0], match.score[1]] as [number, number] };
  const handNo = table.handNo + 1;
  return {
    ok: true,
    table: {
      ...table,
      dealer,
      handNo,
      match,
      hand: dealHand(table.rules, dealer, seed, carry),
      logs: [...table.logs, newHandLog(handNo, table.rules, dealer, seed, carry)].slice(-MAX_LOGS),
    },
  };
}

/**
 * Einzige Stelle, an der ein Ergebnis auf den Tisch wirkt: Punkte aufs Team; wer das Spielziel
 * erreicht, gewinnt die Partie (REGELN 3.8; der Stand zeigt die erreichten Punkte, ein Überschuss
 * zählt nicht weiter).
 */
function settle(table: TableState, result: HandResult): TableState {
  const score: [number, number] = [table.match.score[0], table.match.score[1]];
  score[result.winner] += result.points;
  const won = score[result.winner] >= table.rules.targetScore;
  const match: MatchState = {
    ...table.match,
    score,
    hands: table.match.hands + 1,
    winner: won ? result.winner : null,
  };
  if (!won) return { ...table, match };
  const summary: MatchSummary = {
    no: match.no,
    score,
    winner: result.winner,
    hands: match.hands,
    schneider: score[1 - result.winner] === 0,
  };
  return { ...table, match, matches: [...table.matches, summary] };
}

export function applyTableAction(table: TableState, action: Action): TableResult {
  if (!table.hand) return { ok: false, error: 'no_hand' };
  const result = applyAction(table.hand, action);
  if (!result.ok) return result;
  const hand = result.state;
  const last = table.logs.at(-1);
  if (!last) return { ok: false, error: 'no_hand' };
  // Gespeichert wird die bereinigte Aktion (sie kommt aus dem Netz und kann Überzähliges tragen).
  const logged: Action = { ...parseAction(action)!, seat: action.seat };
  const log: HandLog = { ...last, actions: [...last.actions, logged] };
  const summary = summarize(log, hand);
  const next: TableState = {
    ...table,
    hand,
    logs: [...table.logs.slice(0, -1), log],
    history: summary ? [...table.history, summary] : table.history,
  };
  return { ok: true, table: hand.result ? settle(next, hand.result) : next };
}
