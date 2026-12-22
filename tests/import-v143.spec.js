import { test, expect } from '@playwright/test';

// Made-up files. Only the column names follow the exports of the brokers.
const TR = ['datetime,date,account_type,category,type,asset_class,name,symbol,shares,price,amount,fee,tax,currency',
  '"2026-01-05T10:00:00Z","2026-01-05","DEFAULT","TRADING","BUY","STOCK","Muster AG","DE0007164600","10","100","-1000","-1","","EUR"',
  '"2026-02-05T10:00:00Z","2026-02-05","DEFAULT","TRADING","SELL","STOCK","Muster AG","DE0007164600","-4","150","600","-1","","EUR"',
  '"2026-02-06T10:00:00Z","2026-02-06","DEFAULT","TRADING","SELL","STOCK","Halb SE","DE0008404005","-3","110","330","","","EUR"',
  '"2026-02-07T10:00:00Z","2026-02-07","DEFAULT","CASH","CUSTOMER_INPAYMENT","","","","","","500","","","EUR"'].join('\n');
const SOLD = TR.split('\n').slice(0, 2).join('\n') + '\n"2026-02-05T10:00:00Z","2026-02-05","DEFAULT","TRADING","SELL","STOCK","Muster AG","DE0007164600","-10","150","1500","-1","","EUR"';
const ODD = 'Papier;Wieviel;Kostet;Heute\nMuster SE;5;100,00;120,00\nZweite AG;10;50,00;40,00';
const OWN = [{ id: 'own', name: 'Eigene AG', isin: 'DE0007164600', type: 'Stock', qty: 5, price: 100, value: 500, buyPrice: 80, buyCost: 400, gainEur: 100, gainPct: 25 }];
const DAY = 86400000;

async function open(page, { path = '/', own = false, extra = {} } = {}) {
  await page.route(/\/yf[12]\//, route => route.fulfill({ status: 503, body: '{}' }));
  await page.addInitScript(([rows, extra]) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'de', showTicker: false }));
    if (rows) { localStorage.setItem('port_v2', JSON.stringify(rows)); localStorage.setItem('port_synced', '22.12.2026'); }
    for (const [key, value] of Object.entries(extra)) localStorage.setItem(key, value);
  }, [own ? OWN : null, extra]);
  await page.goto(path);
}
const upload = (page, text, scope = '.s-import') => page.locator(`${scope} input[type=file]`).setInputFiles({ name: 'export.csv', mimeType: 'text/csv', buffer: Buffer.from(text) });
const stored = page => page.evaluate(() => JSON.parse(localStorage.getItem('port_v2')));

test('the Trade Republic transaction export becomes holdings, and what does not add up is named', async ({ page }) => {
  await open(page);
  await upload(page, TR);
  const dialog = page.getByRole('dialog', { name: 'Import prüfen' });
  const check = dialog.getByRole('region', { name: 'Das hat Celex gelesen' });
  await expect(check).toContainText('Trade Republic, Transaktionsliste');
  await expect(check).toContainText('05.01.2026 bis 07.02.2026');
  await expect(check).toContainText('alle Käufe minus alle Verkäufe');
  await expect(check.locator('.icheck__issues li')).toHaveText(['Halb SE: Käufe fehlen in der Datei']);
  // The export is known, so there are no columns to match.
  await expect(dialog.getByRole('button', { name: 'Spalten selbst zuordnen' })).toHaveCount(0);
  expect(await stored(page)).toBeNull();
  await dialog.getByRole('button', { name: 'Import bestätigen' }).click();
  await expect(page.locator('.s-overview__hero')).toBeVisible();
  expect(await stored(page)).toMatchObject([{ name: 'Muster AG', isin: 'DE0007164600', qty: 6, buyCost: 600 }]);
});

test('a file in which everything was sold explains itself and offers a way on', async ({ page }) => {
  await open(page);
  await upload(page, SOLD);
  const dialog = page.getByRole('dialog', { name: 'Import prüfen' });
  await expect(dialog).toContainText('Alles aus dieser Datei ist wieder verkauft');
  await expect(dialog.getByRole('button', { name: 'Import bestätigen' })).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Manuell erfassen' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await stored(page)).toBeNull();
});

test('unknown columns are matched once and read on their own the next time', async ({ page }) => {
  await open(page);
  await upload(page, ODD);
  const mapper = page.getByRole('dialog', { name: 'Spalten zuordnen' });
  const next = mapper.getByRole('button', { name: 'Weiter zur Vorschau' });
  await expect(mapper).toContainText('Es fehlt noch');
  await expect(next).toBeDisabled();
  const choose = (field, column) => mapper.getByRole('combobox', { name: field, exact: true }).selectOption(String(column));
  await choose('Name', 0);
  await choose('Stückzahl', 1);
  await choose('Kaufkurs je Stück', 2);
  await choose('Kurs je Stück', 3);
  await expect(mapper.getByRole('region', { name: 'So liest Celex die Datei' })).toContainText('Erkannte Positionen: 2');
  await next.click();
  const review = page.getByRole('dialog', { name: 'Import prüfen' });
  await expect(review).toContainText('Zweite AG');
  await review.getByRole('button', { name: 'Abbrechen' }).click();
  await expect(review).toHaveCount(0);

  await upload(page, ODD.replace('Zweite AG;10', 'Dritte AG;7'));
  await expect(page.getByRole('dialog', { name: 'Import prüfen' })).toContainText('Dritte AG');
  await expect(mapper).toHaveCount(0);
});

