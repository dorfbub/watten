/**
 * Spielstand einer Partie: gestrichen und „es gehen die Vier“ (REGELN 3.8, 4.8). Beides wird aus
 * dem Stand abgeleitet, nicht gespeichert (Entwurf 8.2).
 */

import type { RuleSet } from './rules';

type Score = readonly [number, number];

/** Gestrichen (bayerisch: gespannt) ist ein Team mit Ziel − 2 oder mehr Punkten. */
export function gestrichen(score: Score, target: number): [boolean, boolean] {
  return [score[0] >= target - 2, score[1] >= target - 2];
}

/**
 * Gehen zu Beginn der Runde die Vier (bzw. bayerisch die Drei)? Ja, wenn genau ein Team
 * gestrichen ist und das andere mindestens `gestrichenMinLead` Punkte zurückliegt. Liefert das
 * gestrichene Team und den Rundenwert, sonst `null`.
 */
export function vierGehen(
  score: Score,
  rules: Pick<RuleSet, 'targetScore' | 'gestrichenBid' | 'gestrichenMinLead'>,
): { team: 0 | 1; value: 3 | 4 } | null {
  if (rules.gestrichenBid === 'aus') return null;
  const [a, b] = gestrichen(score, rules.targetScore);
  if (a === b) return null;
  const team = a ? 0 : 1;
  const lead = score[team] - score[1 - team]!;
  return lead >= rules.gestrichenMinLead ? { team, value: rules.gestrichenBid } : null;
}
