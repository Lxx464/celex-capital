import { test, expect } from '@playwright/test';

// Demo and dashboard clarity: value first, no doubled figures, benchmark
// reason, and mobile positions that lead with name, value and gain/loss.

async function demo(page, path = '/demo', lang = 'de') {
  await page.addInitScript(l => localStorage.setItem('app_settings_v2', JSON.stringify({ lang: l, showTicker: false })), lang);
  await page.route('**/yf*/**', route => route.fulfill({ status: 503, body: '{}' }));
  await page.goto(path);
}

test('overview leads with the value card; greeting is a quiet line below the figures', async ({ page }) => {
  await demo(page);
  const hero = page.locator('.s-overview__hero');
  await expect(hero).toBeVisible();
  // One summary only: the KPI bar would repeat value, day change and gain.
  await expect(page.locator('.kpibar')).toBeHidden();
  // No separate greeting headline in front of the figures.
  await expect(page.locator('.s-overview__hello')).toHaveCount(0);
  const box = await hero.boundingBox();
  expect(box.y).toBeLessThan(330);
  const numeral = await page.locator('.s-overview__numeral').boundingBox();
  const greeting = await page.locator('.s-overview__date').boundingBox();
  expect(greeting.y).toBeGreaterThan(numeral.y);
  // Explanatory labels are set in the UI face, numbers stay monospaced.
  expect(await page.locator('.s-overview__delta-lbl').first().evaluate(el => getComputedStyle(el).fontFamily)).not.toMatch(/mono/i);
  expect(await page.locator('.s-overview__numeral').evaluate(el => getComputedStyle(el).fontFamily)).toMatch(/mono/i);
});

for (const [lang, text] of [['de', /Demo nicht wählbar/], ['en', /not available in the demo/i]]) {
  test(`demo explains why benchmarks cannot be chosen (${lang})`, async ({ page }) => {
    await demo(page, '/demo', lang);
    const note = page.locator('.chart-compare__note');
    await expect(note).toBeVisible();
    await expect(note).toHaveText(text);
    const sp = page.locator('.chart-compare .chart-pill', { hasText: 'S&P 500' });
    await expect(sp).toBeDisabled();
    await expect(sp).toHaveAttribute('aria-describedby', await note.getAttribute('id'));
  });
}

test('mobile positions lead with name, value and gain/loss; details are labelled', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await demo(page, '/demo/positionen', 'de');
  const card = page.locator('.h-card').first();
  await expect(card).toBeVisible();
  await expect(card.locator('.h-card__name')).not.toBeEmpty();
  await expect(card.locator('.h-card__val')).toContainText('€');
  await expect(card.locator('.h-card__eur')).toContainText('€');
  await expect(card.locator('.h-card__pct')).toContainText('%');
  const toggle = card.locator('.h-card__row');
  await expect(card.locator('.h-card__more')).toHaveText('Details');
  await expect(toggle).toHaveAttribute('aria-label', /Details zu .+ ein- oder ausklappen/);
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(card.locator('.h-card__more')).toHaveText('Weniger');
  await expect(card.locator('.h-detail')).toContainText('ISIN');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test('demo and own portfolio stay separate and the demo status bar has no CSV stamp', async ({ page }) => {
  await demo(page);
  await expect(page.locator('.statusbar')).not.toContainText('CSV');
  expect(await page.evaluate(() => localStorage.getItem('port_v2'))).toBeNull();
});
