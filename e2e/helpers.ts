/**
 * e2e-Helfer für den Watten-Tisch (W8) und den Prüftisch (W7, mit `PRUEF_QUERY`). Die Helfer des
 * Schafkopf-Tisches liegen in `abgeklemmt/`.
 */
import { type BrowserContext, type Page, expect } from '@playwright/test';

/** Verkürzte Zeiten und der Transport ohne Relays; gilt nur im E2E-Build (`VITE_E2E=1`). */
export const E2E_QUERY = 'transport=broadcast&botDelay=0&standIn=3000&botWindow=4000';

/** Dasselbe mit dem schlichten Prüftisch statt des Watten-Tisches. */
export const PRUEF_QUERY = `${E2E_QUERY}&pruef`;

export interface Tisch {
  host: Page;
  guest: Page;
}

/** Konsolenfehler und unbehandelte Ausnahmen einer Seite sammeln. */
export function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(String(e)));
  return errors;
}

export async function openStart(page: Page, query = E2E_QUERY): Promise<void> {
  await page.goto(`/?${query}`);
  await expect(page.getByRole('heading', { name: 'Watten', level: 1 })).toBeVisible();
}

/** Gastgeber eröffnet einen Tisch mit Einladungslink; gibt den Link zurück. */
export async function hostOpens(page: Page, name: string, query = E2E_QUERY): Promise<string> {
  await openStart(page, query);
  await page.getByLabel('Dein Name').fill(name);
  await page.getByRole('button', { name: 'Mit Freunden spielen' }).click();
  const link = page.getByLabel('Einladungslink');
  await expect(link).toBeVisible();
  return link.inputValue();
}

export async function guestJoins(page: Page, link: string, name: string): Promise<void> {
  await page.goto(link);
  await page.getByLabel('Dein Name').fill(name);
  await page.getByRole('button', { name: 'Beitreten' }).click();
  await expect(page.getByRole('heading', { name: /^Tisch / })).toBeVisible();
}

/** Allein gegen Bots: Tisch eröffnen, optional Einstellungen setzen und die Partie starten. */
export async function startSolo(
  page: Page,
  name = 'Hanni',
  target?: 11 | 15 | 18,
  query = E2E_QUERY,
): Promise<void> {
  await openStart(page, query);
  await page.getByLabel('Dein Name').fill(name);
  await page.getByRole('button', { name: 'Allein gegen Bots' }).click();
  if (target) await page.getByLabel(`auf ${target} Punkte`).check();
  await page.getByRole('button', { name: 'Partie starten' }).click();
  await expect(query.includes('pruef') ? prueftisch(page) : tisch(page)).toBeVisible();
}

/** Zwei Tabs im selben Browser (nur dort sprechen sie über BroadcastChannel). */
export async function newTisch(context: BrowserContext): Promise<Tisch> {
  return { host: await context.newPage(), guest: await context.newPage() };
}

/**
 * Gastgeberin (Hanni, Platz 1, Team A) und Gast (Sepp) sitzen in der Lobby; Sepp hat Platz 2
 * und spielt damit im anderen Team (Team B).
 */
export async function seatedLobby(table: Tisch, query = E2E_QUERY): Promise<void> {
  const link = await hostOpens(table.host, 'Hanni', query);
  await guestJoins(table.guest, link, 'Sepp');
  // Wer beitritt, bekommt der Reihe nach einen Platz: Sepp sitzt auf Platz 2.
  await expect(table.host.getByRole('group', { name: /^Sepp/ })).toBeVisible();
}

export async function startGame(table: Tisch, pruef = false): Promise<void> {
  await table.host.getByRole('button', { name: 'Partie starten' }).click();
  const view = pruef ? prueftisch : tisch;
  await expect(view(table.host)).toBeVisible();
  await expect(view(table.guest)).toBeVisible();
}

/** Der Watten-Tisch einer Seite. */
export function tisch(page: Page) {
  return page.locator('main.tisch');
}

