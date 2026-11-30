import { type Page, expect, test } from '@playwright/test';
import {
  E2E_QUERY,
  actTisch,
  collectErrors,
  newTisch,
  openStart,
  seatedLobby,
  startGame,
  tisch,
  tischRoundOver,
} from './helpers';

/*
 * Trainer Max Weber (W16, vom Schafkopf übernommen): allein gegen Bots eine Frage stellen und die
 * Antwort in drei Stufen bekommen. Am Tisch mit Freunden gibt es ihn nicht.
 */

const SIZES = [
  { name: 'hochkant', width: 360, height: 740 },
  { name: 'quer', width: 740, height: 360 },
  { name: 'desktop', width: 1440, height: 900 },
];

const figure = (page: Page) => page.getByRole('button', { name: /^Max Weber( fragen|:)/ });
const bubble = (page: Page) => page.getByRole('region', { name: 'Max Weber, dein Trainer' });

/** Auswahlfragen öffnen – auch wenn Max sich gerade von selbst gemeldet hat. */
async function openQuestions(page: Page): Promise<void> {
  const greeting = bubble(page).getByText('Servus! Was willst du wissen?');
  await expect(async () => {
    if (await greeting.isVisible()) return;
    const other = bubble(page).getByRole('button', { name: 'Andere Frage' });
    if (!(await bubble(page).isVisible())) await figure(page).click();
    else if (await other.isVisible()) await other.click();
    await expect(greeting).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
}

/** Die Sprechblase schließen, falls sie offen ist (sie liegt über dem Filz). */
async function closeBubble(page: Page): Promise<void> {
  const close = bubble(page).getByRole('button', { name: 'Schließen' });
  if (await close.isVisible()) await close.click();
}

/** Bis man selbst eine Karte wählen kann (mehr als eine erlaubt). */
async function untilCardChoice(page: Page): Promise<void> {
  const deadline = Date.now() + 40_000;
  for (;;) {
    if (Date.now() > deadline) throw new Error('Nie eine Kartenwahl');
    if ((await page.locator('.hand button.card--playable').count()) > 1) return;
    if (await tischRoundOver(page)) {
      await page.getByRole('button', { name: /Nächste Runde|Neue Partie/ }).click();
      continue;
    }
    await closeBubble(page);
    if (!(await actTisch(page))) await page.waitForTimeout(50);
  }
}

for (const size of SIZES) {
  test(`Mit Max Weber: Frage und drei Stufen (${size.name})`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize(size);
    const errors = collectErrors(page);
    await openStart(page);
    await page.getByLabel('Dein Name').fill('Hanni');
    await page.getByRole('button', { name: 'Allein gegen Bots' }).click();
    await expect(
      page.getByRole('checkbox', { name: 'Max Weber schaut mir über die Schulter' }),
    ).toBeChecked();
    await page.getByRole('button', { name: 'Partie starten' }).click();
    await expect(tisch(page)).toBeVisible();
    await expect(figure(page)).toBeVisible();

    await untilCardChoice(page);
    await openQuestions(page);
    await bubble(page).getByRole('button', { name: 'Welche Karte soll ich spielen?' }).click();
    // Stufe 1: der Denkanstoß – eine Frage, noch keine Empfehlung.
    const recommend = bubble(page).getByRole('button', { name: 'Und was empfiehlst du?' });
    await expect(recommend).toBeVisible();
    await expect(bubble(page).locator('.tutor-blase__anstoss')).toContainText('?');
    await expect(page.locator('.hand__platz--tipp')).toHaveCount(0);
    // Stufe 2: die Empfehlung, die Karte ist hervorgehoben.
    await recommend.click();
    await expect(bubble(page).getByText(/^Ich würde .+ spielen\.$/)).toBeVisible();
    await expect(page.locator('.hand__platz--tipp')).toHaveCount(1);
    // Stufe 3: die Begründung.
    await bubble(page).getByRole('button', { name: 'Warum?' }).click();
    await expect(bubble(page).locator('.tutor-blase__gruende')).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('Am Tisch mit Freunden gibt es keinen Trainer', async ({ context }) => {
  const table = await newTisch(context);
  await seatedLobby(table);
  await expect(table.host.getByRole('heading', { name: 'Trainer' })).toHaveCount(0);
  await startGame(table);
  for (const page of [table.host, table.guest]) {
    await expect(tisch(page)).toBeVisible();
    await expect(page.locator('.tutor-figur')).toHaveCount(0);
    await expect(bubble(page)).toHaveCount(0);
  }
});

test('Ausgeschaltet sitzt Max Weber nicht mit am Tisch', async ({ page }) => {
  await openStart(page, E2E_QUERY);
  await page.getByLabel('Dein Name').fill('Hanni');
  await page.getByRole('button', { name: 'Allein gegen Bots' }).click();
  const on = page.getByRole('checkbox', { name: 'Max Weber schaut mir über die Schulter' });
  await on.uncheck();
  await expect(page.getByRole('checkbox', { name: /Meldet sich/ })).toBeDisabled();
  await page.getByRole('button', { name: 'Partie starten' }).click();
  await expect(tisch(page)).toBeVisible();
  await expect(page.locator('.tutor-figur')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('watten.tutor'))).toContain('"on":false');
});
