import { expect, test } from '@playwright/test';
import { actTisch, startSolo, tischRoundOver } from './helpers';

/**
 * Übernommen vom Schafkopf-Tisch (Fehler vom Spielabend): Die Tischfläche (`.tisch__raum`) muss
 * vom ersten bis zum letzten Stich, nach der Runde und über mehrere Runden gleich groß bleiben –
 * auch beim Watten, wo die Hand bis zur Ansage verdeckt liegt und Fragen und der offene erste
 * Stich dazukommen. Dasselbe gilt für die Höhe der Kopfzeile. Handy hoch, quer und Desktop.
 */
const SIZES = [
  { width: 360, height: 740 },
  { width: 740, height: 360 },
  { width: 1440, height: 900 },
];

for (const size of SIZES) {
  test(`Tischfläche und Kopfzeile bleiben gleich (${size.width}×${size.height})`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await startSolo(page);

    await page.evaluate(() => {
      const w = window as unknown as { __raum: string[]; __leiste: number[]; __karten: number[] };
      w.__raum = [];
      w.__leiste = [];
      w.__karten = [];
      const step = () => {
        const raum = document.querySelector('.tisch__raum');
        const leiste = document.querySelector('.tisch-leiste');
        if (raum && leiste) {
          const r = raum.getBoundingClientRect();
          const size = `${Math.round(r.width)}×${Math.round(r.height)}`;
          if (w.__raum.at(-1) !== size) w.__raum.push(size);
          const h = Math.round(leiste.getBoundingClientRect().height);
          if (w.__leiste.at(-1) !== h) w.__leiste.push(h);
          const n = document.querySelectorAll('.hand .card').length;
          if (w.__karten.at(-1) !== n) w.__karten.push(n);
        }
        requestAnimationFrame(step);
      };
      step();
    });

    const deadline = Date.now() + 80_000;
    let rounds = 0;
    while (Date.now() < deadline && rounds < 2) {
      if (await tischRoundOver(page)) {
        rounds++;
        if (rounds < 2) await page.getByRole('button', { name: 'Nächste Runde' }).click();
        continue;
      }
      if (!(await actTisch(page))) await page.waitForTimeout(30);
    }
    expect(rounds).toBe(2);
    const { raum, leiste, karten } = await page.evaluate(() => {
      const w = window as unknown as { __raum: string[]; __leiste: number[]; __karten: number[] };
      return { raum: w.__raum, leiste: w.__leiste, karten: w.__karten };
    });
    // Gemessen mit voller, kleiner werdender Hand (und, nach drei Stichen eines Teams, Resten).
    expect(Math.max(...karten)).toBe(5);
    expect(Math.min(...karten)).toBeLessThan(5);
    expect(raum, 'Tischfläche').toHaveLength(1);
    expect(leiste, 'Höhe der Kopfzeile').toHaveLength(1);
    // Nichts ragt seitlich aus dem Fenster.
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  });
}
