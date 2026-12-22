import { test, expect } from '@playwright/test';

// v119: the start page paints a static copy of the hero (scripts/boot-hero.mjs,
// public/boot.js) before the app's JavaScript runs. It must sit exactly where
// React puts the real hero, or the hand-over would jump.
const PARTS = ['.lp-hero__eyebrow', '.lp-hero__title', '.lp-hero__sub', '.lp-hero__actions', '.landing-proof', '.lp-hero__shot-img', '.lp-hero__shot-note'];
const rects = ([root, parts]) => parts.map(s => {
  const el = document.querySelector(`${root} ${s}`);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return r.width ? [r.left, r.top, r.width, r.height] : null;
});
const APP_JS = /\/assets\/app-[^/]+\.js$/;
const setLang = lang => localStorage.setItem('app_settings_v2', JSON.stringify({ lang, refreshInterval: 0 }));

for (const lang of ['de', 'en', 'zh']) {
  for (const [width, height] of [[412, 823], [1350, 940]]) {
    test(`static hero matches the app hero (${lang}, ${width}x${height})`, async ({ browser }) => {
      const ctx = await browser.newContext({ viewport: { width, height } });
      await ctx.addInitScript(setLang, lang);

      const before = await ctx.newPage();
      await before.route(APP_JS, r => r.abort());
      await before.goto('/');
      await expect(before.locator('#cx-boot')).toBeVisible();
      await expect(before.locator('#cx-apple-splash')).toHaveCount(0);
      expect(await before.evaluate(() => document.documentElement.lang)).toBe(lang);
      const boot = await before.evaluate(rects, ['#cx-boot', PARTS]);

      const page = await ctx.newPage();
      await page.goto('/');
      await expect(page.locator('#cx-boot')).toHaveCount(0);
      const app = await page.evaluate(rects, ['#app', PARTS]);

      PARTS.forEach((part, i) => {
        expect(app[i] === null, part).toBe(boot[i] === null);
        if (!app[i]) return;
        boot[i].forEach((v, k) => expect(Math.abs(v - app[i][k]), `${part} [${k}]`).toBeLessThanOrEqual(1));
      });
      // Same text: the copy is built from the same translations.
      for (const s of ['.lp-hero__title', '.lp-hero__sub']) {
        const text = await page.locator(`#app ${s}`).first().textContent();
        expect(await before.locator(`#cx-boot ${s}`).textContent()).toBe(text);
      }
      await ctx.close();
    });
  }
}

test('boot.js picks the same language as the app on a first visit', async ({ browser }) => {
  const portfolio = () => localStorage.setItem('port_v2', JSON.stringify([{ isin: 'US0378331005', name: 'Apple', qty: 1, price: 100, value: 100 }]));
  for (const [locale, path, init, lang] of [
    ['en-US', '/', null, 'de'], ['en-US', '/en', null, 'en'], ['zh-CN', '/', null, 'zh'],
    ['en-US', '/demo', null, 'de'], ['de-DE', '/en/demo/verlauf', null, 'en'], ['en-US', '/', portfolio, 'en'], ['de-DE', '/', portfolio, 'de'],
  ]) {
    const ctx = await browser.newContext({ locale });
    if (init) await ctx.addInitScript(init);
    const page = await ctx.newPage();
    const chunks = [];
    page.on('request', r => { const m = r.url().match(/\/assets\/(de|en|zh)-[^/]+\.js$/); if (m) chunks.push(m[1]); });
    await page.goto(path);
    await expect(page.locator('#app-fallback')).toHaveCount(0);
    await expect(page.locator('html'), `${locale} ${path}`).toHaveAttribute('lang', lang);
    // One language downloaded: boot.js preloaded the one the app then asked for.
    expect([...new Set(chunks)], `${locale} ${path}`).toEqual([lang]);
    await ctx.close();
  }
});

test('the static hero stays away from returning users and other paths', async ({ browser }) => {
  const cases = [
    { path: '/', init: () => localStorage.setItem('port_v2', JSON.stringify([{ isin: 'US0378331005', name: 'Apple', qty: 1, buyPrice: 100 }])) },
    { path: '/demo' },
  ];
  for (const c of cases) {
    const ctx = await browser.newContext();
    if (c.init) await ctx.addInitScript(c.init);
    const page = await ctx.newPage();
    await page.route(APP_JS, r => r.abort());
    await page.goto(c.path);
    await expect(page.locator('#cx-boot')).toHaveCount(0);
    await expect(page.locator('#cx-apple-splash')).toBeVisible();
    await ctx.close();
  }
});

test('only the active language is downloaded; another language loads its own chunk', async ({ page }) => {
  const langChunks = [];
  page.on('request', r => { const m = r.url().match(/\/assets\/(de|en|zh)-[^/]+\.js$/); if (m) langChunks.push(m[1]); });
  await page.addInitScript(() => { if (!localStorage.getItem('app_settings_v2')) localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', refreshInterval: 0 })); });
  await page.goto('/demo');
  await expect(page.locator('.screen-intro')).toBeVisible();
  expect([...new Set(langChunks)]).toEqual(['en']);
  // boot.js preloads it, so it is requested once, alongside the app chunk.
  expect(langChunks.length).toBe(1);

  await page.evaluate(() => {
    localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'de', refreshInterval: 0 }));
  });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  expect([...new Set(langChunks)]).toEqual(['en', 'de']);
});
