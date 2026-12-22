import { test, expect } from '@playwright/test';
const holding = { name: 'Private Company', isin: 'US0378331005', qty: 10, price: 100, value: 1000, buyCost: 800, gainEur: 200, gainPct: 25, type: 'Stock' };
const csv = 'Bezeichnung;ISIN;Bestand;Einstandskurs;Einstandswert;Kurs;Wert\nNew Company;US5949181045;2;50,00;100,00;60,00;120,00';
const tx = 'id,date,type,isin,quantity,amount,fee,currency\na,2026-01-02,deposit,,0,100,0,EUR\nb,2026-01-03,buy,US0378331005,1,100,1,EUR';
async function seed(page, privacy = false) {
  await page.route('**/yf*/**', r => r.fulfill({ status: 503, body: '{}' }));
  await page.addInitScript(({ holding, privacy }) => {
    if (!localStorage.getItem('app_settings_v2')) localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', refreshInterval: 0, showTicker: false, privacyMode: privacy }));
    if (!localStorage.getItem('port_v2')) localStorage.setItem('port_v2', JSON.stringify([holding]));
  }, { holding, privacy });
}
async function importPortfolio(page) {
  await page.getByRole('button', { name: 'Guide', exact: true }).first().click();
  await page.locator('.drawer input[type=file]').setInputFiles({ name: 'new.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
}
test('portfolio preview cancels safely, corrects values and restores journal along with holdings', async ({ page }) => {
  await seed(page); await page.goto('/');
  // The app renders once its language chunk is in (v119), which can land just
  // after `load`; read the state it starts from only once it has written it.
  await expect.poll(() => page.evaluate(() => localStorage.getItem('celex_journal_v1'))).not.toBeNull();
  const original = await page.evaluate(() => localStorage.getItem('port_v2'));
  const originalJournal = await page.evaluate(() => JSON.parse(localStorage.getItem('celex_journal_v1')));
  await importPortfolio(page);
  const dialog = page.getByRole('dialog', { name: 'Review import' });
  await expect(dialog).toContainText('Removed');
  expect(await page.evaluate(() => localStorage.getItem('port_v2'))).toBe(original);
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await importPortfolio(page);
  await dialog.getByText('Correct values', { exact: true }).click();
  await dialog.getByLabel('Quantity', { exact: true }).fill('3');
  await dialog.getByRole('button', { name: 'Confirm import' }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('port_v2'))[0].value)).toBe(180);
  await page.getByRole('button', { name: 'Settings', exact: true }).first().click();
  await page.getByRole('button', { name: 'Restore', exact: true }).click();
  await page.locator('section[aria-labelledby="restore-confirm-title"]').getByRole('button').last().click();
  expect(await page.evaluate(() => localStorage.getItem('port_v2'))).toBe(original);
  const restored = await page.evaluate(() => JSON.parse(localStorage.getItem('celex_journal_v1')));
  expect(restored).toEqual(originalJournal);
});
test('import initiated in demo compares against the personal portfolio it would replace', async ({ page }) => {
  await seed(page); await page.goto('/demo');
  await importPortfolio(page);
  const dialog = page.getByRole('dialog', { name: 'Review import' });
  await expect(dialog).toContainText('Private Company');
  await expect(dialog).toContainText('Removed');
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('port_v2'))[0].name)).toBe('Private Company');
  expect(page.url()).toContain('/demo');
});
test('transaction preview deduplicates references and transfers only external flows', async ({ page }) => {
  await seed(page); await page.goto('/verlauf');
  await page.getByRole('tab', { name: 'Transactions', exact: true }).click();
  const input = page.getByLabel('Import transaction CSV', { exact: true });
  await input.setInputFiles({ name: 'tx.csv', mimeType: 'text/csv', buffer: Buffer.from(tx) });
  await expect(page.getByText('Review 2 entries;', { exact: false })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('celex_workspace_v1:personal:transactions'))).toBeNull();
  await page.getByRole('button', { name: 'Confirm import', exact: true }).click();
  await input.setInputFiles({ name: 'tx.csv', mimeType: 'text/csv', buffer: Buffer.from(tx) });
  await page.getByRole('button', { name: 'Confirm import', exact: true }).click();
  await page.getByRole('button', { name: 'Transfer flows to journal' }).click();
  const state = await page.evaluate(() => ({ rows: JSON.parse(localStorage.getItem('celex_workspace_v1:personal:transactions')), journal: JSON.parse(localStorage.getItem('celex_journal_v1')) }));
  expect(state.rows).toHaveLength(2); expect(state.journal.events).toHaveLength(1); expect(state.journal.events[0].type).toBe('deposit'); expect(state.journal.flowsConfirmed).toBe(false);
});
test('invalid transaction import preserves existing ledger', async ({ page }) => {
  await seed(page); await page.goto('/verlauf');
  await page.getByRole('tab', { name: 'Transactions', exact: true }).click();
  await page.getByLabel('Import transaction CSV', { exact: true }).setInputFiles({ name: 'bad.csv', mimeType: 'text/csv', buffer: Buffer.from(tx.replace('EUR', 'USD')) });
  await expect(page.getByRole('status').filter({ hasText: 'Invalid transaction format' })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('celex_workspace_v1:personal:transactions'))).toBeNull();
});
test('constituent import reveals overlap and rejects excessive weights', async ({ page }) => {
  await seed(page); await page.goto('/allokation');
  await page.getByText('Risk and rebalancing details', { exact: true }).click();
  await page.getByText('Manage fund constituents', { exact: true }).click();
  const input = page.getByLabel('Import constituents');
  await input.setInputFiles({ name: 'parts.csv', mimeType: 'text/csv', buffer: Buffer.from('fund,isin,weight,date\nUS0378331005,A,101,2026-01-02') });
  await expect(page.getByRole('alert').filter({ hasText: 'Invalid list' })).toContainText('at most 100% per fund');
  await input.setInputFiles({ name: 'parts.csv', mimeType: 'text/csv', buffer: Buffer.from('fund,isin,weight,date\nUS0378331005,A,10,2026-01-02') });
  await expect(page.getByRole('heading', { name: 'Concentration & overlap' }).locator('..')).toContainText('Coverage 10.0%');
});
test('PDF report anonymizes names, respects privacy and provides a printable artifact', async ({ page }) => {
  await seed(page, true); await page.goto('/verlauf');
  await page.getByRole('tab', { name: 'Report & backup' }).click();
  await page.getByRole('button', { name: 'Prepare PDF report' }).click();
  const dialog = page.getByRole('dialog', { name: 'Portfolio report' });
  await expect(dialog).toContainText('Position 1'); await expect(dialog).not.toContainText('Private Company');
  await expect(dialog.locator('[data-private]').first()).toHaveText('••••');
  await page.evaluate(() => { window.print = () => { window.__printed = document.documentElement.classList.contains('printing-report'); }; });
  await dialog.getByRole('button', { name: 'Print / save as PDF' }).click();
  expect(await page.evaluate(() => window.__printed)).toBe(true);
  await page.evaluate(() => document.documentElement.classList.add('printing-report'));
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.celex-print-report')).toBeVisible();
  const pdf = await page.pdf({ format: 'A4', printBackground: true }); expect(pdf.length).toBeGreaterThan(3000);
});
test('local notice thresholds persist and mobile views fit', async ({ page }) => {
  await seed(page); await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/');
  await expect(page.getByText('1 positions have failed', { exact: false })).toBeVisible();
  await page.getByText('Set thresholds', { exact: true }).click();
  await page.getByLabel('Maximum quote fetch age (hours)').fill('48');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('celex_workspace_v1:personal:notices.age')))).toBe(48);
  for (const path of ['/verlauf', '/allokation']) { await page.goto(path); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); }
});

test('import review says how an ambiguous number format was read', async ({ page }) => {
  await seed(page); await page.goto('/');
  await page.getByRole('button', { name: 'Guide', exact: true }).first().click();
  const ambiguous = 'Bezeichnung;ISIN;Bestand;Kurs;Wert\nNew Company;US5949181045;1.500;80;120000';
  await page.locator('.drawer input[type=file]').setInputFiles({ name: 'new.csv', mimeType: 'text/csv', buffer: Buffer.from(ambiguous) });
  const dialog = page.getByRole('dialog', { name: 'Review import' });
  await expect(dialog.getByRole('note')).toHaveText(/Values like 1\.500 were read as 1500\./);
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await importPortfolio(page);
  await expect(dialog.getByRole('note')).toHaveCount(0);   // "50,00" settles it
});
