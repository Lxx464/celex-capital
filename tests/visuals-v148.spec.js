import { test, expect } from '@playwright/test';

const german = page => page.addInitScript(() => localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'de', refreshInterval: 0 })));

/** Labels in a row that touch each other. */
const overlaps = locator => locator.evaluateAll(els => {
  const boxes = els.map(e => e.getBoundingClientRect()).filter(b => b.width).sort((a, b) => a.left - b.left);
  return boxes.filter((b, i) => i && b.left < boxes[i - 1].right + 4).length;
});

for (const width of [320, 390, 768, 1280]) {
  test(`chart labels neither overlap nor leave the page at ${width}px`, async ({ page }) => {
    await german(page);
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['/demo', '/demo/verlauf', '/demo/simulation']) {
      await page.goto(path);
      const dates = page.locator('.chart-date');
      await expect(dates.first()).toBeVisible();
      expect(await overlaps(dates), path).toBe(0);
      if (path === '/demo') for (const range of ['1W', '1J', 'Max']) {
        await page.locator('.chart-pill', { hasText: range }).first().click();
        expect(await overlaps(dates), range).toBe(0);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), path).toBeLessThanOrEqual(0);
    }
  });
}

test('a new period never shows its dates on the line of the period before', async ({ page }) => {
  await german(page);
  await page.goto('/demo');
  await page.locator('.chart-pill', { hasText: '1W' }).first().click();
  await expect(page.locator('.chart-date').first()).toHaveText(/^\d\d\.\d\d\.$/);
  // Every state React commits, including those that last a single frame.
  await page.evaluate(() => {
    window.__dates = [];
    new MutationObserver(() => window.__dates.push([...document.querySelectorAll('.chart-date')].map(el => el.textContent)))
      .observe(document.querySelector('.chart-wrap'), { subtree: true, childList: true, characterData: true });
  });
  await page.locator('.chart-pill', { hasText: '1J' }).first().click();
  await expect(page.locator('.chart-date').first()).toHaveText(/^\d\d\.\d\d\.\d\d$/);
  await expect.poll(() => page.evaluate(() => window.__dates.length)).toBeGreaterThan(0);
  const day = text => { const [d, m, y] = text.split('.').map(Number); return Date.UTC(2000 + y, m - 1, d) / 86400000; };
  for (const dates of await page.evaluate(() => window.__dates)) {
    if (/^\d\d\.\d\d\.\d\d$/.test(dates[0])) expect(day(dates.at(-1)) - day(dates[0]), dates.join(' ')).toBeGreaterThan(200);
  }
});

test('each scale label sits on its line, and the line ends in a marker', async ({ page }) => {
  await german(page);
  await page.goto('/demo');
  const marks = page.locator('.chart-scale__mark'), lines = page.locator('.chart-grid i');
  await expect(marks.first()).toHaveText(/^\d\d\.\d00 €$/);
  await expect(lines).toHaveCount(await marks.count());
  for (let i = 0; i < await marks.count(); i++) {
    const a = await marks.nth(i).boundingBox(), b = await lines.nth(i).boundingBox();
    expect(Math.abs(a.y + a.height / 2 - b.y)).toBeLessThan(1.5);
  }
  await expect(page.locator('.chart-marker--last')).toBeVisible();
  await page.locator('.chart-svg').hover();
  await expect(page.locator('.chart-marker--last')).toHaveCount(0);
  await expect(page.locator('.chart-tooltip')).toBeVisible();
});

test('the scale is hidden in privacy mode like every other amount', async ({ page }) => {
  await german(page);
  await page.goto('/demo');
  await expect(page.locator('.chart-scale')).toBeVisible();
  await page.keyboard.press('p');
  await expect(page.locator('.chart-scale')).toHaveCSS('filter', /blur/);
});

test('months without a payment have no bar', async ({ page }) => {
  await german(page);
  await page.goto('/demo/dividenden');
  await expect(page.locator('.s-div__bars')).toBeVisible();
  // The bars grow in; their height counts once they have.
  await page.locator('.s-div__bars').evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished)));
  const heights = await page.locator('.s-div__bar-fill').evaluateAll(els => els.map(e => e.getBoundingClientRect().height));
  expect(heights).toHaveLength(12);
  expect(heights[0]).toBe(0);
  expect(heights[1]).toBeGreaterThanOrEqual(2);
});

test('phones load their own arrangement of the start picture, and only that one', async ({ page }) => {
  const seen = [];
  page.on('request', r => { const m = r.url().match(/\/landing\/(hero-chart[^/]+)$/); if (m) seen.push(m[1]); });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const img = page.locator('#app .lp-hero__shot img');
  await expect.poll(() => img.evaluate(el => el.complete && el.currentSrc)).toContain('hero-chart-phone-de-');
  await expect.poll(() => img.evaluate(el => el.clientWidth / el.clientHeight)).toBeCloseTo(358 / 430, 2);
  expect(seen.filter(name => !name.startsWith('hero-chart-phone-'))).toEqual([]);
  expect(new Set(seen).size).toBe(1);
});
