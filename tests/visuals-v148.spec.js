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
  const heights = await page.locator('.s-div__bar-fill').evaluateAll(els => els.map(e => e.getBoundingClientRect().height));
  expect(heights).toHaveLength(12);
  expect(heights[0]).toBe(0);
  expect(heights[1]).toBeGreaterThanOrEqual(2);
});
