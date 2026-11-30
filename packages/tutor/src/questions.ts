import type { AskKind, Params, TutorInput } from './types';

/**
 * Auswahlfragen, die man dem Trainer stellen kann. Hier stehen nur Kennungen und Platzhalter; die
 * Texte stehen in `apps/web/src/i18n/de.ts`.
 *
 * | Kennung                    | Wann                                       | Platzhalter |
 * | -------------------------- | ------------------------------------------ | ----------- |
 * | `frage.ansage.schlag`      | man sagt den Schlag an                     | –           |
 * | `frage.ansage.trumpf`      | man sagt den Trumpf an                     | `schlag`    |
 * | `frage.antwort.gebot`      | man ist auf ein Gebot gefragt              | `wert`      |
 * | `frage.antwort.vier`       | die Vier gehen, man ist gefragt            | `wert`      |
 * | `frage.antwort.schoenere`  | Schönere verlangt                          | –           |
 * | `frage.antwort.tausch`     | Schlagtausch angeboten                     | –           |
 * | `frage.bieten`             | man darf jetzt bieten                      | `wert`      |
 * | `frage.karte.welche`       | eigene Karte, mehr als eine erlaubt        | –           |
 * | `frage.rueckblick.zug`     | nach dem eigenen Zug (Bewertung)           | –           |
 */
export const QUESTION_IDS = [
  'frage.ansage.schlag',
  'frage.ansage.trumpf',
  'frage.antwort.gebot',
  'frage.antwort.vier',
  'frage.antwort.schoenere',
  'frage.antwort.tausch',
  'frage.bieten',
  'frage.karte.welche',
  'frage.rueckblick.zug',
] as const;
export type QuestionId = (typeof QUESTION_IDS)[number];

export interface Question {
  id: QuestionId;
  /** Welche Frage an `advise` dahintersteht (`review` für den Rückblick). */
  ask: AskKind | 'review';
  params: Params;
}

/** Auswahlfragen, die zur Lage passen, in der Reihenfolge der Oberfläche. */
export function questionsFor({ view, seat }: TutorInput): Question[] {
  const out: Question[] = [];
  const actions = view.legalActions;
  const q = view.question;
  if (q?.to.includes(seat) && actions.some((a) => a.type === 'respond')) {
    if (q.kind === 'gebot')
      out.push({ id: 'frage.antwort.gebot', ask: 'respond', params: { wert: q.value } });
    if (q.kind === 'vier')
      out.push({ id: 'frage.antwort.vier', ask: 'respond', params: { wert: q.value } });
    if (q.kind === 'schoenere')
      out.push({ id: 'frage.antwort.schoenere', ask: 'respond', params: {} });
    if (q.kind === 'schlagtausch')
      out.push({ id: 'frage.antwort.tausch', ask: 'respond', params: {} });
  }
  if (actions.some((a) => a.type === 'schlag'))
    out.push({ id: 'frage.ansage.schlag', ask: 'schlag', params: {} });
  if (actions.some((a) => a.type === 'trumpf')) {
    out.push({ id: 'frage.ansage.trumpf', ask: 'trumpf', params: { schlag: view.schlag ?? '' } });
  }
  if (actions.some((a) => a.type === 'bieten')) {
    out.push({ id: 'frage.bieten', ask: 'bieten', params: { wert: view.bidding.value + 1 } });
  }
  if (actions.filter((a) => a.type === 'play').length > 1) {
    out.push({ id: 'frage.karte.welche', ask: 'card', params: {} });
  }
  return out;
}
