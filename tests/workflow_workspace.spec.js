import { test, expect } from '@playwright/test';
const holding = { name: 'Private Company', isin: 'US0378331005', qty: 10, price: 100, value: 1000, buyCost: 800, gainEur: 200, gainPct: 25, type: 'Stock' };
const tx = { id: 'd', date: '2026-01-02', type: 'deposit', amount: 100, fee: 0, isin: '', quantity: 0, currency: 'EUR' };
async function seed(page) {
  await page.route('**/yf*/**', r => r.fulfill({ status: 503, body: '{}' }));
  await page.addInitScript(({ holding, tx }) => {
    if (!localStorage.getItem('app_settings_v2')) { localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', refreshInterval: 0, showTicker: false })); localStorage.setItem('port_v2', JSON.stringify([holding])); localStorage.setItem('celex_workspace_v1:personal:transactions', JSON.stringify([tx])); }
  }, { holding, tx });
}
test('broker profile maps German CSV, saves for matching headers and stages confirmation', async ({ page }) => {
  await seed(page); await page.goto('/verlauf');
  await page.getByRole('tab', { name: 'Transactions', exact: true }).click();
  const file = { name: 'broker.csv', mimeType: 'text/csv', buffer: Buffer.from('Referenz;Datum;Art;ISIN;Stückzahl;Betrag;Gebühren;Währung\na;02.01.2026;Kauf;US0378331005;2;-100,00;1,00;EUR') };
  await page.getByLabel('Import transaction CSV', { exact: true }).setInputFiles(file);
  await page.getByLabel('Number format').selectOption('de'); await page.getByLabel('Date format').selectOption('de');
  await page.getByRole('button', { name: 'Save profile & preview' }).click();
  await expect(page.getByText('Review 1 entries;', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Confirm import', exact: true }).click();
  await page.reload(); await page.getByLabel('Import transaction CSV', { exact: true }).setInputFiles(file);
  await expect(page.getByLabel('Number format')).toHaveValue('de'); await expect(page.getByLabel('Date format')).toHaveValue('de');
});
test('creating and switching portfolios preserves separate journals and transaction ledgers', async ({ page }) => {
  await seed(page); await page.goto('/verlauf');
  const firstJournal = await page.evaluate(() => localStorage.getItem('celex_journal_v1'));
  await page.getByText('Portfolios & combined overview', { exact: true }).click();
  await page.getByLabel('Portfolio name', { exact: true }).fill('Second broker'); await page.getByRole('button', { name: 'Create portfolio' }).click();
  await expect(page.getByLabel('Active portfolio')).not.toHaveValue('default');
  await expect(page.locator('.s-import')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('celex_workspace_v1:personal:transactions'))).toBeNull();
  await page.getByLabel('Active portfolio').selectOption('default');
  await expect(page.locator('.contextbar')).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('celex_workspace_v1:personal:transactions')))).toHaveLength(1);
  expect(await page.evaluate(() => localStorage.getItem('celex_journal_v1'))).toBe(firstJournal);
});
test('full backup export includes all financial data; restore requires review and restores preferences', async ({ page }) => {
  await seed(page); await page.goto('/verlauf');
  await page.getByRole('tab', { name: 'Report & backup' }).click();
  const downloadPromise = page.waitForEvent('download'); await page.getByRole('button', { name: 'Export everything' }).click();
  const download = await downloadPromise; expect(download.suggestedFilename()).toContain('celex-complete');
  const backup = await page.evaluate(() => ({ format: 'celex-complete', version: 1, active: 'restored', accounts: [{ id: 'restored', name: 'Restored account', data: { port_v2: localStorage.getItem('port_v2'), 'celex_workspace_v1:personal:transactions': localStorage.getItem('celex_workspace_v1:personal:transactions'), 'celex_workspace_v1:personal:allocation.targets': JSON.stringify({ asset_stock: 50, asset_etf: 50, asset_crypto: 0 }) } }], settings: { lang: 'en', refreshInterval: 0, showTicker: false, density: 'compact' } }));
  await page.getByLabel('Import complete backup', { exact: true }).setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) });
  await expect(page.getByText('Validated backup with 1 portfolios.', { exact: false })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('celex_accounts_v1'))).toBeNull();
  await page.getByRole('button', { name: 'Restore backup', exact: true }).click();
  await expect(page.getByLabel('Active portfolio')).toHaveValue('restored');
  await expect(page.locator('html')).toHaveAttribute('data-density', 'compact');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('celex_workspace_v1:personal:transactions')))).toHaveLength(1);
});
test('cash account reconciles deposits and fees and updates combined assets', async ({ page }) => {
  await seed(page); await page.goto('/verlauf');
  await page.getByRole('tab', { name: 'Planning', exact: true }).click();
  const panel = page.getByRole('heading', { name: 'Cash account', exact: true }).locator('../..');
  await panel.getByLabel('Balance date (UTC)').fill('2026-01-01'); await panel.getByLabel('Opening balance (EUR)').fill('200');
  await panel.getByRole('button', { name: 'Save cash balance' }).click();
  await expect(panel.locator('.cx-panel__head [data-private]')).toContainText('300');
  await expect(panel.locator('.analysis-stats')).toContainText('€1,300.00');
  await page.reload(); await expect(page.getByLabel('Opening balance (EUR)')).toHaveValue('200');
});
test('fee filters and data quality warnings reflect actual ledger records', async ({ page }) => {
  await seed(page);
  await page.addInitScript(() => localStorage.setItem('celex_workspace_v1:personal:transactions', JSON.stringify([{ id: 'a', date: '2026-01-02', type: 'buy', isin: 'US0378331005', quantity: 1, amount: 100, fee: 2, currency: 'EUR' }, { id: 'b', date: '2026-01-02', type: 'buy', isin: 'US0378331005', quantity: 1, amount: 100, fee: 2, currency: 'EUR' }])));
  await page.goto('/verlauf');
  await page.getByRole('tab', { name: 'Analysis', exact: true }).click();
  await expect(page.getByText('Possible duplicate transaction:', { exact: false })).toBeVisible();
  const panel = page.getByRole('heading', { name: 'Fee analysis' }).locator('../..');
  await expect(panel.locator('.cx-panel__head [data-private]')).toContainText('4');
  await panel.getByLabel('From', { exact: true }).fill('2026-01-03');
  await expect(panel.locator('.cx-panel__head [data-private]')).toContainText('0');
});
test('invalid backup does not mutate a portfolio', async ({ page }) => {
  await seed(page); await page.goto('/verlauf');
  await page.getByRole('tab', { name: 'Report & backup' }).click();
  const before = await page.evaluate(() => localStorage.getItem('port_v2'));
  await page.getByLabel('Import complete backup', { exact: true }).setInputFiles({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{"format":"celex-complete","version":99}') });
  await expect(page.getByRole('alert').filter({ hasText: 'Backup could not be read' })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('port_v2'))).toBe(before);
});
test('a delayed CSV read cannot import into a newly selected portfolio', async ({ page }) => {
  await seed(page);
  await page.addInitScript(() => {
    localStorage.setItem('celex_accounts_v1', JSON.stringify({ active: 'default', accounts: [{ id: 'default', name: 'First', data: {} }, { id: 'second', name: 'Second', data: {} }] }));
    const Original = window.FileReader;
    window.FileReader = class extends Original { readAsArrayBuffer(...args) { window.finishOldRead = () => super.readAsArrayBuffer(...args); } };
  });
  await page.goto('/verlauf');
  await page.getByRole('button', { name: 'Guide', exact: true }).first().click();
  await page.locator('.drawer input[type=file]').setInputFiles({ name: 'positions.csv', mimeType: 'text/csv', buffer: Buffer.from('Bezeichnung;ISIN;Bestand;Einstandskurs;Einstandswert;Kurs;Wert\nWrong account;A;1;10,00;10,00;10,00;10,00') });
  await page.keyboard.press('Escape');
  await page.getByLabel('Active portfolio').selectOption('second');
  await page.evaluate(() => window.finishOldRead());
  await expect(page.locator('.s-import')).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Review import' })).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('port_v2'))).toBeNull();
});
for (const lang of ['de', 'en', 'zh']) test('mobile financial workspace stays localized and fits: ' + lang, async ({ page }) => {
  await seed(page); await page.addInitScript(lang => { const settings = JSON.parse(localStorage.getItem('app_settings_v2')); settings.lang = lang; localStorage.setItem('app_settings_v2', JSON.stringify(settings)); }, lang);
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/verlauf');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.locator('body')).not.toContainText('backup_title');
  await expect(page.locator('body')).not.toContainText('cash_title');
});
