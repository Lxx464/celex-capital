import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { BROKER_HELP_PATHS } from './broker-help-paths.js';

const ORIGIN = 'https://celexstrategy.com';

for (const path of BROKER_HELP_PATHS) {
  test(`broker guide ${path} is complete without JavaScript`, async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    const response = await page.goto(path);
    expect(response.ok()).toBe(true);
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', ORIGIN + path);
    await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
    const title = await page.title();
    expect(title.length).toBeLessThanOrEqual(60);
    const desc = await page.locator('meta[name="description"]').getAttribute('content');
    expect(desc.length).toBeLessThanOrEqual(160);
    // Every other broker guide and the general CSV guide are linked.
    for (const other of [...BROKER_HELP_PATHS.filter(p => p !== path), '/hilfe/portfolio-csv-import/']) {
      await expect(page.locator(`a[href="${other}"]`).first()).toBeAttached();
    }
    await context.close();
  });
}

test('broker guides fit a phone and their template link downloads', async ({ page, request }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of BROKER_HELP_PATHS) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    for (const link of await page.locator('.help-actions a').all()) {
      expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
    }
  }
  const tpl = await request.get('/hilfe/portfolio-csv-import/celex-bestandsvorlage.csv');
  expect(tpl.ok()).toBe(true);
});

test('broker guides are listed once in the sitemap and linked from the CSV guide', async ({ page }) => {
  const sitemap = fs.readFileSync('public/sitemap.xml', 'utf8');
  for (const path of BROKER_HELP_PATHS) expect(sitemap.split(`<loc>${ORIGIN}${path}</loc>`)).toHaveLength(2);
  await page.goto('/hilfe/portfolio-csv-import/');
  for (const path of BROKER_HELP_PATHS) await expect(page.locator(`a[href="${path}"]`)).toBeAttached();
});
