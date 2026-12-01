import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { describe, it } from 'vitest';
import { RULE_IDS, type RuleId } from '../src';
import { type Messergebnis, STANDARD_PARAMETER, messen } from '../scripts/messen';

/**
 * Faustregeln messen (W18) – läuft nur mit Umgebungsvariable, nie in CI. Verfahren:
 * docs/STRATEGIEN-WATTEN.md, Abschnitt „Messung der Faustregeln“.
 *
 *   TUTOR_MESSEN=1 npx vitest run packages/tutor/test/messen.test.ts          # messen
 *   TUTOR_MESSEN_ZUSAMMEN=1 npx vitest run packages/tutor/test/messen.test.ts # Tabelle
 *
 * Einstellungen (alle optional): TUTOR_MESSEN_TEIL=i/n (nur jede n-te Regel, ab i),
 * TUTOR_MESSEN_REGELN=a,b, TUTOR_MESSEN_RUNDEN, TUTOR_MESSEN_LAGEN, TUTOR_MESSEN_DIR.
 */
const DIR = process.env.TUTOR_MESSEN_DIR
  ? pathToFileURL(process.env.TUTOR_MESSEN_DIR.replace(/\/?$/, '/'))
  : new URL('../messungen/', import.meta.url);

describe.skipIf(!process.env.TUTOR_MESSEN)('Faustregeln messen', () => {
  it('misst die gewählten Regeln und schreibt messungen/<regel>.json', { timeout: 0 }, () => {
    const env = process.env;
    const parameter = {
      ...STANDARD_PARAMETER,
      ...(env.TUTOR_MESSEN_RUNDEN ? { runden: Number(env.TUTOR_MESSEN_RUNDEN) } : {}),
      ...(env.TUTOR_MESSEN_LAGEN ? { lagen: Number(env.TUTOR_MESSEN_LAGEN) } : {}),
    };
    let ids: RuleId[] = [...RULE_IDS];
    if (env.TUTOR_MESSEN_REGELN) ids = env.TUTOR_MESSEN_REGELN.split(',') as RuleId[];
    if (env.TUTOR_MESSEN_TEIL) {
      const [i, n] = env.TUTOR_MESSEN_TEIL.split('/').map(Number) as [number, number];
      ids = ids.filter((_, k) => k % n === i);
    }
    mkdirSync(DIR, { recursive: true });
    const start = performance.now();
    for (const r of messen(ids, parameter, console.log)) {
      writeFileSync(new URL(`${r.regel}.json`, DIR), JSON.stringify(r, null, 2) + '\n');
    }
    console.log(`${ids.length} Regeln in ${Math.round((performance.now() - start) / 1000)} s`);
  });
});

const zahl = (x: number | null, stellen = 2) =>
  x === null ? '–' : x.toFixed(stellen).replace('.', ',').replace('-', '−');

describe.skipIf(!process.env.TUTOR_MESSEN_ZUSAMMEN)('Faustregeln: Messungen zusammenführen', () => {
  it('schreibt messungen/tabelle.md', () => {
    const results = readdirSync(DIR)
      .filter((f) => f.endsWith('.json'))
      .map((f) => JSON.parse(readFileSync(new URL(f, DIR), 'utf8')) as Messergebnis)
      .sort((a, b) => (b.punkte ?? -Infinity) - (a.punkte ?? -Infinity));
    const urteil = (r: Messergebnis) =>
      r.zuSelten
        ? 'zu selten'
        : r.punkte! > 2 * r.fehler!
          ? 'nützlich'
          : r.punkte! < -2 * r.fehler!
            ? 'schadet'
            : 'kein messbarer Nutzen';
    const zeilen = results.map(
      (r) =>
        `| \`${r.regel}\` | ${zahl(r.punkte, 3)} | ${zahl(r.fehler, 3)} | ${r.lagen} | ${zahl(
          r.vorkommen / r.runden,
          3,
        )} | ${urteil(r)} |`,
    );
    const tabelle = [
      '| Regel | Wert (Punkte) | ± Fehler | Lagen | Vorkommen je Runde | Urteil |',
      '| --- | ---: | ---: | ---: | ---: | --- |',
      ...zeilen,
    ].join('\n');
    writeFileSync(new URL('tabelle.md', DIR), tabelle + '\n');
    console.log(tabelle);
  });
});
