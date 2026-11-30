/**
 * Spielprotokoll: Eine Runde ist durch Regeln, Geber, Seed, den Übertrag vom Tisch (Spielstand)
 * und die Folge der Aktionen (mit Sitz) vollständig bestimmt. `replay` baut daraus den Endzustand
 * nach.
 *
 * Ein `HandLog` enthält alle Karten (über den Seed) und bleibt deshalb beim Host. Nach außen geht
 * nur die `HandSummary` einer fertigen Runde.
 */

import { type SeedInput, type Seed, toSeed } from '../rng';
import { dealHand } from './deal';
import {
  type Action,
  type HandCarry,
  type HandResult,
  type HandState,
  type Seat,
  NO_CARRY,
  applyAction,
} from './hand';
import type { RuleSet } from './rules';

export interface HandLog {
  /** Laufende Nummer der Runde am Tisch (ab 1). */
  handNo: number;
  rules: RuleSet;
  dealer: Seat;
  seed: Seed;
  /** Übertrag vom Tisch zu Beginn der Runde. */
  carry: HandCarry;
  /** Alle angenommenen Aktionen in zeitlicher Folge. */
  actions: Action[];
}

/** Zusammenfassung einer fertigen Runde – ohne Karten, für alle sichtbar. */
export interface HandSummary {
  handNo: number;
  dealer: Seat;
  result: HandResult;
}

export function newHandLog(
  handNo: number,
  rules: RuleSet,
  dealer: Seat,
  seed: SeedInput,
  carry: Readonly<HandCarry> = NO_CARRY,
): HandLog {
  return {
    handNo,
    rules,
    dealer,
    seed: toSeed(seed),
    carry: { score: [carry.score[0], carry.score[1]] },
    actions: [],
  };
}

/** Wiederholt die Runde. Wirft bei einem Protokoll, das nicht regelkonform abläuft. */
export function replay(log: HandLog): HandState {
  let state = dealHand(log.rules, log.dealer, log.seed, log.carry);
  log.actions.forEach((action, i) => {
    const result = applyAction(state, action);
    if (!result.ok) throw new Error(`Protokoll ungültig bei Aktion ${i}: ${result.error}`);
    state = result.state;
  });
  return state;
}

/** Die Zusammenfassung einer fertigen Runde; `null`, solange sie läuft. */
export function summarize(log: HandLog, state: HandState): HandSummary | null {
  return state.result ? { handNo: log.handNo, dealer: log.dealer, result: state.result } : null;
}