for (const width of [320, 390, 1280]) test(`the column mapper fits ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 800 });
  await open(page);
  await upload(page, ODD);
  const body = page.locator('.dialog__body');
  await expect(body).toBeVisible();
  expect(await body.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
});

test('privacy mode keeps example values out of the column mapper', async ({ page }) => {
  await open(page, { extra: { app_settings_v2: JSON.stringify({ lang: 'de', showTicker: false, privacyMode: true }) } });
  await upload(page, ODD);
  const option = page.getByRole('dialog', { name: 'Spalten zuordnen' }).getByRole('combobox', { name: 'Name', exact: true }).locator('option').nth(1);
  await expect(option).toHaveText('Papier');
});

test('an account statement is refused with a message that names the reason', async ({ page }) => {
  await open(page);
  await upload(page, 'Datum;Buchungsart;Text;Betrag;Saldo\n02.02.2026;Einzahlung;Muster;500,00;500,00\n03.02.2026;Dividende;Muster;5,00;505,00');
  const toast = page.locator('.cx-toast[role=alert]');
  await expect(toast).toContainText('keine Käufe mit Stückzahl');
  await toast.getByRole('button', { name: 'Spalten selbst zuordnen' }).click();
  await expect(page.getByRole('dialog', { name: 'Spalten zuordnen' }).getByRole('radio', { name: /Käufe und Verkäufe/ })).toBeChecked();
});

test('"Positionen hinzufügen" offers entry by hand, a file and the broker finder', async ({ page }) => {
  await open(page, { path: '/positionen', own: true });
  await page.getByRole('button', { name: 'Positionen hinzufügen', exact: true }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Positionen hinzufügen' });
  await expect(dialog.getByRole('heading', { level: 3 })).toHaveText(['Manuell eingeben', 'Datei liegt schon vor', 'Broker suchen']);
  await upload(page, TR, '.add-positions');
  const review = page.getByRole('dialog', { name: 'Import prüfen' });
  await expect(review).toContainText('Muster AG');
  await expect(dialog).toHaveCount(0);
  // Only the bookings are wanted: the journal is one press away.
  await review.getByRole('button', { name: 'Transaktionen öffnen' }).click();
  await expect(page).toHaveURL(/verlauf/);
  expect(await stored(page)).toMatchObject([{ name: 'Eigene AG', qty: 5 }]);
});

test('help pages lead to the import: on the start page without a portfolio, in a dialog with one', async ({ page, context }) => {
  await page.goto('/hilfe/trade-republic-depot-importieren/');
  await page.getByRole('link', { name: 'Celex zum Import öffnen' }).first().click();
  await expect(page.locator('.s-import-dock')).toBeFocused();
  await expect(page.locator('.s-import-dock__title')).toBeInViewport();
  await expect(page).toHaveURL(url => url.pathname === '/' && !url.hash);

  const own = await context.newPage();
  await open(own, { path: '/#import', own: true });
  await expect(own.getByRole('dialog', { name: 'Positionen hinzufügen' })).toBeVisible();
  await expect(own).toHaveURL(url => !url.hash);
});

test('on a phone the jump shows the ways in and never pulls back whoever goes on', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, { path: '/#import' });
  await expect(page.locator('.s-import-dock').getByRole('button', { name: 'Datei importieren', exact: true })).toBeInViewport({ ratio: 1 });
  await page.locator('.s-import-dock').getByRole('button', { name: 'Broker suchen', exact: true }).click();
  await page.locator('.ifind').getByRole('button', { name: 'Trade Republic', exact: true }).click();
  const detail = page.locator('.ifind__detail');
  await expect(detail).toBeInViewport();
  await page.waitForTimeout(1500);   // longer than the correction after the jump
  await expect(detail).toBeInViewport();
});

test('the overview asks for a backup, and stays quiet after one', async ({ page }) => {
  const since = Date.now() - 5 * DAY;
  await open(page, { own: true, extra: { celex_backup_reminder_v1: JSON.stringify({ since }) } });
  const reminder = page.getByRole('region', { name: 'Sichere dein Depot' });
  await expect(reminder).toContainText('Deine Daten liegen nur in diesem Browser');
  const download = page.waitForEvent('download');
  await reminder.getByRole('button', { name: 'Jetzt sichern' }).click();
  expect((await download).suggestedFilename()).toMatch(/^celex-complete-\d{4}-\d\d-\d\d\.json$/);
  await expect(reminder.getByText('Der Download läuft')).toBeFocused();
  await reminder.getByRole('button', { name: 'Verstanden' }).click();
  await expect(reminder).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.s-overview__hero')).toBeVisible();
  await expect(reminder).toHaveCount(0);
});

test('"Später erinnern" waits, a new portfolio and the demo are not asked', async ({ page, context }) => {
  await open(page, { own: true, extra: { celex_backup_export_started_v1: String(Date.now() - 40 * DAY) } });
  const reminder = page.getByRole('region', { name: 'Sichere dein Depot' });
  await expect(reminder).toContainText('Deine letzte Sicherung ist vom');
  await reminder.getByRole('button', { name: 'Später erinnern' }).click();
  await expect(reminder).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.s-overview__hero')).toBeVisible();
  await expect(reminder).toHaveCount(0);

  const demo = await context.newPage();
  await demo.goto('/demo');
  await expect(demo.locator('.s-overview__hero')).toBeVisible();
  await expect(demo.locator('.backup-reminder')).toHaveCount(0);
});

test('a portfolio imported today is not asked for a backup yet', async ({ page }) => {
  await open(page, { own: true });
  await expect(page.locator('.s-overview__hero')).toBeVisible();
  await expect(page.locator('.backup-reminder')).toHaveCount(0);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('celex_backup_reminder_v1')).since)).toBeGreaterThan(Date.now() - DAY);
});
