import { test, expect } from '@playwright/test';
import { HELP_HUB, HELP_PAIRS } from './broker-help-paths.js';

// The English start page and demo (/en, /en/demo…, src/lib/langPath.js): their
// own URLs for search engines, the same app, no redirect anywhere.
const ORIGIN = 'https://celexstrategy.com';
const head = page => page.evaluate(() => ({
  lang: document.documentElement.lang,
  title: document.title,
  canonical: document.querySelector('link[rel=canonical]').href,
  robots: document.querySelector('meta[name=robots]').content,
  alternates: [...document.querySelectorAll('link[rel=alternate][hreflang]')].map(l => [l.hreflang, l.href]),
}));
const ALTERNATES = [['de', ORIGIN + '/'], ['en', ORIGIN + '/en'], ['x-default', ORIGIN + '/en']];
const DEMO_ALTERNATES = path => [['de', ORIGIN + path], ['en', ORIGIN + '/en' + path], ['x-default', ORIGIN + '/en' + path]];

async function visit(page, path, lang = 'de') {
  await page.route('**/yf*/**', r => r.fulfill({ status: 503, body: '{}' }));
  await page.addInitScript(lang => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('app_settings_v2', JSON.stringify({ lang, refreshInterval: 0, showTicker: false })); } }, lang);
  await page.goto(path);
  await expect(page.locator('#app-fallback')).toHaveCount(0);
}

test('/en shows the English start page even when German is saved, and keeps the saved choice', async ({ page }) => {
  await visit(page, '/en', 'de');
  await expect.poll(() => head(page)).toEqual({
    lang: 'en',
    title: 'Portfolio Tracker for Stocks, ETFs & Dividends | Celex',
    canonical: ORIGIN + '/en',
    robots: expect.stringMatching(/^index/),
    alternates: ALTERNATES,
  });
  expect(new URL(page.url()).pathname).toBe('/en');
  await expect(page.locator('h1')).toHaveCount(1);
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('app_settings_v2'))).lang).toBe('de');
});

test('"/" never redirects, also for English visitors', async ({ page }) => {
  await visit(page, '/', 'en');
  await expect.poll(async () => (await head(page)).lang).toBe('en');
  expect(new URL(page.url()).pathname).toBe('/');
  expect((await head(page)).canonical).toBe(ORIGIN + '/');
});

test('the footer language link switches in place and moves the start page between / and /en', async ({ page }) => {
  await visit(page, '/', 'de');
  await page.evaluate(() => { window.__noReload = true; });
  const english = page.locator('.cx-footer__bottom-nav a[hreflang="en"]');
  await expect(english).toHaveAttribute('href', '/en');
  await english.click();
  await expect.poll(async () => (await head(page)).lang).toBe('en');
  await expect.poll(() => new URL(page.url()).pathname).toBe('/en');
  await expect.poll(async () => (await head(page)).canonical).toBe(ORIGIN + '/en');
  const german = page.locator('.cx-footer__bottom-nav a[hreflang="de"]');
  await expect(german).toHaveAttribute('href', '/');
  await german.click();
  await expect.poll(async () => (await head(page)).lang).toBe('de');
  await expect.poll(() => new URL(page.url()).pathname).toBe('/');
  expect(await page.evaluate(() => window.__noReload)).toBe(true);
});

test('the demo has one address per language and keeps it while navigating', async ({ page }) => {
  await visit(page, '/en/demo/dividenden', 'de');
  await expect.poll(() => head(page)).toMatchObject({
    lang: 'en',
    title: 'Dividends – Portfolio Tracker Demo | Celex',
    canonical: ORIGIN + '/en/demo/dividenden',
    alternates: DEMO_ALTERNATES('/demo/dividenden'),
  });
  await page.locator('.app-shell__sidebar').getByRole('tab', { name: 'Positions' }).click();
  await expect.poll(() => new URL(page.url()).pathname).toBe('/en/demo/positionen');
  // The link at the top moves to the German twin without a reload, and back.
  await page.evaluate(() => { window.__noReload = true; });
  const german = page.locator('.contextbar a[hreflang="de"]');
  await expect(german).toHaveAttribute('href', '/demo/positionen');
  await german.click();
  await expect.poll(() => new URL(page.url()).pathname).toBe('/demo/positionen');
  await expect.poll(() => head(page)).toMatchObject({ lang: 'de', canonical: ORIGIN + '/demo/positionen', alternates: DEMO_ALTERNATES('/demo/positionen') });
  await expect(page.locator('.contextbar a[hreflang="en"]')).toHaveAttribute('href', '/en/demo/positionen');
  expect(await page.evaluate(() => window.__noReload)).toBe(true);
});

