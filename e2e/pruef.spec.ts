import { expect, test } from '@playwright/test';
import {
  PRUEF_QUERY,
  act,
  collectErrors,
  newTisch,
  playRound,
  prueftisch,
  roundOver,
  score,
  seatedLobby,
  startGame,
  startSolo,
} from './helpers';

/** Abnahme W7: Der Prüftisch (`?pruef`) ist spielbar – allein gegen Bots und zu zweit. */

test('Allein gegen Bots: eine ganze Partie bis zum Ende, danach eine neue', async ({ page }) => {
  test.setTimeout(150_000);
  const errors = collectErrors(page);
  await startSolo(page, 'Hanni', 11, PRUEF_QUERY);
  await expect(page.getByTestId('spielstand')).toHaveText(/0 : 0 \(auf 11\)/);

  const won = page.getByText(/gewinnt die Partie \d+ : \d+\./);
  const deadline = Date.now() + 130_000;
  let rounds = 0;
  while (!(await won.isVisible())) {
    if (Date.now() > deadline) throw new Error(`Partie nicht fertig, Stand ${await score(page)}`);
    await playRound([page]);
    rounds++;
    if (await won.isVisible()) break;
    await page.getByRole('button', { name: 'Nächste Runde' }).click();
  }
  expect(rounds).toBeGreaterThan(1);
  // Nach der Runde sind Schlag und Trumpf für alle aufgedeckt.
  await expect(page.getByText(/Schlag war .+, Trumpf .+\./)).toBeVisible();

  await page.getByRole('button', { name: 'Neue Partie' }).click();
  await expect(page.getByTestId('spielstand')).toHaveText(/0 : 0 \(auf 11\)/);
  await expect(page.getByText(/1\. Partie: \d+ : \d+ in \d+ Runden/)).toBeVisible();
  expect(errors).toEqual([]);
});

test('Zu zweit in zwei Tabs: beide sehen den Prüftisch, spielen eine Runde, gleicher Stand', async ({
  context,
}) => {
  const table = await newTisch(context);
  const errors = [...collectErrors(table.host), ...collectErrors(table.guest)];
  await seatedLobby(table, PRUEF_QUERY);
  await startGame(table, true);
  await playRound([table.host, table.guest]);
  await expect(
    prueftisch(table.guest).getByText('Der Gastgeber gibt die nächste Runde.'),
  ).toBeVisible();
  expect(await roundOver(table.guest)).toBe(true);
  expect(await score(table.guest)).toBe(await score(table.host));
  await table.host.getByRole('button', { name: 'Nächste Runde' }).click();
  await expect(table.guest.getByText('2. Runde', { exact: false })).toBeVisible();
  expect(errors).toEqual([]);
});

test('Blindwatten: wer nicht ansagt, sieht Schlag und Trumpf nicht', async ({ page }) => {
  await startSolo(page, 'Hanni', undefined, PRUEF_QUERY);
  // Spielen, bis die Ansage fertig ist; dann sieht man entweder beides (Ansager) oder „geheim“.
  const deadline = Date.now() + 30_000;
  while ((await page.getByTestId('trumpf').innerText()) === 'noch nicht angesagt') {
    if (Date.now() > deadline) throw new Error('Ansage nicht fertig');
    if (!(await act(page))) await page.waitForTimeout(50);
  }
  const schlag = await page.getByTestId('schlag').innerText();
  const trumpf = await page.getByTestId('trumpf').innerText();
  expect(schlag === 'geheim').toBe(trumpf === 'geheim');
});
