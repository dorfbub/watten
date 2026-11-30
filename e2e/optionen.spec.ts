import { expect, test } from '@playwright/test';
import { E2E_QUERY, newTisch, openStart, seatedLobby } from './helpers';

/**
 * Abnahme W6: Jede Südtiroler Option lässt sich in der Lobby umstellen, und der Gast sieht die
 * Änderung in seiner Regel-Übersicht.
 */

const TOGGLES: [label: string, before: 'ja' | 'nein'][] = [
  ['Schönere', 'ja'],
  ['Schlagtausch', 'ja'],
  ['Geber sieht den Stapel', 'nein'],
  ['Erster Stich bleibt offen', 'ja'],
  ['Bieten nur, wenn das eigene Team dran ist', 'nein'],
  ['Guate zwingt zum Zugeben', 'ja'],
  ['Weli ist immer Trumpf', 'nein'],
  ['Guate bei Schlag Weli', 'nein'],
];

test('Südtiroler Optionen: der Gastgeber stellt um, der Gast sieht es', async ({ context }) => {
  const table = await newTisch(context);
  await seatedLobby(table);
  const row = (label: string) =>
    table.guest.locator('.regeln dt', { hasText: new RegExp(`^${label}$`) }).locator('+ dd');

  for (const [label, before] of TOGGLES) {
    await expect(row(label), label).toHaveText(before);
    await table.host.getByRole('checkbox', { name: label, exact: true }).click();
    await expect(row(label), label).toHaveText(before === 'ja' ? 'nein' : 'ja');
  }

  await table.host.getByRole('radio', { name: 'Weli', exact: true }).check();
  await expect(row('Guate bei Schlag Ass, Trumpf Schellen')).toHaveText('Weli');

  const gestrichen = row('Wenn ein Team gestrichen ist');
  await expect(gestrichen).toContainText('es gehen die Vier');
  await table.host.getByLabel('ab Vorsprung').fill('6');
  await expect(gestrichen).toContainText('6 Punkte zurückliegt');
  await table.host.getByRole('radio', { name: '3 Punkte' }).check();
  await expect(gestrichen).toContainText('abgelehnt: 3 Punkte');
  await table.host.getByRole('radio', { name: 'es gehen die Drei' }).check();
  await expect(gestrichen).toContainText('es gehen die Drei');
  await table.host.getByRole('radio', { name: 'nichts Besonderes' }).check();
  await expect(gestrichen).toHaveText('nichts Besonderes');

  // Ungültiges im Zahlenfeld geht nicht an den Tisch.
  await table.host.getByRole('radio', { name: 'es gehen die Vier' }).check();
  await table.host.getByLabel('ab Vorsprung').fill('99');
  await expect(table.host.getByText('Bitte eine ganze Zahl von 0 bis 14 eingeben.')).toBeVisible();
  await expect(gestrichen).toContainText('6 Punkte zurückliegt');

  await expect(row('„Nichts“ ansagen')).toHaveText('nein');
  await table.host.getByRole('checkbox', { name: '„Nichts“ ansagen' }).click();
  await expect(row('„Nichts“ ansagen')).toHaveText('ja');
});

test('„Nichts“: mit der Option bietet der Ansage-Dialog „nichts“ an, und es gilt', async ({
  page,
}) => {
  // Den ersten Geber bestimmt der Seed; probieren, bis Hanni den Trumpf ansagt.
  for (let seed = 1; seed < 16; seed++) {
    await openStart(page, `${E2E_QUERY}&seed=${seed}`);
    await page.getByLabel('Dein Name').fill('Hanni');
    await page.getByRole('button', { name: 'Allein gegen Bots' }).click();
    await page.getByRole('checkbox', { name: '„Nichts“ ansagen' }).check();
    await page.getByRole('button', { name: 'Partie starten' }).click();
    const trumpf = page.getByRole('dialog', { name: 'Trumpf ansagen' });
    const schlag = page.getByRole('dialog', { name: 'Schlag ansagen' });
    await expect(trumpf.or(schlag).or(page.getByText('Deine Karten, noch verdeckt'))).toBeVisible();
    if (await trumpf.isVisible()) {
      await trumpf.getByRole('button', { name: 'Nichts', exact: true }).click();
      await expect(page.locator('.tisch-leiste__status')).toContainText('Trumpf nichts');
      return;
    }
    await page.getByRole('button', { name: 'Verlassen' }).click();
  }
  throw new Error('Hanni hat nie den Trumpf angesagt');
});