test('leaving the English demo leads back to the English start page', async ({ page }) => {
  await visit(page, '/en', 'de');
  await page.getByRole('button', { name: 'View demo' }).first().click();
  await expect.poll(() => new URL(page.url()).pathname).toBe('/en/demo');
  await page.locator('.contextbar').getByRole('button', { name: 'Exit demo' }).click();
  await expect.poll(() => new URL(page.url()).pathname).toBe('/en');
  await expect.poll(async () => (await head(page)).lang).toBe('en');
});

test('legal pages have one address, no hreflang and a language switch', async ({ page }) => {
  await visit(page, '/terms', 'de');
  await expect.poll(() => head(page)).toMatchObject({ lang: 'de', canonical: ORIGIN + '/terms', alternates: [] });
  await page.getByRole('button', { name: 'Read in English' }).click();
  await expect.poll(() => head(page)).toMatchObject({ lang: 'en', title: 'Terms of Service | Celex', canonical: ORIGIN + '/terms' });
});

test('the start page links the language twin, every guide and the list of guides', async ({ page }) => {
  for (const [path, lang, twin] of [['/', 'de', '/en'], ['/en', 'en', '/']]) {
    await visit(page, path, 'de');
    await expect(page.locator('.contextbar a[hreflang]')).toHaveAttribute('href', twin);
    for (const pair of [HELP_HUB, ...HELP_PAIRS]) await expect(page.locator(`#app a[href="${pair[lang]}"]`).first(), pair[lang]).toBeAttached();
  }
});

test('a broker link on the start page opens the short guide, which links the full one', async ({ page }) => {
  await visit(page, '/', 'de');
  await page.locator('a.s-import-hero__broker-pill', { hasText: 'Trade Republic' }).click();
  await expect(page.locator('#guide-broker-tr[data-state="open"] a[href="/hilfe/trade-republic-depot-importieren/"]')).toBeVisible();
  expect(new URL(page.url()).pathname).toBe('/');
});

test('the top bar fits a small phone in the demo', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ['/demo', '/en/demo', '/', '/en']) {
    await visit(page, path, 'de');
    const bar = page.locator('.contextbar');
    await expect(bar.locator('a[hreflang]')).toBeVisible();
    const right = await bar.locator('.contextbar__actions').evaluate(el => el.getBoundingClientRect().right);
    expect(right, path).toBeLessThanOrEqual(320);
    expect((await bar.locator('.contextbar__actions').boundingBox()).x, path).toBeGreaterThanOrEqual(0);
  }
});

test('the prerendered /en is English before any JavaScript', async ({ request }) => {
  // "/en/": vite preview only serves the prerendered file with the slash;
  // nginx answers both (deploy/nginx.conf, checked in seo.spec.js).
  const html = await (await request.get('/en/')).text();
  expect(html).toContain('<html lang="en"');
  expect(html).toContain('<title>Portfolio Tracker for Stocks, ETFs &amp; Dividends | Celex</title>');
  expect(html).toContain('<link rel="canonical" href="https://celexstrategy.com/en" />');
  expect(html).toContain('<meta property="og:locale" content="en_US" />');
  expect(html).toContain('<link rel="alternate" hreflang="en" href="https://celexstrategy.com/en" />');
  const fallback = html.slice(html.indexOf('<div id="app-fallback">'), html.indexOf('</div></div>'));
  expect(fallback).toContain('<h1>Portfolio Tracker for Stocks, ETFs &amp; Dividends</h1>');
  expect(fallback).not.toMatch(/Kostenlos|Häufig|Depotdaten/);
});
