const { test, expect } = require('@playwright/test');

const EN = () => localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', showTicker: false }));
const NO_WEBGL = () => {
  const original = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
    return /webgl/.test(kind) ? null : original.call(this, kind, ...args);
  };
};

test('hero sculpture: the position tape works by keyboard and the card shows exact sample figures', async ({ page }) => {
  await page.addInitScript(EN);
  await page.goto('/');
  await expect(page.locator('#sculpture-title')).toContainText('Your portfolio.');
  const tape = page.getByRole('group', { name: /Sample portfolio/ });
  const chips = tape.getByRole('button');
  await expect(chips).toHaveCount(8);
  await chips.first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(chips.nth(1)).toBeFocused();
  await page.keyboard.press('End');
  await expect(chips.last()).toBeFocused();
  await page.keyboard.press('Home');
  await expect(chips.first()).toBeFocused();
  const bond = tape.getByRole('button', { name: /iShares Core € Corp Bond/ });
  await bond.focus();
  await page.keyboard.press('Enter');
  await expect(bond).toHaveAttribute('aria-pressed', 'true');
  const card = page.locator('.sculpture__card');
  // Largest demo position: a bond ETF bought for 5,920 € and worth 5,610 € today.
  await expect(card).toContainText('iShares Core € Corp Bond');
  await expect(card).toContainText('€5,610.00');
  await expect(card).toContainText('€5,920.00');
  await expect(card).toContainText('−5.24%');
  await expect(card).toContainText('−€310.00');
  await expect(card).toContainText('Sample data');
  await page.keyboard.press('Escape');
  await expect(bond).toHaveAttribute('aria-pressed', 'false');
  expect(await page.evaluate(() => localStorage.getItem('port_v2'))).toBeNull();
});

test('on a phone the 3D chunk waits for real input; until then the drawn sculpture stands in', async ({ page }) => {
  // Fast desktops intentionally preload when idle. Phone widths use the input-only tier.
  await page.setViewportSize({ width: 390, height: 844 });
  const chunks = [];
  page.on('request', request => { if (/PortfolioSculpture|react-three-fiber/.test(request.url())) chunks.push(request.url()); });
  await page.addInitScript(EN);
  await page.goto('/');
  await expect(page.locator('.sculpture__fallback')).toBeVisible();
  await page.waitForTimeout(1500);
  expect(chunks).toEqual([]);
  await expect(page.locator('.sculpture canvas')).toHaveCount(0);
  await page.mouse.move(10, 10);
  await page.mouse.move(300, 300, { steps: 4 });
  const webgl = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'));
  if (webgl) {
    await expect(page.locator('.sculpture__webgl.is-ready')).toBeAttached({ timeout: 20000 });
    await expect(page.locator('.sculpture__fallback')).toHaveClass(/is-hidden/);
  } else {
    await page.waitForTimeout(2000);
    await expect(page.locator('.sculpture__fallback')).toBeVisible();
  }
});

