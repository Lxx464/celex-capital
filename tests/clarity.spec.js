import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { parseTransactions } from '../src/lib/analysis.js';
import { readBrokerCSV, defaultMapping, mappedTransactions } from '../src/lib/brokerMapping.js';

const holding = { name: 'Example', isin: 'A', qty: 1, price: 10, value: 10, buyCost: 8, type: 'Stock' };
const csv = 'id,date,type,isin,quantity,amount,fee,currency\nentry,2026-01-02,deposit,,0,250,0,EUR';
async function seed(page) {
  await page.route('**/yf*/**', r => r.fulfill({ status: 503, body: '{}' }));
  await page.addInitScript(holding => { if (!localStorage.getItem('app_settings_v2')) { localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', refreshInterval: 0, showTicker: false })); localStorage.setItem('port_v2', JSON.stringify([holding])); } }, holding);
}

test('invalid canonical and mapped imports expose the exact row and field', () => {
  try { parseTransactions(csv.replace('EUR', 'USD')); throw Error('accepted'); } catch (error) { expect(error.issues).toEqual([{ line: 2, field: 'currency', reason: 'currency' }]); }
  try { parseTransactions(csv + '\nentry,2026-01-03,deposit,,0,50,0,EUR'); throw Error('accepted'); } catch (error) { expect(error.issues[0]).toMatchObject({ line: 3, field: 'id' }); }
  const broker = readBrokerCSV('Referenz;Datum;Art;Betrag\na;02.01.2026;Einzahlung;not-a-number');
  const profile = { ...defaultMapping(broker), dateFormat: 'de', numberFormat: 'de' };
  try { mappedTransactions(broker, profile); throw Error('accepted'); } catch (error) { expect(error.issues[0]).toMatchObject({ line: 2, field: 'amount' }); }
});

test('CSV errors preserve saved data, repeat imports explain changes, and saving confirms persistence', async ({ page }) => {
  await seed(page); await page.goto('/verlauf'); await page.getByRole('tab', { name: 'Transactions', exact: true }).click();
  const input = page.getByLabel('Import transaction CSV', { exact: true });
  await input.setInputFiles({ name: 'bad.csv', mimeType: 'text/csv', buffer: Buffer.from(csv.replace('EUR', 'USD')) });
  await expect(page.getByRole('alert').filter({ hasText: 'Row 2' })).toContainText('Convert amounts to EUR');
  expect(await page.evaluate(() => localStorage.getItem('celex_workspace_v1:personal:transactions'))).toBeNull();
  await input.setInputFiles({ name: 'valid.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
  await expect(page.locator('#transactions-panel')).toContainText('1 new · 0 changed · 0 unchanged');
  await page.getByRole('button', { name: 'Confirm import', exact: true }).click();
  await expect(page.locator('.save-notice')).toHaveText('Transactions: saved on this device.');
  await input.setInputFiles({ name: 'valid.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
  await expect(page.locator('#transactions-panel')).toContainText('0 new · 0 changed · 1 unchanged');
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await input.setInputFiles({ name: 'changed.csv', mimeType: 'text/csv', buffer: Buffer.from(csv.replace('250', '300')) });
  await expect(page.locator('#transactions-panel')).toContainText('0 new · 1 changed · 0 unchanged');
});

test('unsaved planning inputs survive a cancelled navigation and can then be discarded', async ({ page }) => {
  await seed(page); await page.goto('/verlauf'); await page.getByRole('tab', { name: 'Planning', exact: true }).click();
  await page.locator('.screen-intro__action').click();
  await page.getByLabel('Goal name', { exact: true }).fill('Unfinished');
  await expect(page.locator('.draft-notice')).toBeVisible();
  page.once('dialog', async dialog => { expect(dialog.message()).toContain('unsaved inputs'); await dialog.dismiss(); });
  await page.getByRole('tab', { name: /^Overview 1$/ }).click();
  await expect(page).toHaveURL(/\/verlauf$/);
  await expect(page.getByLabel('Goal name', { exact: true })).toHaveValue('Unfinished');
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('tab', { name: /^Overview 1$/ }).click();
  await expect(page.locator('.draft-notice')).toHaveCount(0);
});

test('storage failures report session-only data and source failures are not reported as empty successes', async ({ page }) => {
  await seed(page); await page.goto('/verlauf'); await page.getByRole('tab', { name: 'Transactions', exact: true }).click();
  await page.evaluate(() => { const original = Storage.prototype.setItem; Storage.prototype.setItem = function (key, value) { if (key === 'celex_workspace_v1:personal:transactions') throw new DOMException('Quota exceeded', 'QuotaExceededError'); return original.call(this, key, value); }; });
  await page.getByLabel('Import transaction CSV', { exact: true }).setInputFiles({ name: 'valid.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
  await page.getByRole('button', { name: 'Confirm import', exact: true }).click();
  await expect(page.locator('.save-notice')).toContainText('available for this session only');
  expect(await page.evaluate(() => localStorage.getItem('celex_workspace_v1:personal:transactions'))).toBeNull();
  await page.getByRole('tab', { name: 'Report & backup', exact: true }).click();
  const downloaded = page.waitForEvent('download');
  await page.locator('#backup-panel').getByRole('button', { name: 'Export everything', exact: true }).click();
  const backup = JSON.parse(await readFile(await (await downloaded).path(), 'utf8'));
  expect(JSON.parse(backup.accounts.find(a => a.id === backup.active).data['celex_workspace_v1:personal:transactions'])).toEqual(parseTransactions(csv));
  await page.getByRole('tab', { name: 'Transactions', exact: true }).click();
  await page.locator('#transactions-panel details').filter({ hasText: 'Review entries (1)' }).locator('summary').click();
  await expect(page.getByRole('button', { name: 'Remove entry', exact: true })).toBeVisible();
  await page.goto('/news');
  await expect(page.locator('.data-state').filter({ hasText: /^News:/ })).toContainText('Fetch failed or incomplete');
  await expect(page.locator('.data-state').filter({ hasText: /^News:/ })).toHaveAttribute('role', 'alert');
});

test('keyboard search dialog restores focus to its opener', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en' })));
  await page.goto('/demo');
  const opener = page.getByRole('button', { name: 'Global search', exact: true });
  await opener.focus(); await opener.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Global search', exact: true });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Shift+Tab');
  expect(await dialog.evaluate(el => el.contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
});

test('view changes restore the previous scroll position', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', showTicker: false })));
  await page.goto('/demo/positionen');
  await expect(page.locator('.s-pos')).toBeVisible();
  const scroll = page.locator('.app-shell__scroll');
  await scroll.evaluate(el => { el.scrollTop = 300; el.dispatchEvent(new Event('scroll')); });
  const original = await scroll.evaluate(el => el.scrollTop);
  expect(original).toBeGreaterThan(100);
  await page.getByRole('tab', { name: /^Overview 1$/ }).click();
  await page.getByRole('tab', { name: /^Positions 2$/ }).click();
  await expect.poll(() => scroll.evaluate(el => el.scrollTop)).toBeCloseTo(original, 0);
});

test('export status distinguishes a started download from a confirmed backup file', async ({ page }) => {
  await seed(page); await page.goto('/verlauf'); await page.getByRole('tab', { name: 'Report & backup', exact: true }).click();
  await expect(page.locator('#backup-panel')).toContainText('No complete export recorded');
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export everything', exact: true }).click();
  await downloaded;
  await expect(page.locator('#backup-panel')).toContainText('website cannot confirm completion');
  await page.reload();
  await expect(page.locator('#backup-panel')).toContainText('Last export started:');
});

test('financial terminology expands with the keyboard and expected dividends remain separate', async ({ page }) => {
  await seed(page); await page.goto('/verlauf'); await page.getByRole('tab', { name: 'Analysis', exact: true }).click();
  const term = page.locator('.metric-help').filter({ hasText: 'Fees / trading volume' });
  await term.locator('summary').focus(); await page.keyboard.press('Enter');
  await expect(term).toContainText('not portfolio value');
  await page.goto('/demo/dividenden');
  await expect(page.locator('.payout-summary')).toContainText('Expected payouts');
  await expect(page.locator('.payout-summary')).toContainText('Recorded payouts');
  await expect(page.locator('.payout-summary')).toContainText('not proof of payment');
});

for (const lang of ['de', 'en', 'zh']) {
  test(`zoom-equivalent layout and large text fit at 320/640 CSS pixels (${lang})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(lang => localStorage.setItem('app_settings_v2', JSON.stringify({ lang, showTicker: false })), lang);
    for (const width of [640, 320]) {
      await page.setViewportSize({ width, height: 450 });
      for (const route of ['', '/positionen', '/verlauf', '/allokation', '/dividenden', '/simulation', '/news']) {
        await page.goto('/demo' + route);
        await expect(page.locator('.screen-intro').first()).toBeVisible();
        await page.addStyleTag({ content: '.app-shell { --text-sm: 15px; --text-body: 17px; --text-data: 16px; }' });
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), route + ':' + width).toBe(true);
      }
    }
  });
}

test('large ledger preferences avoid rereading financial storage and search stays bounded under CPU throttling', async ({ page }) => {
  await page.route('**/yf*/**', r => r.fulfill({ status: 503, body: '{}' }));
  await page.addInitScript(holding => {
    localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', refreshInterval: 0, showTicker: false }));
    localStorage.setItem('port_v2', JSON.stringify(Array.from({ length: 2000 }, (_, i) => ({ ...holding, name: 'Stock ' + i, isin: 'A' + i }))));
    localStorage.setItem('celex_workspace_v1:personal:transactions', JSON.stringify(Array.from({ length: 5000 }, (_, i) => ({ id: 'entry-' + i, date: '2026-01-02', type: 'deposit', amount: 1, fee: 0, quantity: 0, isin: '', currency: 'EUR' }))));
    for (let i = 0; i < 2000; i++) localStorage.setItem('isin_A' + i, '__NONE__');
  }, holding);
  const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.goto('/positionen'); await expect(page.locator('.s-pos tbody tr')).toHaveCount(100);
  await page.evaluate(() => { window.ledgerReads = 0; const original = Storage.prototype.getItem; Storage.prototype.getItem = function (key) { if (key === 'celex_workspace_v1:personal:transactions') window.ledgerReads++; return original.call(this, key); }; });
  const start = Date.now();
  await page.locator('.s-pos input[type=search]').fill('Stock 1999');
  await expect(page.locator('.s-pos tbody tr')).toHaveCount(1);
  expect(Date.now() - start).toBeLessThan(10000);
  expect(await page.evaluate(() => window.ledgerReads)).toBe(0);
});
