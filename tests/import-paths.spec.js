import { test, expect } from '@playwright/test';

// Synthetic files only. No real portfolio data.
const GOOD = 'Bezeichnung;ISIN;Bestand;Einstandskurs;Einstandswert;Kurs;Wert\nApple;US0378331005;10;100,00;1000,00;150,00;1500,00\nSAP SE;DE0007164600;5;120,00;600,00;175,50;877,50\nSumme;;;;;;2377,50';
const BOOKINGS = 'Datum;Typ;Betrag;Beschreibung\n2026-01-02;Kauf;-1000;Test';
const GARBAGE = 'nur ein Satz ohne Tabelle';

async function open(page, lang = 'de') {
  await page.addInitScript(l => localStorage.setItem('app_settings_v2', JSON.stringify({ lang: l, showTicker: false })), lang);
  await page.goto('/');
  await page.locator('.s-import-dock').scrollIntoViewIfNeeded();
}
const dock = page => page.locator('.s-import-dock');

for (const [lang, find, file, manual] of [
  ['de', 'Broker suchen', 'Datei liegt schon vor', 'Manuell eingeben'],
  ['en', 'Find your broker', 'I already have a file', 'Enter by hand'],
]) {
  test(`import dock offers the three ways in: ${lang}`, async ({ page }) => {
    await open(page, lang);
    for (const name of [find, file, manual]) await expect(dock(page).getByRole('heading', { name, level: 3 })).toBeVisible();
    await expect(dock(page).locator('.ifind')).toHaveCount(0); // no mandatory wizard, finder opens on request
  });
}

test('broker finder keeps Trade Republic receipt PDF, bookings and positions apart', async ({ page }) => {
  await open(page);
  await dock(page).getByRole('button', { name: 'Broker suchen', exact: true }).click();
  await dock(page).getByRole('button', { name: 'Trade Republic', exact: true }).click();
  const detail = dock(page).getByRole('group', { name: 'Trade Republic' });
  await expect(detail).toBeFocused();
  const rows = detail.locator('.ifind__files > li');
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(0)).toContainText('Positionsliste');
  await expect(rows.nth(0)).toContainText('Nicht lesbar');
  await expect(rows.nth(1)).toContainText('Transaktionsliste');
  await expect(rows.nth(1)).toContainText('Wird berechnet');
  await expect(rows.nth(1)).toContainText('nicht mit echten Kontodaten');
  await expect(rows.nth(2)).toContainText('Kaufbeleg');
  await expect(rows.nth(2)).toContainText('Eingeschränkt');
  await expect(detail.getByRole('button', { name: 'Vorlage herunterladen' })).toBeVisible();
});

test('broker finder: confirmed, unverified, search and no match', async ({ page }) => {
  await open(page);
  await dock(page).getByRole('button', { name: 'Broker suchen', exact: true }).click();
  await dock(page).getByLabel('Broker', { exact: true }).fill('interactive');
  await dock(page).getByRole('button', { name: /Interactive Brokers/ }).click();
  await expect(dock(page).locator('.ifind__files > li').first()).toContainText('Bestätigt lesbar');
  await dock(page).getByLabel('Broker', { exact: true }).fill('comdirect');
  await dock(page).getByRole('button', { name: 'Comdirect' }).click();
  await expect(dock(page).locator('.ifind__files > li').first()).toContainText('Ungeprüft');
  await dock(page).getByLabel('Broker', { exact: true }).fill('zzzz');
  await expect(dock(page).locator('.ifind__none')).toBeVisible();
});

test('invalid files: booking list and plain text get a clear message and change nothing', async ({ page }) => {
  await open(page);
  const input = page.locator('.s-import input[type=file]');
  await input.setInputFiles({ name: 'bookings.csv', mimeType: 'text/csv', buffer: Buffer.from(BOOKINGS) });
  await expect(page.locator('.cx-toast[role=alert]')).toContainText('Buchungsliste');
  await page.getByRole('button', { name: /Schließen|Dismiss|Ausblenden/i }).first().click().catch(() => {});
  await input.setInputFiles({ name: 'garbage.csv', mimeType: 'text/csv', buffer: Buffer.from(GARBAGE) });
  await expect(page.locator('.cx-toast[role=alert]')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('port_v2'))).toBeNull();
});

