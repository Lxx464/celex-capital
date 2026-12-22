import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { dataBasis, quoteState, displayTime } from '../src/lib/displayData.js';
import { importDate } from '../src/lib/journal.js';

test('quote sources distinguish imports, cached, expired, failed and fresh values', () => {
  const now = 200000;
  expect(dataBasis([{}, { quoteQuality: 'fresh', quoteFetchedAt: now - 1 }, { quoteQuality: 'fresh', quoteFetchedAt: now - 180000 }, { quoteQuality: 'stale' }], now)).toEqual({ csv: 1, fresh: 1, cached: 1, stale: 1 });
  // Small clock steps backwards are tolerated; a stamp further in the future is not trusted.
  expect(quoteState({ quoteQuality: 'fresh', quoteFetchedAt: now + 1 }, now)).toBe('fresh');
  expect(quoteState({ quoteQuality: 'fresh', quoteFetchedAt: now + 5001 }, now)).toBe('cached');
  expect(displayTime(null, 'de')).toBe('—');
  expect(displayTime(1e20, 'de')).toBe('—');
  expect(importDate('4.10.2026, 12:15:00')).toBe('2026-10-04');
  expect(importDate('31.2.2026, 12:15:00')).toBeNull();
});

test('import a portfolio, find a transaction, create a goal and restore its real backup', async ({ page }) => {
  await page.route('**/yf*/**', route => route.fulfill({ status: 503, body: '{}' }));
  await page.addInitScript(() => {
    if (!localStorage.getItem('app_settings_v2')) localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', refreshInterval: 0, showTicker: false }));
  });
  await page.goto('/');
  await test.step('Import portfolio through the landing page', async () => {
    await page.getByRole('button', { name: 'Set up your portfolio' }).click();
    await page.locator('.s-import input[type=file]').setInputFiles({ name: 'portfolio.csv', mimeType: 'text/csv', buffer: Buffer.from('Bezeichnung;ISIN;Bestand;Einstandskurs;Einstandswert;Kurs;Wert\nTask Company;US0378331005;10;100,00;1000,00;150,00;1500,00') });
    await expect(page.getByRole('dialog', { name: 'Review import' })).toContainText('Task Company');
    await page.getByRole('button', { name: 'Confirm import', exact: true }).click();
    await expect(page.locator('.data-basis')).toContainText('Import file: 1');
  });
  await test.step('Import and find a transaction through visible search', async () => {
    await page.getByRole('button', { name: 'Global search', exact: true }).click();
    await page.getByRole('searchbox', { name: 'Global search' }).fill('Transactions');
    await page.getByRole('searchbox', { name: 'Global search' }).press('Enter');
    await page.getByLabel('Import transaction CSV', { exact: true }).setInputFiles({ name: 'transaction.csv', mimeType: 'text/csv', buffer: Buffer.from('id,date,type,isin,quantity,amount,fee,currency\ntask-deposit,2026-01-02,deposit,,0,250,0,EUR') });
    await page.getByRole('button', { name: 'Confirm import', exact: true }).click();
    await page.getByRole('button', { name: 'Global search', exact: true }).click();
    await page.getByRole('searchbox', { name: 'Global search' }).fill('task-deposit');
    await page.getByRole('searchbox', { name: 'Global search' }).press('Enter');
    await expect(page.getByLabel('Search transactions')).toHaveValue('task-deposit');
    await expect(page.locator('#transactions-panel tbody tr')).toHaveCount(1);
  });
  await test.step('Create a savings goal', async () => {
    await page.getByRole('tab', { name: 'Planning', exact: true }).click();
    await page.getByText('Add savings goal', { exact: true }).click();
    const form = page.locator('.s-goals form');
    await form.getByLabel('Goal name', { exact: true }).fill('Holiday');
    await form.getByLabel('Target amount (EUR)').fill('1000');
    await form.getByLabel('Already saved (EUR)').fill('250');
    await form.getByLabel('Target date').fill('2027-12-31');
    await form.getByRole('button', { name: 'Save goal' }).click();
    await expect(page.getByRole('progressbar', { name: 'Holiday · Progress' })).toHaveAttribute('value', '25');
  });
  await test.step('Export, delete and restore the actual complete backup', async () => {
    await page.getByRole('button', { name: 'Settings', exact: true }).first().click();
    await page.getByRole('button', { name: 'Open complete backup' }).click();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export everything' }).click();
    const download = await downloadPromise;
    const buffer = await readFile(await download.path());
    await page.getByRole('button', { name: 'Settings', exact: true }).first().click();
    await page.locator('.settings-maintenance > summary').click();
    await page.getByRole('button', { name: 'Delete Data', exact: true }).click();
    await page.getByRole('button', { name: 'Yes, delete all personal data' }).click();
    await expect(page.locator('.s-import')).toBeVisible();
    await page.getByText('Already have a backup? Restore your portfolio').click();
    await page.getByLabel('Import complete backup', { exact: true }).setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer });
    await expect(page.getByText('Validated backup with 1 portfolios.', { exact: false })).toBeVisible();
    await page.getByRole('button', { name: 'Restore backup', exact: true }).click();
    await expect(page.locator('.kpibar')).toBeVisible();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('port_v2'))[0].name)).toBe('Task Company');
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('celex_workspace_v1:personal:transactions'))[0].id)).toBe('task-deposit');
    await page.goto('/verlauf');
    await page.getByRole('tab', { name: 'Planning', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Holiday', exact: true })).toBeVisible();
  });
});

