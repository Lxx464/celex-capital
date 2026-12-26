import { test, expect } from '@playwright/test';
const holding = { name: 'Example stock', isin: 'A', qty: 10, price: 10, value: 100, buyCost: 80, gainEur: 20, gainPct: 25, type: 'Stock' };
const row = { id: 'unique-payment', date: '2026-01-02', type: 'deposit', isin: '', quantity: 0, amount: 100, fee: 0, currency: 'EUR' };
async function seed(page, rows = [row], count = 1) {
  await page.route('**/yf*/**', r => r.fulfill({ status: 503, body: '{}' }));
  await page.addInitScript(({ holding, rows, count }) => {
    if (localStorage.getItem('app_settings_v2')) return;
    localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', refreshInterval: 0, showTicker: false }));
    localStorage.setItem('port_v2', JSON.stringify(Array.from({ length: count }, (_, i) => ({ ...holding, isin: 'A' + i, name: 'Example stock ' + i }))));
    localStorage.setItem('celex_workspace_v1:personal:transactions', JSON.stringify(rows));
  }, { holding, rows, count });
}
test('global search opens a matching transaction locally and settings actions stay open', async ({ page }) => {
  await seed(page); const queries = []; await page.route('**/yf*/**', r => { queries.push(new URL(r.request().url()).searchParams.get('q')); return r.fulfill({ status: 503, body: '{}' }); });
  await page.goto('/'); await expect(page.getByRole('main')).toBeVisible(); await page.keyboard.press('Control+k');
  await page.getByRole('searchbox', { name: 'Global search' }).fill('unique-payment');
  await page.getByRole('searchbox', { name: 'Global search' }).press('Enter');
  await expect(page.getByRole('tab', { name: 'Transactions', exact: true })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByLabel('Search transactions')).toHaveValue('unique-payment');
  await page.keyboard.press('Control+k'); await page.getByRole('searchbox', { name: 'Global search' }).fill('Language');
  await page.getByRole('searchbox', { name: 'Global search' }).press('Enter');
  await expect(page.getByRole('dialog', { name: 'Settings', exact: true })).toBeVisible();
  expect(queries).not.toContain('unique-payment'); expect(queries).not.toContain('Language');
});
test('deleted transactions can be undone and session history does not persist', async ({ page }) => {
  await seed(page); await page.goto('/verlauf'); await page.getByRole('tab', { name: 'Transactions', exact: true }).click();
  await page.getByText('Review entries', { exact: false }).click();
  await page.getByRole('button', { name: 'Remove unique-payment', exact: true }).click();
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('celex_workspace_v1:personal:transactions')))).toHaveLength(1);
  await page.reload(); await expect(page.getByRole('button', { name: 'Undo', exact: true })).toHaveCount(0);
});
test('Ctrl+Z undoes the last change, but not while typing', async ({ page }) => {
  await seed(page); await page.goto('/verlauf'); await page.getByRole('tab', { name: 'Transactions', exact: true }).click();
  await page.getByText('Review entries', { exact: false }).click();
  const count = () => page.evaluate(() => JSON.parse(localStorage.getItem('celex_workspace_v1:personal:transactions')).length);
  await page.getByRole('button', { name: 'Remove unique-payment', exact: true }).click();
  await expect.poll(count).toBe(0);
  // The empty list has no search field, so any text field stands in for one.
  await page.evaluate(() => { const field = document.createElement('input'); document.querySelector('#workspace-main').append(field); field.focus(); });
  await page.keyboard.press('Control+z');
  expect(await count()).toBe(0);
  await page.getByRole('tab', { name: 'Transactions', exact: true }).focus();
  await page.keyboard.press('Control+z');
  await expect.poll(count).toBe(1);
});
test('savings goals show contributions, persist independently and deletion can be undone', async ({ page }) => {
  await seed(page); await page.goto('/verlauf'); await page.getByRole('tab', { name: 'Planning', exact: true }).click();
  await page.getByText('Add savings goal', { exact: true }).click();
  await page.getByLabel('Goal name', { exact: true }).fill('Reserve');
  await page.getByLabel('Target amount (EUR)', { exact: true }).fill('1200');
  await page.getByLabel('Already saved (EUR)', { exact: true }).fill('200');
  await page.getByLabel('Target date', { exact: true }).fill('2027-10-04');
  await page.getByRole('button', { name: 'Save goal' }).click();
  await expect(page.getByRole('progressbar', { name: 'Reserve · Progress' })).toHaveAttribute('value', '16.666666666666664');
  await page.getByRole('button', { name: 'Remove Reserve', exact: true }).click(); await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Reserve', exact: true })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('celex_workspace_v1:personal:transactions')))).toHaveLength(1);
});
test('large ledgers and portfolios render bounded pages on a mobile CPU', async ({ page }) => {
  const rows = Array.from({ length: 5000 }, (_, i) => ({ ...row, id: 'entry-' + i }));
  await seed(page, rows, 2000); await page.setViewportSize({ width: 390, height: 844 });
  const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.goto('/positionen');
  await expect(page.getByRole('button', { name: 'Next page', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Next page', exact: true }).click(); await expect(page.getByRole('status').filter({ hasText: 'Page 2 of 20' })).toBeVisible();
  await page.goto('/verlauf'); await page.getByRole('tab', { name: 'Transactions', exact: true }).click(); await page.getByText('Review entries', { exact: false }).click();
  await expect(page.getByRole('tabpanel', { name: 'Transactions', exact: true }).locator('tbody tr')).toHaveCount(100);
  await page.getByRole('button', { name: 'Next page', exact: true }).click(); await expect(page.getByRole('status').filter({ hasText: 'Page 2 of 50' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test('keyboard skip link, reduced motion and deferred screens work', async ({ page }) => {
  await seed(page); await page.emulateMedia({ reducedMotion: 'reduce' });
  // Hold the idle preload (App.jsx preloadChunks) so the check below sees only the start bundle, not a race with it.
  await page.addInitScript(() => { window.requestIdleCallback = () => 0; });
  const loaded = []; page.on('request', r => loaded.push(r.url()));
  await page.goto('/'); await expect(page.getByRole('main')).toBeVisible(); await page.keyboard.press('Tab'); await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused();
  await page.keyboard.press('Enter'); await expect(page.getByRole('main')).toBeFocused();
  expect(loaded.some(url => /SimulationScreen-.*\.js/.test(url))).toBe(false);
  await page.goto('/simulation'); await expect(page.locator('.s-sim__chart')).toBeVisible();
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.cx-btn')).transitionDuration)).toBe('0s');
});
test('explicit personal journal edits are undoable without adding automatic valuations to history', async ({ page }) => {
  await seed(page); await page.goto('/verlauf');
  await expect(page.getByRole('button', { name: 'Undo', exact: true })).toHaveCount(0);
  await page.getByText('Add portfolio values and cash flows manually', { exact: true }).click();
  const form = page.locator('.journal-form').nth(1);
  await form.getByLabel('Amount (EUR)').fill('20'); await form.getByRole('button', { name: 'Save cash flow' }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('celex_journal_v1')).events)).toHaveLength(1);
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('celex_journal_v1')).events)).toHaveLength(0);
  await expect(page.getByRole('button', { name: 'Undo', exact: true })).toHaveCount(0);
});
test('account switching clears undo history and cannot restore another account’s data', async ({ page }) => {
  await seed(page);
  await page.addInitScript(holding => localStorage.setItem('celex_accounts_v1', JSON.stringify({ active: 'default', accounts: [{ id: 'default', name: 'First', data: {} }, { id: 'second', name: 'Second', data: { port_v2: JSON.stringify([holding]) } }] })), holding);
  await page.goto('/verlauf'); await page.getByRole('tab', { name: 'Planning', exact: true }).click();
  const panel = page.getByRole('heading', { name: 'Cash account', exact: true }).locator('../..');
  await panel.getByLabel('Opening balance (EUR)').fill('123'); await panel.getByRole('button', { name: 'Save cash balance' }).click();
  await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeEnabled();
  await page.getByLabel('Active portfolio').selectOption('second');
  await expect(page.getByRole('button', { name: 'Undo', exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('celex_workspace_v1:personal:cash.opening'))).toBeNull();
});
