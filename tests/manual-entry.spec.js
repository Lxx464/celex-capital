import { test, expect } from '@playwright/test';

// Manual entry: search a security, the EUR price is filled in, the investor adds
// quantity and buy price, and the rows go through the normal import review.
test('positions can be entered by hand and imported after review', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en' })));
  await page.route('**/yf*/**', route => route.fulfill({ status: 503, body: '{}' }));
  await page.route('**/yf1/v1/finance/search**', route => route.fulfill({ json: {
    quotes: [{ symbol: 'EUNL.DE', shortname: 'iShares Core MSCI World', quoteType: 'ETF', typeDisp: 'ETF', exchDisp: 'XETRA' }],
  } }));
  await page.route('**/yf2/v8/finance/chart/**', route => {
    const symbol = decodeURIComponent(new URL(route.request().url()).pathname.split('/').pop());
    const price = symbol === 'EUNL.DE' ? 98.5 : 1.08;
    route.fulfill({ json: { chart: { result: [{ meta: { symbol, regularMarketPrice: price, chartPreviousClose: price, currency: symbol === 'EUNL.DE' ? 'EUR' : 'USD' } }] } } });
  });

  await page.goto('/');
  await page.getByRole('button', { name: 'Enter positions' }).click();
  const dialog = page.getByRole('dialog', { name: 'Enter positions' });
  await dialog.getByLabel('Search security').fill('IE00B4L5Y983');
  await dialog.getByRole('button', { name: /iShares Core MSCI World/ }).click();

  const price = dialog.getByLabel('Price (EUR)', { exact: true });
  await expect(price).toHaveValue('98.5');
  const submit = dialog.getByRole('button', { name: 'Continue to review (1)' });
  await expect(submit).toBeDisabled();
  await dialog.getByLabel('Quantity', { exact: true }).fill('10');
  await dialog.getByLabel('Avg. buy price (EUR)').fill('80');
  await submit.click();

  const review = page.getByRole('dialog').filter({ hasText: 'Manual entry' });
  await expect(review).toContainText('iShares Core MSCI World');
  await expect(review).toContainText('Manual entry');
  await review.locator('.workspace-toolbar button').first().click();
  await expect(review).toBeHidden();
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('port_v2')));
  expect(stored).toEqual([expect.objectContaining({ name: 'iShares Core MSCI World', isin: 'IE00B4L5Y983', wkn: 'EUNL.DE', qty: 10, price: 98.5, buyCost: 800, value: 985 })]);
});

// Leaving the demo must start from an empty own portfolio: only what the investor
// enters by hand is saved, none of the sample holdings.
test('after leaving the demo a position can be added by hand and saved without any demo data', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', showTicker: false })));
  await page.route('**/yf*/**', route => route.fulfill({ status: 503, body: '{}' }));
  await page.route('**/yf1/v1/finance/search**', route => route.fulfill({ json: {
    quotes: [{ symbol: 'VWCE.DE', shortname: 'Vanguard FTSE All-World', quoteType: 'ETF', typeDisp: 'ETF', exchDisp: 'XETRA' }],
  } }));
  await page.route('**/yf2/v8/finance/chart/**', route => {
    const symbol = decodeURIComponent(new URL(route.request().url()).pathname.split('/').pop());
    route.fulfill({ json: { chart: { result: [{ meta: { symbol, regularMarketPrice: 120, chartPreviousClose: 120, currency: 'EUR' } }] } } });
  });

  await page.goto('/demo');
  await page.getByRole('button', { name: 'Import your own portfolio' }).click();
  await expect(page).not.toHaveURL(/\/demo/);
  expect(await page.evaluate(() => localStorage.getItem('port_v2'))).toBeNull();

  await page.locator('.s-import-dock').getByRole('button', { name: 'Enter positions manually' }).click();
  const dialog = page.getByRole('dialog', { name: 'Enter positions manually' });
  await dialog.getByLabel('Search security').fill('IE00BK5BQT80');
  await dialog.getByRole('button', { name: /Vanguard FTSE All-World/ }).click();
  await dialog.getByLabel('Quantity', { exact: true }).fill('3');
  await dialog.getByLabel('Avg. buy price (EUR)').fill('100');
  await dialog.getByRole('button', { name: 'Continue to review (1)' }).click();

  const review = page.getByRole('dialog').filter({ hasText: 'Manual entry' });
  await expect(review).toContainText('Vanguard FTSE All-World');
  await review.locator('.workspace-toolbar button').first().click();
  await expect(review).toBeHidden();
  await expect(page.locator('.s-overview__hero')).toBeVisible();

  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('port_v2')));
  expect(stored).toHaveLength(1);
  expect(stored[0]).toEqual(expect.objectContaining({ name: 'Vanguard FTSE All-World', qty: 3, buyCost: 300 }));
  expect(await page.evaluate(() => localStorage.getItem('port_synced'))).not.toBe('demo');
  // Neither the stored list nor the visible portfolio carries sample holdings.
  await expect(page).not.toHaveURL(/\/demo/);
  await expect(page.locator('main, .app-shell__inner').first()).not.toContainText('iShares Core MSCI World ETF');
  await page.reload();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('port_v2')).length)).toBe(1);
});
