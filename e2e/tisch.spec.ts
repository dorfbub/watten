import { type Page, expect, test } from '@playwright/test';
import {
  E2E_QUERY,
  actTisch,
  collectErrors,
  hostOpens,
  newTisch,
  openStart,
  playTischRound,
  seatedLobby,
  startGame,
  startSolo,
  tisch,
  tischRoundOver,
  tischScore,
} from './helpers';

/**
 * Abnahme W8: der Watten-Tisch, übernommen vom Schafkopf-Tisch. Die Gastgeberin (Hanni) sitzt auf
 * Platz 1, der Gast (Sepp) auf Platz 2 – die beiden spielen gegeneinander, Partner sind Bots.
 */

test('Startseite und Tisch laufen ohne Konsolenfehler', async ({ context }) => {
  const table = await newTisch(context);
  const errors = [...collectErrors(table.host), ...collectErrors(table.guest)];
  await openStart(table.host);
  await seatedLobby(table);
  await startGame(table);
  expect(errors).toEqual([]);
});

test('Zwei Tabs: eine ganze Partie bis zum Ende, beide sehen denselben Stand', async ({
  context,
}) => {
  test.setTimeout(170_000);
  const table = await newTisch(context);
  const errors = [...collectErrors(table.host), ...collectErrors(table.guest)];
  await seatedLobby(table);
  await table.host.getByLabel('auf 11 Punkte').check();
  await expect(table.guest.locator('dt', { hasText: 'Spielziel' }).locator('+ dd')).toHaveText(
    'auf 11 Punkte',
  );
  await startGame(table);

  const won = (page: Page) => page.getByText(/gewinnt die Partie \d+ : \d+!/);
  const deadline = Date.now() + 150_000;
  let rounds = 0;
  for (;;) {
    if (Date.now() > deadline)
      throw new Error(`Partie nicht fertig: ${await tischScore(table.host)}`);
    await playTischRound([table.host, table.guest]);
    rounds++;
    expect(await tischScore(table.guest)).toBe(await tischScore(table.host));
    if (await won(table.host).isVisible()) break;
    await expect(table.guest.getByText('Der Gastgeber gibt die nächste Runde.')).toBeVisible();
    await table.host.getByRole('button', { name: 'Nächste Runde' }).click();
  }
  expect(rounds).toBeGreaterThan(1);
  await expect(won(table.guest)).toBeVisible();
  // Nach der Runde kennen alle Schlag und Trumpf, und der Verlauf zeigt die Stiche.
  await expect(table.guest.getByText(/^Schlag war .+, Trumpf .+\.$/)).toBeVisible();
  await table.guest.getByText('So wurde gespielt').click();
  const tricks = table.guest.getByRole('listitem', {
    name: /^Stich \d: .* spielt aus, .* sticht$/,
  });
  expect(await tricks.count()).toBeGreaterThanOrEqual(1);

  // Neue Partie: wieder 0 : 0, die erste steht in der Strichliste.
  await table.host.getByRole('button', { name: 'Neue Partie' }).click();
  await expect(table.guest.getByTestId('spielstand-leiste')).toHaveText(/A\s*0\s*:\s*Team B\s*0/);
  await table.guest.getByRole('button', { name: 'Strichliste' }).click();
  await expect(
    table.guest.getByText(/^1\. Partie: \d+ : \d+ für Team [AB], \d+ Runden$/),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test('Bieten: der Gast bietet, die Gastgeberin wird gefragt und hält', async ({ context }) => {
  const table = await newTisch(context);
  await seatedLobby(table);
  await startGame(table);
  const bieten = table.guest.getByRole('button', { name: /^Bieten: die Runde zählt dann 3$/ });
  // Spielen, bis Sepp bieten darf (nach der Ansage, solange niemand gefragt ist).
  const deadline = Date.now() + 30_000;
  while (!(await bieten.isVisible())) {
    if (Date.now() > deadline) throw new Error('Bieten wurde nie möglich');
    if (await tischRoundOver(table.host)) {
      await table.host.getByRole('button', { name: 'Nächste Runde' }).click();
      continue;
    }
    // Beide spielen mit (Sepp sagt womöglich den Schlag an), bieten aber nicht von selbst.
    const moved = [await actTisch(table.host), await actTisch(table.guest)];
    if (!moved.some(Boolean)) await table.host.waitForTimeout(50);
  }
  await bieten.click();
  // Alle sehen die Frage; Knöpfe hat nur die Gastgeberin (ihr Bot-Partner wartet auf sie).
  const frage = table.host.getByRole('dialog', { name: /^Sepp bietet: die Runde zählt jetzt 3$/ });
  await expect(frage).toBeVisible();
  await expect(table.guest.getByRole('dialog', { name: /^Sepp bietet/ })).toBeVisible();
  await expect(
    table.guest.getByRole('dialog', { name: /^Sepp bietet/ }).getByRole('button'),
  ).toHaveCount(0);
  await table.host.waitForTimeout(500);
  await expect(frage).toBeVisible();
  await frage.getByRole('button', { name: 'Halten', exact: true }).click();
  await expect(table.guest.locator('.tisch-leiste')).toContainText('zählt 3');
  await expect(table.host.locator('.tisch-leiste')).toContainText('zählt 3');
});

test('Blindwatten: wer nicht ansagt, hält die Karten verdeckt und sieht Schlag und Trumpf nicht', async ({
  page,
}) => {
  // Der erste Geber kommt aus dem Seed; probieren, bis Hanni keine Ansagerin ist. Die Bots
  // überlegen lange, damit die Ansage auch auf einem langsamen CI-Runner nicht schon vorbei ist.
  for (let seed = 1; seed < 12; seed++) {
    await startSolo(
      page,
      'Hanni',
      undefined,
      `${E2E_QUERY.replace('botDelay=0', 'botDelay=2000')}&seed=${seed}`,
    );
    const hidden = page.getByRole('group', { name: 'Deine Karten, noch verdeckt' });
    const open = page.getByRole('group', { name: 'Deine Karten', exact: true });
    // Erst warten, bis die Hand da ist – verdeckt (blind) oder offen (Ansagerin).
    await expect(hidden.or(open)).toBeVisible();
    if (await hidden.isVisible()) {
      await expect(page.locator('.eigen .marke')).toHaveCount(0); // keine Ansagerin
      // Nach der Ansage dreht sich die Hand um – Schlag und Trumpf bleiben geheim.
      await expect(page.getByRole('group', { name: 'Deine Karten', exact: true })).toBeVisible({
        timeout: 20_000,
      });
      await expect(page.locator('.tisch-leiste__status')).toHaveText(
        'Schlag und Trumpf sind geheim',
      );
      await expect(page.locator('.hand__marke')).toHaveCount(0);
      return;
    }
    await page.getByRole('button', { name: 'Verlassen' }).click();
    const confirm = page.getByRole('button', { name: 'Tisch verlassen' });
    if (await confirm.isVisible()) await confirm.click();
  }
  throw new Error('Hanni war immer Ansagerin');
});

test('Der Gastgeber lädt mitten in der Runde neu und es geht weiter', async ({ context }) => {
  const table = await newTisch(context);
  await seatedLobby(table);
  await startGame(table);
  const trick = table.host.getByRole('group', { name: 'Stich', exact: true }).getByRole('img');
  const deadline = Date.now() + 30_000;
  while ((await trick.count()) === 0) {
    if (Date.now() > deadline) throw new Error('Keine Karte im Stich');
    if (!(await actTisch(table.host)) && !(await actTisch(table.guest)))
      await table.host.waitForTimeout(50);
  }
  const before = await tischScore(table.host);
  await table.host.reload();
  await expect(tisch(table.host)).toBeVisible();
  expect(await tischScore(table.host)).toBe(before);
  await playTischRound([table.host, table.guest]);
  expect(await tischScore(table.guest)).toBe(await tischScore(table.host));
});

test('Schließt der Gast den Tab, übernimmt nach der Frist ein Bot', async ({ context }) => {
  const table = await newTisch(context);
  await seatedLobby(table);
  await startGame(table);
  await table.guest.close();
  await expect(table.host.getByRole('group', { name: /^Sepp.*getrennt/ })).toBeVisible();
  await expect(table.host.getByRole('group', { name: /^Sepp.*Bot vertritt/ })).toBeVisible();
  // Der Bot spielt für Sepp mit: Die Gastgeberin allein bringt die Runde zu Ende.
  await playTischRound([table.host]);
});

test('Lobby: Platz wechseln und Spielziel ändern sieht der Gast; Plätze zeigen die Teams', async ({
  context,
}) => {
  const table = await newTisch(context);
  await seatedLobby(table);
  const target = table.guest.locator('dt', { hasText: 'Spielziel' }).locator('+ dd');
  await expect(target).toHaveText('auf 15 Punkte');
  await table.host.getByLabel('auf 18 Punkte').check();
  await expect(target).toHaveText('auf 18 Punkte');
  await expect(table.guest.getByRole('group', { name: /^Hanni/ })).toContainText('Team A');
  await expect(table.guest.getByRole('group', { name: /^Sepp/ })).toContainText('Team B');

  const free = table.guest.getByRole('button', { name: /ist frei – hier sitzen/ });
  const before = await free.evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
  await table.host
    .getByRole('button', { name: /Sepp einen Platz im Uhrzeigersinn weiter/ })
    .click();
  await expect
    .poll(async () => free.evaluateAll((els) => els.map((e) => e.getAttribute('aria-label'))))
    .not.toEqual(before);
  // Im Uhrzeigersinn weiter: von Platz 2 auf Platz 3, also zu Hannis Team.
  await expect(table.guest.getByRole('group', { name: /^Sepp/ })).toContainText('Team A');
});

test('Bots heißen Saller Wolfe, Lengschwendtner Sepp und Ziegler Fritz', async ({ page }) => {
  await startSolo(page);
  for (const name of ['Saller Wolfe', 'Lengschwendtner Sepp', 'Ziegler Fritz']) {
    await expect(page.getByRole('group', { name: new RegExp(`^${name} \\(Bot\\)`) })).toBeVisible();
  }
});

test('Tisch-Code: Eingabe in Großbuchstaben mit Bindestrichen klappt, alter Link zeigt eine Meldung', async ({
  context,
}) => {
  const table = await newTisch(context);
  const link = await hostOpens(table.host, 'Hanni');
  const code = link.split('#tisch=')[1]!;
  expect(code).toMatch(/^[a-z2-9]{10}$/);
  await expect(table.host.locator('.code--large')).toContainText(
    `${code.slice(0, 4)}-${code.slice(4, 8)}-${code.slice(8)}`,
  );

  await openStart(table.guest);
  await table.guest.getByLabel('Dein Name').fill('Sepp');
  await table.guest
    .getByLabel('Tisch-Code')
    .fill(` ${code.slice(0, 4).toUpperCase()}-${code.slice(4, 8)} ${code.slice(8)} `);
  await table.guest.getByRole('button', { name: 'Beitreten' }).click();
  await expect(table.guest.getByRole('heading', { name: /^Tisch / })).toBeVisible();

  const old = await context.newPage();
  await old.goto(`/?${E2E_QUERY}#tisch=k7m2xp`);
  await expect(old.getByRole('alert')).toContainText('veraltet');
});