for (const [lang, message] of [['de', 'Der Wert muss mindestens 0,01 sein.'], ['en', 'The value must be at least 0.01.'], ['zh', '数值至少为 0.01。']]) {
  test(`native money validation is localized and clears after correction (${lang})`, async ({ page }) => {
    await page.addInitScript(lang => localStorage.setItem('app_settings_v2', JSON.stringify({ lang })), lang);
    await page.goto('/demo/verlauf');
    await page.locator('.workspace-tabs').getByRole('tab').nth(3).click();
    const details = page.locator('.s-goals details');
    await details.locator('summary').click();
    const amount = details.locator('input[data-number]').first();
    await amount.fill('0');
    await amount.evaluate(el => el.checkValidity());
    expect(await amount.evaluate(el => el.validationMessage)).toBe(message);
    await amount.fill(lang === 'de' ? '10,25' : '10.25');
    expect(await amount.evaluate(el => el.checkValidity())).toBe(true);
    await expect(amount).toHaveAttribute('aria-describedby', 'input-help');
  });
}

test('missing history action opens manual tools and preserves a draft when collapsed', async ({ page }) => {
  await page.route('**/yf*/**', route => route.fulfill({ status: 503, body: '{}' }));
  await page.addInitScript(() => {
    localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', refreshInterval: 0 }));
    localStorage.setItem('port_v2', JSON.stringify([{ name: 'Task', isin: 'A', qty: 1, price: 10, value: 10, buyCost: 8, type: 'Stock' }]));
  });
  await page.goto('/verlauf');
  await expect(page.locator('#journal-entry-tools')).not.toHaveAttribute('open', '');
  await page.getByRole('button', { name: 'Add missing data' }).click();
  await expect(page.locator('#journal-entry-tools')).toHaveAttribute('open', '');
  const field = page.locator('.journal-form').first().getByLabel('Portfolio value (EUR)');
  await field.fill('234');
  await page.locator('#journal-entry-tools > summary').click();
  await page.locator('#journal-entry-tools > summary').click();
  await expect(field).toHaveValue('234');
});

test('notices navigate to journal and cash problems open the planning panel', async ({ page }) => {
  await page.route('**/yf*/**', route => route.fulfill({ status: 503, body: '{}' }));
  await page.addInitScript(() => {
    localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', refreshInterval: 0 }));
    localStorage.setItem('port_v2', JSON.stringify([{ name: 'Task', isin: 'A', qty: 1, price: 10, value: 10, buyCost: 8, type: 'Stock' }]));
    localStorage.setItem('celex_journal_v1', JSON.stringify({ snapshots: [{ id: 'one', date: '2026-01-01', value: 8, source: 'manual', holdings: [] }, { id: 'two', date: '2026-01-02', value: 10, source: 'manual', holdings: [] }], events: [], flowsConfirmed: false }));
    localStorage.setItem('celex_workspace_v1:personal:cash.opening', JSON.stringify({ date: '2026-01-01', amount: 0 }));
    localStorage.setItem('celex_workspace_v1:personal:transactions', JSON.stringify([{ id: 'withdrawal', date: '2026-01-02', type: 'withdrawal', amount: 100, fee: 0, isin: '', quantity: 0, currency: 'EUR' }]));
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Review cash flows' }).click();
  await expect(page.getByRole('tab', { name: 'Journal & history' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#journal-panel')).toBeFocused();
  await page.getByRole('tab', { name: 'Analysis', exact: true }).click();
  await page.getByRole('button', { name: 'Review cash account' }).click();
  await expect(page.getByRole('tab', { name: 'Planning', exact: true })).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#cash-panel')).toBeFocused();
});
