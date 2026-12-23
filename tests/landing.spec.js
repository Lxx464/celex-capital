const { test, expect } = require('@playwright/test');

const EN = () => localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', showTicker: false }));
test('import jump moves keyboard focus and the CSV import still works', async ({ page }) => {
  await page.goto('/en');
  await page.getByRole('button', { name: 'Set up your portfolio' }).click();
  await expect(page.locator('.s-import-dock')).toBeFocused();
  await page.locator('.s-import input[type=file]').setInputFiles({
    name: 'portfolio.csv', mimeType: 'text/csv',
    buffer: Buffer.from('Bezeichnung;ISIN;Bestand;Einstandskurs;Einstandswert;Kurs;Wert\nApple;US0378331005;10;100,00;1000,00;150,00;1500,00'),
  });
  await page.getByRole('button', { name: 'Confirm import', exact: true }).click();
  await expect(page.locator('.s-overview__hero')).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('port_v2')).length)).toBe(1);
});

for (const [lang, heading, sample] of [
  ['de', ['Dein Portfolio.', 'Eine klare Perspektive.'], 'Beispieldaten'],
  ['en', ['Your portfolio.', 'One clear perspective.'], 'Sample data'],
  ['zh', ['你的投资组合。', '一个清晰的视角。'], '示例数据'],
]) {
  test(`mobile landing is localized and usable with reduced motion: ${lang}`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(value => localStorage.setItem('app_settings_v2', JSON.stringify({ lang: value })), lang);
    await page.goto('/');
    for (const part of heading) await expect(page.locator('#hero-title')).toContainText(part);
    await expect(page.locator('.anatomy__sample')).toHaveText(sample);
    const overflow = await page.locator('#app .s-import').evaluate(root => ({ actual: root.scrollWidth, available: root.clientWidth }));
    expect(overflow.actual).toBeLessThanOrEqual(overflow.available);
  });
}

test('the landing and anatomy make no third-party requests and throw no errors', async ({ page }) => {
  const external = [];
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (/^https?:/.test(request.url()) && !['localhost', '127.0.0.1'].includes(new URL(request.url()).hostname)) external.push(request.url());
  });
  await page.addInitScript(EN);
  await page.goto('/');
  await page.locator('.anatomy').scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: 'Where your money is concentrated' }).click();
  await page.waitForTimeout(500);
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
});

test('anatomy: picking a feature lights its part of the window and opens that demo screen without saving', async ({ page }) => {
  await page.route('**/yf*/**', route => route.fulfill({ status: 503, body: '{}' }));
  await page.addInitScript(EN);
  await page.goto('/');
  const anatomy = page.locator('.anatomy');
  await anatomy.scrollIntoViewIfNeeded();
  await expect(anatomy).toHaveAttribute('data-active', 'overview');
  await expect(anatomy.locator('.anatomy__part--overview')).toHaveClass(/is-active/);
  await expect(anatomy.locator('.anatomy__part--overview')).toContainText('28,193.00');
  // Clicking a part of the window chooses it, too.
  await anatomy.locator('.anatomy__part--allocation').click();
  await expect(anatomy.getByRole('button', { name: 'Where your money is concentrated' })).toHaveAttribute('aria-pressed', 'true');
  // Privacy blurs every amount in the window, as the app's privacy mode does.
  await anatomy.getByRole('button', { name: 'Hide amounts with one key' }).click();
  await expect(anatomy.locator('.anatomy__window')).toHaveClass(/privacy-on/);
  const pick = anatomy.getByRole('button', { name: 'When each dividend arrives' });
  await pick.focus();
  await page.keyboard.press('ArrowDown');
  await expect(anatomy).toHaveAttribute('data-active', 'privacy');
  await pick.click();
  await expect(pick).toHaveAttribute('aria-pressed', 'true');
  await anatomy.locator('.anatomy__detail:not([hidden])').getByRole('button', { name: 'View with sample data' }).click();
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

test('hero: picture of the sample portfolio beside the headline, proof line with the GitHub link, no 3D', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'de', refreshInterval: 0 })));
  await page.goto('/');
  const shot = page.locator('#app .lp-hero__shot');
  await expect(shot).toBeVisible();
  await expect(shot.locator('.lp-hero__shot-note')).toHaveText('Beispieldaten');
  await expect(shot.locator('img')).toHaveAttribute('src', '/landing/hero-chart-de-1448.webp');
  await expect.poll(() => shot.locator('img').evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
  // the picture sits beside the headline, not over it
  const title = await page.locator('#hero-title').boundingBox();
  const frame = await shot.locator('img').boundingBox();
  expect(frame.x).toBeGreaterThan(title.x + title.width);
  const link = page.locator('#app .landing-proof__link');
  await expect(link).toHaveAttribute('href', 'https://github.com/Lxx464/celex-capital');
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAccessibleName(/Open Source auf GitHub/);
  await expect(page.locator('#app .landing-proof')).toContainText('Daten bleiben im Browser');
  // v131: no sticky scroll stage; the hero scrolls away like any section
  await page.locator('#app .app-shell__scroll').evaluate(el => { el.scrollTop = 1000; });
  await expect(shot).not.toBeInViewport();
  await expect(page.locator('canvas')).toHaveCount(0);
});

for (const [w, h] of [[360, 740], [390, 844], [768, 1024], [1024, 768]]) {
  test(`hero stacks without overlap or sideways scroll (${w}×${h})`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.addInitScript(EN);
    await page.goto('/');
    await expect(page.locator('#cx-boot')).toHaveCount(0);
    const proof = await page.locator('#app .landing-proof').boundingBox();
    const img = await page.locator('#app .lp-hero__shot-img').boundingBox();
    expect(img.y).toBeGreaterThanOrEqual(proof.y + proof.height);
    expect(img.x + img.width).toBeLessThanOrEqual(w);
    expect(await page.locator('.s-import').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
  });
}
