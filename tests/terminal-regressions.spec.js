import { test, expect } from '@playwright/test';

const holding = { name: 'iShares Core MSCI World', isin: 'IE00B4L5Y983', qty: 1, price: 118.4, value: 118.4, cost: 100, type: 'ETF' };

async function realPortfolio(page, cached = false) {
  await page.route('**/yf*/**', route => route.fulfill({ status: 503, body: '{}' }));
  await page.addInitScript(({ holding, cached }) => {
    localStorage.setItem('port_v2', JSON.stringify([holding]));
    localStorage.setItem('isin_' + holding.isin, 'TEST');
    localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', refreshInterval: 0 }));
    if (cached) {
      localStorage.setItem('live_prices_v1', JSON.stringify({ [holding.isin]: { price: 120, pct: 0 } }));
      localStorage.setItem('live_updated_ts_v1', '1700000000000');
    }
  }, { holding, cached });
}

test('a real MSCI World holding never activates sample dividends or history', async ({ page }) => {
  await realPortfolio(page);
  await page.goto('/dividenden');
  await expect(page.locator('.statusbar')).toContainText('Offline');
  await expect(page.locator('.app-shell__inner')).not.toContainText('506');
  await expect(page.locator('.app-shell__inner')).not.toContainText('Apple');
  await page.goto('/verlauf');
  await expect(page.locator('.chart-empty')).toBeVisible();
});

test('failed refresh preserves cached prices and the successful timestamp', async ({ page }) => {
  await realPortfolio(page, true);
  await page.goto('/positionen');
  await expect(page.locator('.statusbar')).toContainText('Quotes incomplete or outdated');
  // the outage says how old the shown prices are (14 Nov 2023, a past day)
  await expect(page.locator('.statusbar')).toContainText(/as of 1\d\/11 \d\d:\d\d/);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('live_prices_v1'))['IE00B4L5Y983'].price)).toBe(120);
  // the kept price is marked as not checked, not passed off as current
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('live_prices_v1'))['IE00B4L5Y983'].stale)).toBe(true);
  expect(await page.evaluate(() => localStorage.getItem('live_updated_ts_v1'))).toBe('1700000000000');
});

test('FX-only results do not mark holding quotes as successfully refreshed', async ({ page }) => {
  await realPortfolio(page, true);
  await page.route('**/yf2/**', route => {
    const symbol = decodeURIComponent(new URL(route.request().url()).pathname.split('/').pop());
    if (symbol.endsWith('=X')) return route.fulfill({ json: { chart: { result: [{ meta: { symbol, currency: 'USD', regularMarketPrice: 1.1, chartPreviousClose: 1 } }] } } });
    return route.fulfill({ status: 503, body: '{}' });
  });
  await page.goto('/positionen');
  await expect(page.locator('.statusbar')).toContainText('Quotes incomplete or outdated');
  expect(await page.evaluate(() => localStorage.getItem('live_updated_ts_v1'))).toBe('1700000000000');
});

test('partial refresh merges successful quotes without losing failed holdings', async ({ page }) => {
  await realPortfolio(page, true);
  await page.addInitScript(holding => {
    const second = { ...holding, isin: 'US0378331005', name: 'Apple' };
    localStorage.setItem('port_v2', JSON.stringify([holding, second]));
    localStorage.setItem('isin_' + second.isin, 'FAILED');
    localStorage.setItem('live_prices_v1', JSON.stringify({ [holding.isin]: { price: 120 }, [second.isin]: { price: 150 } }));
  }, holding);
  await page.route('**/yf2/**', route => {
    const symbol = decodeURIComponent(new URL(route.request().url()).pathname.split('/').pop());
    if (symbol === 'TEST') return route.fulfill({ json: { chart: { result: [{ meta: { symbol, currency: 'EUR', regularMarketPrice: 130, chartPreviousClose: 120 } }] } } });
    return route.fulfill({ status: 503, body: '{}' });
  });
  await page.goto('/positionen');
  await expect(page.locator('.statusbar')).toContainText('Quotes incomplete or outdated');
  const prices = await page.evaluate(() => JSON.parse(localStorage.getItem('live_prices_v1')));
  expect(prices[holding.isin].price).toBe(130);
  expect(prices.US0378331005.price).toBe(150);
  expect(await page.evaluate(() => localStorage.getItem('live_updated_ts_v1'))).toBe('1700000000000');
});

test('history chart supports keyboard point exploration', async ({ page }) => {
  await page.goto('/demo/verlauf');
  const chart = page.locator('.chart-svg');
  await chart.focus();
  await page.keyboard.press('Home');
  await expect(chart).toHaveAttribute('aria-valuenow', '0');
  await page.keyboard.press('ArrowRight');
  await expect(chart).toHaveAttribute('aria-valuenow', '1');
  await expect(page.locator('.chart-tooltip')).toBeVisible();
});

test('mobile overview has one primary summary and dividends use one calendar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/demo');
  await expect(page.locator('.kpibar')).toBeHidden();
  await expect(page.locator('.s-overview__hero')).toBeVisible();
  await page.goto('/demo/dividenden');
  await expect(page.locator('.s-div__distribution')).toBeHidden();
  await expect(page.locator('.s-div__heatmap')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('saved return sort is applied and sortable headings work with keyboard', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('app_settings_v2', JSON.stringify({ defaultSort: 'return' })));
  await page.goto('/demo/positionen');
  const heading = page.locator('th[aria-sort="descending"]');
  await expect(heading).toContainText('Total Return');
  await heading.getByRole('button').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('th[aria-sort="ascending"]')).toContainText('Total Return');
});

test('dividend calendar uses visible monthly totals and supports keyboard selection', async ({ page }) => {
  await page.goto('/en/demo/dividenden');
  const month = page.locator('.s-div__cell').first();
  await month.focus();
  await page.keyboard.press('Enter');
  await expect(month).toHaveAttribute('aria-pressed', 'true');
  const monthlyAmount = await month.locator('[data-private]').textContent();
  await expect(page.locator('.cx-table tfoot [data-private]')).toHaveText(monthlyAmount === '—' ? '€0.00' : monthlyAmount);
});

test('demo news and allocation load without market requests', async ({ page }) => {
  const requests = [];
  page.on('request', r => { if (/\/yf[12]\//.test(r.url())) requests.push(r.url()); });
  await page.goto('/en/demo/news');
  await expect(page.locator('.s-news__row')).toHaveCount(3);
  await expect(page.locator('.s-news')).toContainText('Sample data');
  await page.goto('/en/demo/allokation');
  await expect(page.locator('.s-alloc__classes')).toBeVisible();
  expect(requests).toEqual([]);
});
