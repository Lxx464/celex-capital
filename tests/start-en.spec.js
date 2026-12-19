import { test, expect } from '@playwright/test';

// The English start page (/en, src/lib/langPath.js): its own URL for search
// engines, the same app, no redirect anywhere.
const ORIGIN = 'https://celexstrategy.com';
const head = page => page.evaluate(() => ({
  lang: document.documentElement.lang,
  title: document.title,
  canonical: document.querySelector('link[rel=canonical]').href,
  robots: document.querySelector('meta[name=robots]').content,
  alternates: [...document.querySelectorAll('link[rel=alternate][hreflang]')].map(l => [l.hreflang, l.href]),
}));
const ALTERNATES = [['de', ORIGIN + '/'], ['en', ORIGIN + '/en'], ['x-default', ORIGIN + '/']];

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

test('pages other than the start page carry no hreflang', async ({ page }) => {
  await visit(page, '/demo/dividenden', 'en');
  await expect.poll(async () => (await head(page)).canonical).toBe(ORIGIN + '/demo/dividenden');
  expect((await head(page)).alternates).toEqual([]);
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