test('review says what was read, what looks wrong and what confirming does', async ({ page }) => {
  await open(page);
  await page.locator('.s-import input[type=file]').setInputFiles({ name: 'p.csv', mimeType: 'text/csv', buffer: Buffer.from(GOOD) });
  const dialog = page.getByRole('dialog', { name: 'Import prüfen' });
  const check = dialog.getByRole('region', { name: 'Das hat Celex gelesen' });
  await expect(check).toContainText('Positionsliste');
  await expect(check).toContainText('Erkannte Positionen2');
  await expect(check).toContainText('1 von 3 Zeilen');   // the totals row is no position
  await expect(check).toContainText('meist Summen');
  await expect(check).toContainText('Erster Import');
  expect(await page.evaluate(() => localStorage.getItem('port_v2'))).toBeNull(); // nothing saved before confirming
  await dialog.getByRole('button', { name: 'Import bestätigen' }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('port_v2')).length)).toBe(2);
});

test('second import shows the replace effect and keeps old data until confirmed', async ({ page }) => {
  await open(page);
  await page.locator('.s-import input[type=file]').setInputFiles({ name: 'p.csv', mimeType: 'text/csv', buffer: Buffer.from(GOOD) });
  await page.getByRole('dialog', { name: 'Import prüfen' }).getByRole('button', { name: 'Import bestätigen' }).click();
  await expect(page.locator('.s-overview__hero')).toBeVisible();
  await page.getByRole('button', { name: 'Anleitung', exact: true }).first().click();
  await page.locator('.drawer input[type=file]').setInputFiles({ name: 'n.csv', mimeType: 'text/csv', buffer: Buffer.from('Bezeichnung;ISIN;Bestand;Einstandskurs;Einstandswert;Kurs;Wert\nApple;US0378331005;12;100,00;1200,00;150,00;1800,00') });
  const check = page.getByRole('dialog', { name: 'Import prüfen' }).getByRole('region', { name: 'Das hat Celex gelesen' });
  await expect(check).toContainText('Ersetzen: Dein bisheriger Bestand (2 Positionen)');
  await expect(check).toContainText('Davon fallen 1 weg');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('port_v2')).length)).toBe(2);
});

for (const [w, h] of [[360, 740], [390, 844]]) {
  test(`import dock and finder fit ${w}px without sideways scroll and are keyboard reachable`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await open(page);
    await dock(page).getByRole('button', { name: 'Broker suchen', exact: true }).click();
    await dock(page).locator('.ifind').getByRole('button', { name: 'Scalable Capital', exact: true }).click();
    const over = await page.evaluate(() => { const d = document.querySelector('.s-import-dock'); return d.scrollWidth - d.clientWidth; });
    expect(over).toBeLessThanOrEqual(0);
    for (const b of await dock(page).locator('button').all()) {
      if (await b.isVisible()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(36);
    }
    await dock(page).getByRole('button', { name: 'Datei importieren', exact: true }).focus();
    await expect(dock(page).getByRole('button', { name: 'Datei importieren', exact: true })).toBeFocused();
  });
}

test('broker search focuses visibly, removes stale details and offers a real fallback', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  const scope = dock(page);
  const toggle = scope.getByRole('button', { name: 'Broker suchen', exact: true });
  await toggle.focus();
  await page.keyboard.press('Enter');
  const search = scope.getByRole('searchbox', { name: 'Broker', exact: true });
  await expect(search).toBeFocused();
  await expect(search).toBeInViewport();
  const id = await toggle.getAttribute('aria-controls');
  await expect(scope.getByRole('region', { name: 'Welchen Broker nutzt du?' })).toHaveAttribute('id', id);

  await search.fill('interactive');
  await search.press('Enter');
  await expect(scope.locator('.ifind__detail')).toBeFocused();
  await search.fill('nicht-vorhandener-testbroker');
  await expect(scope.locator('.ifind__detail')).toHaveCount(0);
  const download = page.waitForEvent('download');
  await scope.getByRole('button', { name: 'Vorlage herunterladen' }).click();
  expect((await download).suggestedFilename()).toBe('celex-vorlage-generic-de.csv');
  await expect(scope.getByRole('button', { name: 'Stattdessen manuell eintragen' })).toBeVisible();

  await search.focus();
  await search.press('Escape');
  await expect(search).toHaveCount(0);
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  expect(await page.evaluate(() => localStorage.getItem('port_v2'))).toBeNull();
});

test('Chinese broker names remain searchable after normalization', async ({ page }) => {
  await open(page, 'zh');
  const scope = dock(page);
  await scope.getByRole('button', { name: '查找券商', exact: true }).click();
  const search = scope.getByRole('searchbox');
  for (const [query, name] of [['富途', /富途/], ['老虎证券', /老虎证券/]]) {
    await search.fill(query);
    const results = scope.locator('.ifind__chip');
    await expect(results).toHaveCount(1);
    await expect(results.first()).toHaveText(name);
  }
  await search.fill('。。。');
  await expect(scope.locator('.ifind__chip')).toHaveCount(0);
});
