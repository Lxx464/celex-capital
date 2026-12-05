import { test, expect } from '@playwright/test';
const holding = { name: 'Example stock', isin: 'A', qty: 10, price: 10, value: 100, buyCost: 80, gainEur: 20, gainPct: 25, type: 'Stock' };
async function seed(page) {
  await page.route('**/yf*/**', r => r.fulfill({ status: 503, body: '{}' }));
  await page.addInitScript(holding => { if (!localStorage.getItem('app_settings_v2')) { localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', refreshInterval: 0, showTicker: false })); localStorage.setItem('port_v2', JSON.stringify([holding])); localStorage.setItem('celex_workspace_v1:personal:cash.opening', JSON.stringify({ date: '2026-01-01', amount: 50 })); } }, holding);
}
test('history views work with keyboard, hide unrelated panels and persist the selected view', async ({ page }) => {
  await seed(page); await page.goto('/verlauf');
  const tab = page.getByRole('tab', { name: 'Journal & history' });
  await expect(page.getByRole('heading', { name: 'Transactions', exact: true })).toHaveCount(0);
  await tab.focus(); await tab.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Transactions', exact: true })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('heading', { name: 'Transactions', exact: true })).toBeVisible();
  await page.reload(); await expect(page.getByRole('tab', { name: 'Transactions', exact: true })).toHaveAttribute('aria-selected', 'true');
});
test('monthly savings plans forecast cash and do not create real transactions', async ({ page }) => {
  await seed(page); await page.goto('/verlauf'); await page.getByRole('tab', { name: 'Planning', exact: true }).click();
  await page.getByText('Manage savings plans', { exact: true }).click();
  await page.getByLabel('Plan name', { exact: true }).fill('Monthly investment');
  const panel = page.getByRole('heading', { name: 'Savings plan calendar' }).locator('../..');
  await panel.getByRole('combobox', { name: 'Type', exact: true }).selectOption('buy');
  await page.getByLabel('Day of month').fill('31');
  await panel.getByLabel('Amount (EUR)', { exact: true }).fill('60');
  await page.getByRole('button', { name: 'Save plan' }).click();
  await expect(panel.locator('.analysis-stats')).toContainText('€10.00');
  expect(await page.evaluate(() => localStorage.getItem('celex_workspace_v1:personal:transactions'))).toBeNull();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('celex_workspace_v1:personal:savings.plans')))).toHaveLength(1);
});
test('rebalancing previews overspending and fees without mutating the portfolio', async ({ page }) => {
  await seed(page); await page.goto('/allokation');
  const original = await page.evaluate(() => localStorage.getItem('port_v2'));
  await page.getByText('Risk and rebalancing details', { exact: true }).click();
  await page.getByText('Plan buys and sells', { exact: true }).click();
  await page.getByLabel('Example stock · Quantity change (+ / −)').fill('6');
  await expect(page.getByRole('heading', { name: 'Try rebalancing' }).locator('../..').getByRole('alert')).toContainText('Assumed cash is insufficient');
  await page.getByLabel('Example stock · Quantity change (+ / −)').fill('-2'); await page.getByLabel('Fee per position (EUR)').fill('1');
  const panel = page.getByRole('heading', { name: 'Try rebalancing' }).locator('../..');
  await expect(panel.locator('.analysis-stats')).toContainText('€69.00');
  expect(await page.evaluate(() => localStorage.getItem('port_v2'))).toBe(original);
});
test('visit summary uses the previous visit baseline and detects changed holdings and entries', async ({ page }) => {
  await seed(page); await page.goto('/');
  await expect(page.getByText('This first visit is saved', { exact: false })).toBeVisible();
  await page.evaluate(() => { const holdings = JSON.parse(localStorage.getItem('port_v2')); holdings[0].value = 120; localStorage.setItem('port_v2', JSON.stringify(holdings)); localStorage.setItem('celex_workspace_v1:personal:transactions', JSON.stringify([{ id: 'new', date: '2026-01-02', type: 'deposit', amount: 10, fee: 0, isin: '', quantity: 0, currency: 'EUR' }])); });
  await page.reload();
  const panel = page.getByRole('heading', { name: 'Since your last visit' }).locator('../..');
  await expect(panel.locator('.analysis-stats > div').filter({ hasText: 'Changed positions' }).locator('dd')).toHaveText('1');
  await expect(panel.locator('.analysis-stats > div').filter({ hasText: 'New / corrected entries' }).locator('dd')).toHaveText('1');
});
test('custom benchmark editor updates shared chart preference and demo remains offline', async ({ page }) => {
  let requests = 0; await page.route('**/yf*/**', r => { requests++; return r.fulfill({ status: 503, body: '{}' }); });
  await page.addInitScript(() => localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', showTicker: false })));
  await page.goto('/demo/verlauf'); await page.getByText('Custom benchmark', { exact: true }).click();
  await page.getByLabel('MSCI World · EUNL.DE (%)').fill('50');
  await expect(page.getByRole('button', { name: 'Save & select mix' })).toBeDisabled();
  await page.getByLabel('S&P 500 · CSPX.AS (%)').fill('40');
  await page.getByRole('button', { name: 'Save & select mix' }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('celex_workspace_v1:demo:history.benchmark')))).toBe('custom');
  await expect(page.getByRole('button', { name: 'Custom mix', exact: true })).toBeDisabled(); expect(requests).toBe(0);
});
test('custom benchmark fetches proxy series and plots a shared EUR common-period comparison', async ({ page }) => {
  await page.addInitScript(holding => { localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', refreshInterval: 0, showTicker: false })); localStorage.setItem('port_v2', JSON.stringify([holding])); localStorage.setItem('isin_A', 'TEST'); localStorage.setItem('celex_workspace_v1:personal:history.source', '"estimated"'); localStorage.setItem('celex_workspace_v1:personal:history.benchmark', '"custom"'); localStorage.setItem('celex_workspace_v1:personal:history.customBenchmark', JSON.stringify({ 'EUNL.DE': 50, 'CSPX.AS': 50, 'EUNK.DE': 0 })); }, holding);
  const dates = [3, 2, 1].map(days => Math.floor(Date.now() / 86400000) * 86400 - days * 86400);
  await page.route('**/yf*/**', r => {
    const symbol = decodeURIComponent(new URL(r.request().url()).pathname.split('/').at(-1));
    const closes = symbol === 'TEST' ? [10, 11, 12] : [100, 110, 120];
    return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ chart: { result: [{ meta: { symbol, currency: 'EUR', regularMarketPrice: closes.at(-1) }, timestamp: dates, indicators: { quote: [{ close: closes }] } }] } }) });
  });
  await page.goto('/verlauf');
  await expect(page.locator('.chart-pct')).toContainText('Custom mix');
  await expect(page.locator('.chart-pct')).toContainText('+20.00%');
});
test('mobile views and planning controls fit', async ({ page }) => {
  await seed(page); await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/verlauf');
  for (const name of ['Journal & history', 'Transactions', 'Analysis', 'Planning', 'Report & backup']) { await page.getByRole('tab', { name, exact: true }).click(); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); const width = await page.getByRole('tabpanel').evaluate(el => ({ actual: el.scrollWidth, available: el.clientWidth })); expect(width.actual).toBeLessThanOrEqual(width.available + 1); }
});
