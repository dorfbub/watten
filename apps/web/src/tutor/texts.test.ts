import { QUESTION_IDS, RULE_IDS } from '@schafkopf/tutor';
import { describe, expect, it } from 'vitest';
import { TUTOR_TEXT, type TutorTextContext } from '../i18n/de';

const ctx: TutorTextContext = { name: (seat) => `Sitz${seat}` };
const FALLBACK = TUTOR_TEXT.hint('denkanstoss.gibt.es.nicht', {}, ctx);

describe('Texte des Trainers (de.ts)', () => {
  it.each(RULE_IDS)('hat Titel, Begründung und Denkanstoß für %s', (id) => {
    expect(TUTOR_TEXT.ruleTitle(id)).not.toBe(id);
    expect(TUTOR_TEXT.ruleReason(id).length).toBeGreaterThan(20);
    expect(TUTOR_TEXT.hint(`denkanstoss.${id}`, {}, ctx)).not.toBe(FALLBACK);
  });

  it.each(['ausnahme', 'schlag', 'trumpf', 'card', 'respond', 'bieten'])(
    'hat den allgemeinen Denkanstoß %s',
    (key) => expect(TUTOR_TEXT.hint(`denkanstoss.${key}`, {}, ctx)).not.toBe(FALLBACK),
  );

  it.each(QUESTION_IDS)('hat einen Text für die Auswahlfrage %s', (id) => {
    expect(TUTOR_TEXT.question(id, { wert: 3 }, ctx)).not.toBe(id);
  });

  it('nennt im Denkanstoß weder Karte noch Punkte', () => {
    for (const id of RULE_IDS) {
      expect(TUTOR_TEXT.hint(`denkanstoss.${id}`, { wert: 3 }, ctx)).not.toMatch(/Punkt|%/);
    }
  });

  it('spricht Karten mit Artikel an und nennt Schlag und Trumpf', () => {
    expect(TUTOR_TEXT.recommend({ type: 'card', card: 'GA' })).toBe(
      'Ich würde das Gras-Ass spielen.',
    );
    expect(TUTOR_TEXT.recommend({ type: 'card', card: 'HO' })).toBe(
      'Ich würde den Herz-Ober spielen.',
    );
    expect(TUTOR_TEXT.recommend({ type: 'card', card: 'S6' })).toBe('Ich würde die Weli spielen.');
    expect(TUTOR_TEXT.recommend({ type: 'schlag', rank: '6' })).toBe(
      'Ich würde Weli als Schlag ansagen.',
    );
    expect(TUTOR_TEXT.recommend({ type: 'trumpf', suit: 'herz' })).toBe(
      'Ich würde Herz als Trumpf ansagen.',
    );
    expect(TUTOR_TEXT.recommend({ type: 'respond', accept: false })).toBe('Ich würde gehen.');
    expect(TUTOR_TEXT.reviewBetter({ type: 'card', card: 'E10' })).toBe(
      'Besser: den Eichel-Zehner spielen.',
    );
  });

  it('nennt den Verlust in Gewinnchance und Punkten', () => {
    expect(TUTOR_TEXT.reviewMistake({ type: 'respond', accept: false }, 0.2, 0.8)).toBe(
      'Gehen hat dich etwas gekostet: etwa 20 % Gewinnchance, im Schnitt 0,8 Punkte.',
    );
  });
});
