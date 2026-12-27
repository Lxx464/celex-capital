import { test, expect } from '@playwright/test';

// The Apple look (src/styles/11-apple.css): opaque cards on a dark canvas, glass only on what floats above them.
const open = async (page, path = '/demo') => {
  await page.addInitScript(() => localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'de', refreshInterval: 0, showTicker: false })));
  await page.goto(path);
  await expect(page.locator('#cx-apple-splash')).toHaveCount(0);
  await expect(page.locator('.screen-intro h1')).toBeVisible();
};
const blur = locator => locator.evaluate(el => getComputedStyle(el).backdropFilter);

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('the tab bar floats above the page and search opens beside it', async ({ page }) => {
    await open(page);
    const bar = page.locator('.mobilenav__bar');
    const box = await bar.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(12);
    expect(box.y + box.height).toBeLessThanOrEqual(844 - 8);
    expect(await blur(bar)).toContain('blur');
    for (const tab of await bar.getByRole('button').all()) expect((await tab.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await page.locator('.mobilenav').getByRole('button', { name: 'Globale Suche' }).click();
    await expect(page.getByRole('dialog', { name: 'Globale Suche' })).toBeVisible();
  });

  test('the title moves into the top bar once the large one has scrolled away', async ({ page }) => {
    await open(page, '/demo/positionen');
    const title = page.locator('.contextbar__title');
    await expect(title).toHaveCSS('opacity', '0');
    await page.locator('.app-shell__scroll').evaluate(el => { el.scrollTop = 300; });
    await expect(title).toHaveCSS('opacity', '1');
    await expect(title).toHaveText('Positionen');
    const top = await page.locator('.topbar').evaluate(el => el.getBoundingClientRect().top - el.parentElement.getBoundingClientRect().top);
    expect(Math.abs(top)).toBeLessThanOrEqual(1);
  });

  test('the last footer line clears the tab bar', async ({ page }) => {
    await open(page);
    const scroller = page.locator('.app-shell__scroll');
    const last = page.locator('.cx-footer__bottom');
    await expect.poll(async () => {
      await scroller.evaluate(el => { el.scrollTop = el.scrollHeight; });
      const foot = await last.boundingBox(), bar = await page.locator('.mobilenav__bar').boundingBox();
      return foot.y + foot.height <= bar.y;
    }).toBe(true);
  });
});

test('content is opaque, borderless and rounded; figures share the text typeface', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const card = page.locator('.cx-panel').first();
  await expect(card).toHaveCSS('border-top-width', '0px');
  // A squircle needs a larger radius to look as round as a 20px circle.
  const squircle = await page.evaluate(() => CSS.supports('corner-shape', 'squircle'));
  await expect(card).toHaveCSS('border-top-left-radius', squircle ? '32px' : '20px');
  if (squircle) expect(await card.evaluate(el => getComputedStyle(el).cornerShape)).toMatch(/squircle|superellipse\(2\)/);
  expect(await blur(card)).toBe('none');
  expect(await page.locator('.s-overview__numeral').evaluate(el => getComputedStyle(el).fontFamily)).toMatch(/^"?Inter/);
  expect(await page.evaluate(() => performance.getEntriesByType('resource').filter(r => /martian/.test(r.name)).length)).toBe(0);
});

test('reduced transparency and increased contrast replace glass with solid bars', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const cdp = await page.context().newCDPSession(page);
  for (const feature of [{ name: 'prefers-reduced-transparency', value: 'reduce' }, { name: 'prefers-contrast', value: 'more' }]) {
    await cdp.send('Emulation.setEmulatedMedia', { features: [feature] });
    await open(page);
    const bar = page.locator('.mobilenav__bar');
    expect(await blur(bar), feature.name).toBe('none');
    expect(await bar.evaluate(el => getComputedStyle(el).backgroundColor), feature.name).toMatch(/^rgb\(/);
  }
});

for (const width of [600, 700, 768, 1024]) {
  test(`no screen is wider than the window at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['', '/positionen', '/verlauf', '/allokation', '/dividenden', '/simulation', '/news']) {
      await open(page, '/demo' + path);
      expect(await page.locator('.app-shell__scroll').evaluate(el => el.scrollWidth - el.clientWidth), path).toBeLessThanOrEqual(1);
    }
  });
}

test('the title keeps its distance from the price band', async ({ page }) => {
  await page.route(/\/yf[12]\//, route => route.fulfill({ status: 503, body: '{}' }));
  await page.addInitScript(() => {
    localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'de', refreshInterval: 0, showTicker: true }));
    localStorage.setItem('port_v2', JSON.stringify([{ name: 'SAP SE', isin: 'DE0007164600', wkn: '', type: 'Asset', qty: 10, buyPrice: 100, buyCost: 1000, price: 200, value: 2000, gainEur: 1000, gainPct: 100, priceDate: '' }]));
  });
  for (const width of [320, 390, 700, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/positionen');
    await expect(page.locator('.tickerband')).toBeVisible();
    await expect(page.locator('#cx-apple-splash')).toHaveCount(0);
    const gap = await page.evaluate(() => document.querySelector('.screen-intro .workspace-toolbar').getBoundingClientRect().top - document.querySelector('.tickerband').getBoundingClientRect().bottom);
    expect(gap, `at ${width}`).toBeGreaterThanOrEqual(12);
  }
});
