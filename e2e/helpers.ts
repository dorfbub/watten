/**
 * e2e-Helfer für den Prüftisch (W7). Die Helfer des Schafkopf-Tisches liegen in `abgeklemmt/`.
 */
import { type BrowserContext, type Page, expect } from '@playwright/test';

/** Verkürzte Zeiten und der Transport ohne Relays; gilt nur im E2E-Build (`VITE_E2E=1`). */
export const E2E_QUERY = 'transport=broadcast&botDelay=0&standIn=3000&botWindow=4000';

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
export async function startSolo(page: Page, name = 'Hanni', target?: 11 | 15 | 18): Promise<void> {
  await openStart(page);
  await page.getByLabel('Dein Name').fill(name);
  await page.getByRole('button', { name: 'Allein gegen Bots' }).click();
  if (target) await page.getByLabel(`auf ${target} Punkte`).check();
  await page.getByRole('button', { name: 'Partie starten' }).click();
  await expect(prueftisch(page)).toBeVisible();
}

/** Zwei Tabs im selben Browser (nur dort sprechen sie über BroadcastChannel). */
export async function newTisch(context: BrowserContext): Promise<Tisch> {
  return { host: await context.newPage(), guest: await context.newPage() };
}

/** Gastgeber und Gast sitzen in der Lobby; der Gast hat einen Platz genommen. */
export async function seatedLobby(table: Tisch, query = E2E_QUERY): Promise<void> {
  const link = await hostOpens(table.host, 'Hanni', query);
  await guestJoins(table.guest, link, 'Sepp');
  await table.guest
    .getByRole('button', { name: /Platz \d ist frei – hier sitzen/ })
    .first()
    .click();
  await expect(table.host.getByRole('group', { name: /^Sepp/ })).toBeVisible();
}

export async function startGame(table: Tisch): Promise<void> {
  await table.host.getByRole('button', { name: 'Partie starten' }).click();
  await expect(prueftisch(table.host)).toBeVisible();
  await expect(prueftisch(table.guest)).toBeVisible();
}

/** Der Prüftisch einer Seite. */
export function prueftisch(page: Page) {
  return page.getByRole('main', { name: 'Prüftisch' });
}

/** Der Spielstand als Text, z. B. „Team A 3 : 2 (auf 15) Team B“. */
export async function score(page: Page): Promise<string> {
  return (await page.getByTestId('spielstand').innerText()).replace(/\s+/g, ' ').trim();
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
