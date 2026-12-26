import { test, expect } from '@playwright/test';

const nav = page => page.locator('.demo-depots');
const value = page => page.locator('.s-overview__hero .num').first();

test.beforeEach(async ({ page }) => {
  await page.route('**/yf*/**', r => r.fulfill({ status: 503, body: '{}' }));
});

test('sample portfolios switch in place, each at its own address', async ({ page }) => {
  await page.goto('/demo');
  await expect(value(page)).toHaveText('28.193,00 €');
  await expect(nav(page).locator('[aria-current="page"]')).toHaveText('Gemischt');
  await page.evaluate(() => { window.sameDocument = true; });
  await nav(page).getByRole('link', { name: 'ETF' }).click();
  await expect(page).toHaveURL(/\/demo\/etf-depot$/);
  await expect(value(page)).toHaveText('39.103,40 €');
  await expect(page).toHaveTitle('ETF-Depot Beispiel: Demo ohne Anmeldung | Celex');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://celexstrategy.com/demo/etf-depot');
  await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute('href', 'https://celexstrategy.com/en/demo/etf-depot');

  // The screen stays while the portfolio changes, and the menu keeps the portfolio.
  await page.locator('.app-shell__sidebar').getByRole('tab', { name: 'Dividenden' }).click();
  await expect(page).toHaveURL(/\/demo\/etf-depot\/dividenden$/);
  await nav(page).getByRole('link', { name: 'Dividenden' }).click();
  await expect(page).toHaveURL(/\/demo\/dividendendepot\/dividenden$/);
  await expect(page.locator('.s-div__kpi').first()).toContainText('1.308,52 €');
  // Its other screens show what the default demo shows, so that one is canonical.
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://celexstrategy.com/demo/dividenden');

  await page.goBack();
  await expect(page).toHaveURL(/\/demo\/etf-depot\/dividenden$/);
  await expect(nav(page).locator('[aria-current="page"]')).toHaveText('ETF');
  await expect(page.locator('.s-div__kpi').first()).toContainText('101,68 €');
  await page.goBack();
  await page.goBack();
  await expect(page).toHaveURL(/\/demo$/);
  await expect(value(page)).toHaveText('28.193,00 €');
  expect(await page.evaluate(() => window.sameDocument)).toBe(true);
});

test('a sample portfolio opens directly, also in English, and keeps the own one untouched', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('port_v2', JSON.stringify([{ name: 'Eigene AG', isin: 'DE0007164600', type: 'Aktie', qty: 1, buyPrice: 10, buyCost: 10, price: 12, value: 12, gainEur: 2, gainPct: 20 }])));
  const saved = await page.evaluate(() => localStorage.getItem('port_v2'));
  await page.goto('/en/demo/tech-depot');
  await expect(value(page)).toHaveText('€26,490.60');
  await expect(page).toHaveTitle('Tech Stock Portfolio Example: Demo | Celex');
  await expect(nav(page).getByRole('link')).toHaveText(['Mixed', 'ETFs', 'Dividends', 'Tech']);
  expect(await nav(page).getByRole('link').evaluateAll(els => els.map(el => el.getAttribute('href')))).toEqual(['/en/demo', '/en/demo/etf-depot', '/en/demo/dividendendepot', '/en/demo/tech-depot']);
  await page.goto('/demo/tech-depot/positionen');
  await expect(page.getByText('Infineon Technologies AG').first()).toBeVisible();
  await expect(page.getByText('Allianz SE')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('port_v2'))).toBe(saved);
  // An own portfolio has no switch.
  await page.goto('/');
  await expect(page.getByText('Eigene AG').first()).toBeVisible();
  await expect(nav(page)).toHaveCount(0);
});

test('the language link keeps the sample portfolio', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/demo/dividendendepot');
  await page.getByRole('link', { name: /English/ }).first().click();
  await expect(page).toHaveURL(/\/en\/demo\/dividendendepot$/);
  await expect(value(page)).toHaveText('€40,993.70');
});

test('an unknown sample portfolio is not a page', async ({ page }) => {
  await page.goto('/demo/gibt-es-nicht');
  await expect.poll(() => page.locator('meta[name="robots"]').getAttribute('content')).toBe('noindex, follow');
});

test('the switch fits narrow phones and moves nothing when used', async ({ page }) => {
  for (const width of [320, 390, 600, 768]) {
    await page.setViewportSize({ width, height: 844 });
    for (const path of ['/demo', '/en/demo']) {
      await page.goto(path);
      await expect(nav(page)).toBeVisible();
      // While the splash covers the page, Playwright scrolls to get a click through.
      await expect(page.locator('#cx-apple-splash')).toHaveCount(0);
      const top = (await page.locator('.s-overview__hero').boundingBox()).y;
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${width} ${path}`).toBe(true);
      expect(await nav(page).evaluate(el => el.scrollWidth <= el.clientWidth && [...el.children].every(a => a.scrollWidth <= a.clientWidth)), `${width} ${path}`).toBe(true);
      await nav(page).getByRole('link', { name: 'Tech' }).click();
      await expect(value(page)).toContainText('26');
      expect((await page.locator('.s-overview__hero').boundingBox()).y).toBeCloseTo(top, 0);
    }
  }
});

test('the footer leads to the calculators and the sample portfolios', async ({ page }) => {
  await page.goto('/');
  const footer = page.locator('.cx-footer');
  await expect(footer.getByRole('link', { name: 'Finanzrechner' })).toHaveAttribute('href', '/rechner/');
  await expect(footer.getByRole('link', { name: 'Beispieldepots' })).toHaveAttribute('href', '/beispieldepots/');
  await page.goto('/en');
  await expect(footer.getByRole('link', { name: 'Calculators' })).toHaveAttribute('href', '/en/calculators/');
  await expect(footer.getByRole('link', { name: 'Sample portfolios' })).toHaveAttribute('href', '/en/sample-portfolios/');
});