/** Der Prüftisch einer Seite. */
export function prueftisch(page: Page) {
  return page.getByRole('main', { name: 'Prüftisch' });
}

/** Der Spielstand am Prüftisch als Text, z. B. „Team A 3 : 2 (auf 15) Team B“. */
export async function score(page: Page): Promise<string> {
  return (await page.getByTestId('spielstand').innerText()).replace(/\s+/g, ' ').trim();
}

/** Der Spielstand am Watten-Tisch aus der Leiste, z. B. „Team A 3 : Team B 2 /15“. */
export async function tischScore(page: Page): Promise<string> {
  return (await page.getByTestId('spielstand-leiste').innerText()).replace(/\s+/g, ' ').trim();
}

/**
 * Ein Zug am Watten-Tisch: antworten (die Hauptantwort: halten, ja … bzw. nein bei Schönere),
 * ansagen (erste Wahl), sonst die erste spielbare Karte. Nie bieten. Gibt zurück, ob etwas getan
 * wurde.
 */
export async function actTisch(page: Page): Promise<boolean> {
  const answer = page.locator('.frage--gefragt .dialog__actions button').last();
  if ((await answer.count()) > 0 && (await answer.isVisible())) {
    await answer.click();
    return true;
  }
  const choice = page.locator('.ansage .wahl').first();
  if ((await choice.count()) > 0 && (await choice.isVisible())) {
    await choice.click();
    return true;
  }
  const card = page.locator('.hand button.card--playable').first();
  if ((await card.count()) > 0) {
    await card.click().catch(() => {}); // kann gerade verschwinden, wenn der Stich weiterläuft
    return true;
  }
  return false;
}

/** Ist die Runde am Watten-Tisch vorbei (Ergebnis-Dialog steht)? */
export async function tischRoundOver(page: Page): Promise<boolean> {
  return page.locator('.dialog.ergebnis').isVisible();
}

/** Spielt am Watten-Tisch mit den Menschen, bis bei allen das Ergebnis steht. */
export async function playTischRound(humans: Page[], deadlineMs = 60_000): Promise<void> {
  const deadline = Date.now() + deadlineMs;
  while (Date.now() < deadline) {
    const done = await Promise.all(humans.map(tischRoundOver));
    if (done.every(Boolean)) return;
    const moved = [];
    for (const page of humans) moved.push(await actTisch(page));
    if (!moved.some(Boolean)) await humans[0]!.waitForTimeout(50);
  }
  throw new Error('Runde nicht innerhalb der Frist fertig');
}

/**
 * Ein Zug für einen menschlichen Spieler: die erste spielbare Karte, sonst der erste Knopf unter
 * „Deine Möglichkeiten“ außer „Bieten“ (halten, ansagen, nein). Gibt zurück, ob etwas getan wurde.
 */
export async function act(page: Page): Promise<boolean> {
  const card = page.getByRole('group', { name: 'Deine Karten' }).locator('button.card--playable');
  if ((await card.count()) > 0) {
    await card.first().click();
    return true;
  }
  const buttons = page
    .getByRole('group', { name: 'Deine Möglichkeiten' })
    .getByRole('button')
    .filter({ hasNotText: /^Bieten$/ });
  if ((await buttons.count()) > 0) {
    await buttons.first().click();
    return true;
  }
  return false;
}

/** Ist die Runde vorbei (Ergebnis steht da)? */
export async function roundOver(page: Page): Promise<boolean> {
  return page.getByRole('heading', { name: /gewinnt \d+ Punkte?/ }).isVisible();
}

/** Spielt mit den Menschen, bis die laufende Runde vorbei ist. */
export async function playRound(humans: Page[], deadlineMs = 60_000): Promise<void> {
  const deadline = Date.now() + deadlineMs;
  while (Date.now() < deadline) {
    if (await roundOver(humans[0]!)) return;
    const moved = [];
    for (const page of humans) moved.push(await act(page));
    if (!moved.some(Boolean)) await humans[0]!.waitForTimeout(50);
  }
  throw new Error('Runde nicht innerhalb der Frist fertig');
}
