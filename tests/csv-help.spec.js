import { test, expect } from '@playwright/test';
import { parsePortfolioCSV } from '../src/lib/csv.js';

const helpPath = '/hilfe/portfolio-csv-import/';
const helpPathEn = '/en/help/import-portfolio-csv/';
const canonical = `https://celexstrategy.com${helpPath}`;

test('CSV help delivers the complete German article without JavaScript', async ({ browser, request }) => {
  const response = await request.get(helpPath);
  expect(response.ok()).toBe(true);
  expect(await response.text()).toContain('Depot aus Excel importieren: mit CSV-Vorlage zu Celex');
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(helpPath);
  await expect(page).toHaveTitle('Depot aus Excel importieren: CSV-Vorlage | Celex');
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h2')).toHaveCount(7);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical);
  await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
  await expect(page.getByText('Kursfunktionen verwenden externe Datenquellen', { exact: false })).toBeVisible();
  await page.reload();
  await expect(page.locator('h1')).toContainText('Depot aus Excel importieren');
  await context.close();
});

for (const [path, template, sample] of [
  [helpPath, 'celex-bestandsvorlage.csv', 'celex-testbestand.csv'],
  [helpPathEn, 'celex-portfolio-template.csv', 'celex-sample-portfolio.csv'],
]) test(`both downloadable CSV files on ${path} work with the actual holdings parser`, async ({ page, request }) => {
  await page.goto(path);
  for (const filename of [template, sample]) {
    const link = page.locator(`a[download][href="./${filename}"]`);
    await expect(link).toHaveCount(1);
    const [download] = await Promise.all([page.waitForEvent('download'), link.click()]);
    expect(download.suggestedFilename()).toBe(filename);
    expect(await download.failure()).toBeNull();
    const response = await request.get(path + filename);
    expect(response.ok()).toBe(true);
    const text = await response.text();
    expect(text.charCodeAt(0)).toBe(0xfeff);
    const rows = parsePortfolioCSV(text);
    if (filename === template) {
      expect(rows).toEqual([]);
      // The same file with the example row renamed reads as one holding.
      const filled = parsePortfolioCSV(text.replace(/(Beispielzeile|Example row)[^;,]*/, 'Test ETF'));
      expect(filled).toHaveLength(1);
      expect(filled[0]).toMatchObject({ name: 'Test ETF', isin: 'IE00B4L5Y983', qty: 10, price: 100, buyPrice: 80, value: 1000 });
    }
    else {
      expect(rows.map(row => row.qty)).toEqual([10, 5]);
      expect(rows.reduce((sum, row) => sum + row.value, 0)).toBe(1250);
      expect(rows.reduce((sum, row) => sum + row.buyCost, 0)).toBe(1000);
    }
  }
});

test('help is linked from the app, listed once in the sitemap, and fits a phone', async ({ page, request }) => {
  // The footer links the guide in the app's language: German for German, English otherwise.
  await page.goto('/en');
  await expect(page.locator(`.cx-footer a[href="${helpPathEn}"]`)).toBeAttached();
  await page.evaluate(() => localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'de' })));
  await page.goto('/');
  await expect(page.locator(`.cx-footer a[href="${helpPath}"]`)).toBeAttached();
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap.split(`<loc>${canonical}</loc>`)).toHaveLength(2);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(helpPath);
  await expect(page.locator('h1')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  for (const link of await page.locator('.help-actions a').all()) {
    expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
  }
});

test('visiting the help page does not replace the offline app shell', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise(resolve => navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }));
    }
  });
  for (const path of [helpPath, helpPathEn, '/hilfe/comdirect-depot-importieren/', '/en/help/import-comdirect/']) {
    await page.goto(path);
    await expect(page.locator('.help-article h1')).toBeVisible();
    await page.waitForTimeout(100);
  }
  const shell = await page.evaluate(async () => (await caches.match('/'))?.text());
  expect(shell).toContain('<div id="app"');
  expect(shell).not.toContain('help-article');
});


test('step navigation works without JavaScript and leads to the matching instructions', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto(helpPath);
  const navigation = page.getByRole('navigation', { name: 'Schritte zum Depotimport' });
  const links = await navigation.locator('a').all();
  expect(links).toHaveLength(7);
  for (const link of links) {
    const target = await link.getAttribute('href');
    await link.click();
    await expect(page).toHaveURL(new RegExp(`${target}$`));
    const heading = page.locator(target);
    await expect(heading).toHaveCount(1);
    const box = await heading.boundingBox();
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeLessThan(844);
  }
  await expect(page.getByRole('link', { name: 'Positionsliste in der Demo ansehen' })).toHaveAttribute('href', '/demo/positionen');
  await context.close();
});