test('import jump moves keyboard focus and the CSV import still works', async ({ page }) => {
  await page.goto('/');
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

test('without WebGL the hero shows the drawn sculpture and stays interactive', async ({ page }) => {
  await page.addInitScript(NO_WEBGL);
  await page.addInitScript(EN);
  await page.goto('/');
  const fallback = page.locator('.sculpture__fallback');
  await expect(fallback).toBeVisible();
  await page.waitForTimeout(2500);
  await expect(page.locator('.sculpture canvas')).toHaveCount(0);
  await expect(fallback).not.toHaveClass(/is-hidden/);
  await page.getByRole('group', { name: /Sample portfolio/ }).getByRole('button').nth(2).click();
  await expect(page.locator('.sculpture__card')).toContainText('Sample data');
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
    for (const part of heading) await expect(page.locator('#sculpture-title')).toContainText(part);
    await expect(page.locator('.sculpture')).toHaveClass(/sculpture--still/);
    await expect(page.locator('.sculpture__still-legend')).toBeVisible();
    await expect(page.locator('.anatomy__sample')).toHaveText(sample);
    const overflow = await page.locator('.s-import').evaluate(root => ({ actual: root.scrollWidth, available: root.clientWidth }));
    expect(overflow.actual).toBeLessThanOrEqual(overflow.available);
    const chips = page.locator('.sculpture__chip');
    await chips.first().focus();
    await page.keyboard.press('End');
    await expect(chips.last()).toBeFocused();
  });
}

test('the landing, sculpture and anatomy make no third-party requests and throw no errors', async ({ page }) => {
  const external = [];
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (/^https?:/.test(request.url()) && !['localhost', '127.0.0.1'].includes(new URL(request.url()).hostname)) external.push(request.url());
  });
  await page.addInitScript(EN);
  await page.goto('/');
  await page.locator('.sculpture__chip').nth(3).click();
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

for (const [w, h, motion] of [[360, 740, 'no-preference'], [390, 844, 'reduce'], [1440, 900, 'reduce']]) {
  test(`hero: the drawn pillars never sit behind the intro text (${w}×${h}, ${motion})`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.emulateMedia({ reducedMotion: motion });
    await page.addInitScript(EN);
    await page.goto('/');
    await page.waitForTimeout(2200); // entrance done
    const box = await page.evaluate(() => {
      const copy = document.querySelector('.sculpture__copy').getBoundingClientRect();
      let top = Infinity, left = Infinity;
      document.querySelectorAll('.sculpture__fallback .sf-pillar polygon').forEach(p => {
        const r = p.getBoundingClientRect();
        if (r.height > 0) { top = Math.min(top, r.top); left = Math.min(left, r.left); }
      });
      return { copyBottom: copy.bottom, copyRight: copy.right, top, left };
    });
    // Stacked: below the text. Side by side: right of it.
    if (w < 900) expect(box.top).toBeGreaterThanOrEqual(box.copyBottom - 1);
    else expect(box.left).toBeGreaterThanOrEqual(box.copyRight - 1);
  });
}

test('3D scenes log no three.js deprecation warnings', async ({ page }) => {
  const logs = [];
  page.on('console', m => { if (['warning', 'error'].includes(m.type())) logs.push(m.text()); });
  await page.addInitScript(EN);
  await page.goto('/');
  await page.mouse.move(100, 100);
  await page.mouse.move(300, 240); // first interaction loads the sculpture
  await expect(page.locator('.sculpture__canvas canvas, canvas.sculpture__canvas').first()).toBeAttached({ timeout: 15000 });
  await page.locator('.cx-footer').scrollIntoViewIfNeeded(); // footer terrain is a second R3F root
  await page.waitForTimeout(1500);
  expect(logs.filter(text => /THREE\./.test(text))).toEqual([]);
});

test('v129: real screenshot beside the headline, proof line with the GitHub link', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'de', refreshInterval: 0 })));
  await page.goto('/');
  const shot = page.locator('#app .sculpture__shot');
  await expect(shot).toBeVisible();
  await expect(shot.locator('.sculpture__shot-tag')).toHaveText('Beispieldaten');
  await expect(shot.locator('img')).toHaveAttribute('src', '/landing/demo-overview-de-1200.webp');
  expect(await shot.locator('img').evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
  // the screenshot sits beside the headline, not over it
  const title = await page.locator('#sculpture-title').boundingBox();
  const frame = await shot.locator('.sculpture__shot-frame').boundingBox();
  expect(frame.x).toBeGreaterThan(title.x + title.width);
  const link = page.locator('#app .landing-proof__link');
  await expect(link).toHaveAttribute('href', 'https://github.com/Lxx464/celex-capital');
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAccessibleName(/Open Source auf GitHub/);
  await expect(page.locator('#app .landing-proof')).toContainText('Daten bleiben im Browser');
  // once the scroll story starts, the sculpture takes over
  await page.locator('#app .app-shell__scroll').evaluate(el => { el.scrollTop = 600; });
  await expect(page.locator('#app .sculpture')).not.toHaveAttribute('data-phase', '0');
  await expect(shot).toBeHidden();
});
