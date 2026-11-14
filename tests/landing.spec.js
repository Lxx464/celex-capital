const { test, expect } = require('@playwright/test');

test('preview periods and keyboard exploration update sample values without saving a portfolio', async ({ page }) => {
  await page.goto('/');
  const preview = page.getByRole('region', { name: 'Explore a portfolio' });
  await expect(preview.getByText('Sample data')).toBeVisible();
  await expect(preview.locator('.landing-preview__return')).toContainText('+24.68');
  await preview.getByRole('button', { name: '1 month', exact: true }).click();
  await expect(preview.locator('.landing-preview__return')).toContainText('+5.48');
  const slider = preview.getByRole('slider', { name: 'Explore performance' });
  await slider.focus();
  await slider.press('Home');
  await expect(preview.locator('.landing-preview__value')).toHaveText('118,200 EUR');
  await expect(preview.locator('.landing-preview__return')).toHaveClass(/is-flat/);
  await slider.press('ArrowRight');
  await expect(preview.locator('.landing-preview__value')).toHaveText('119,800 EUR');
  await preview.getByRole('button', { name: 'All time', exact: true }).click();
  await expect(slider).toHaveValue('11');
  await expect(preview.locator('.landing-preview__return')).toContainText('+55.85');
  expect(await page.evaluate(() => localStorage.getItem('port_v2'))).toBeNull();
  await preview.getByRole('button', { name: 'Open demo', exact: true }).click();
  await expect(page).toHaveURL(/\/demo/);
  await expect(page.locator('.kpibar')).toBeVisible();
});

test('import jump moves keyboard focus and the CSV import still works', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start with your portfolio' }).click();
  await expect(page.locator('.s-import-dock')).toBeFocused();
  await page.locator('.s-import input[type=file]').setInputFiles({
    name: 'portfolio.csv', mimeType: 'text/csv',
    buffer: Buffer.from('Bezeichnung;ISIN;Bestand;Einstandskurs;Einstandswert;Kurs;Wert\nApple;US0378331005;10;100,00;1000,00;150,00;1500,00'),
  });
  await page.getByRole('button', { name: 'Confirm import', exact: true }).click();
  await expect(page.locator('.kpibar')).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('port_v2')).length)).toBe(1);
});

test('spatial view fails gracefully without WebGL and chart remains usable', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return /webgl/.test(kind) ? null : original.call(this, kind, ...args);
    };
  });
  await page.goto('/');
  const button = page.getByRole('button', { name: 'Spatial view' });
  await button.click();
  await expect(page.getByText('Spatial view is unavailable here.', { exact: false })).toBeVisible();
  await button.click();
  await expect(page.locator('.landing-preview__trace')).toBeVisible();
});

for (const [lang, heading, sample] of [
  ['de', 'Mehrere Depots. Eine App.', 'Beispieldaten'],
  ['en', 'Several portfolios. One app.', 'Sample data'],
  ['zh', '多个证券账户， 一个应用。', '示例数据'],
]) {
  test(`mobile landing is localized and usable with reduced motion: ${lang}`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(value => localStorage.setItem('app_settings_v2', JSON.stringify({ lang: value })), lang);
    await page.goto('/');
    await expect(page.locator('.s-import-hero__title')).toHaveText(heading);
    await expect(page.locator('.landing-preview__sample')).toHaveText(sample);
    await expect(page.locator('.s-import-hero__title')).toHaveCSS('opacity', '1');
    const overflow = await page.locator('.s-import').evaluate(root => ({ actual: root.scrollWidth, available: root.clientWidth }));
    expect(overflow.actual).toBeLessThanOrEqual(overflow.available);
    const slider = page.getByRole('slider');
    await slider.focus();
    await slider.press('Home');
    await expect(slider).toHaveValue('0');
  });
}

test('the landing and spatial interaction make no third-party requests', async ({ page }) => {
  const external = [];
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (/^https?:/.test(request.url()) && !['localhost', '127.0.0.1'].includes(new URL(request.url()).hostname)) external.push(request.url());
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Spatial view' }).click();
  await expect(page.locator('.landing-preview__space canvas, .landing-preview__fallback')).toBeVisible();
  await page.getByRole('button', { name: '1 month', exact: true }).click();
  await page.getByRole('button', { name: 'Spatial view' }).click();
  await expect(page.locator('.landing-preview__trace')).toBeVisible();
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
});

test('the start-page tour opens the matching demo screen without saving anything', async ({ page }) => {
  await page.route('**/yf*/**', route => route.fulfill({ status: 503, body: '{}' }));
  await page.addInitScript(() => localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', showTicker: false })));
  await page.goto('/');
  const cards = page.locator('.tour-card');
  await expect(cards).toHaveCount(3);
  await expect(cards.first()).toContainText('↘ −');
  await cards.nth(1).click();
  await expect(page).toHaveURL(/\/demo\/dividenden$/);
  expect(await page.evaluate(() => localStorage.getItem('port_v2'))).toBeNull();
});

for (const [lang, cta, csv, manual, guide] of [
  ['de', 'Eigenes Depot importieren', 'Datei importieren', 'Positionen manuell eintragen', 'Import-Anleitung ansehen'],
  ['en', 'Import your own portfolio', 'Import file', 'Enter positions manually', 'View import instructions'],
  ['zh', '导入自己的组合', '导入文件', '手动录入持仓', '查看导入指南'],
]) {
  for (const [view, size] of [['desktop', { width: 1280, height: 800 }], ['mobile', { width: 375, height: 812 }]]) {
    test(`demo CTA lands on both import options, format hint and guide link without touching own data: ${lang} ${view}`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.route('**/yf*/**', route => route.fulfill({ status: 503, body: '{}' }));
      await page.addInitScript(value => localStorage.setItem('app_settings_v2', JSON.stringify({ lang: value, showTicker: false })), lang);
      await page.goto('/demo');
      await page.getByRole('button', { name: cta }).click();
      const dock = page.locator('.s-import-dock');
      await expect(dock).toBeFocused();
      for (const name of [csv, manual]) await expect(dock.getByRole('button', { name, exact: true })).toBeInViewport();
      await expect(dock.locator('.s-import__note')).toBeInViewport();
      expect(await page.evaluate(() => [localStorage.getItem('port_v2'), localStorage.getItem('port_synced')])).toEqual([null, null]);
      await dock.getByRole('button', { name: guide, exact: true }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
    });
  }
}
