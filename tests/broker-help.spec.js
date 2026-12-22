import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { HELP_HUB, HELP_PAIRS, helpAlternates } from './broker-help-paths.js';

const ORIGIN = 'https://celexstrategy.com';
const GUIDES = [...HELP_PAIRS, HELP_HUB].flatMap(pair => ['en', 'de'].map(lang => ({ lang, path: pair[lang], other: pair[lang === 'en' ? 'de' : 'en'], pair })));

for (const { lang, path, other, pair } of GUIDES) {
  test(`guide ${path} is complete without JavaScript`, async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    const response = await page.goto(path);
    expect(response.ok()).toBe(true);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', ORIGIN + path);
    await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
    expect((await page.title()).length).toBeLessThanOrEqual(60);
    const desc = await page.locator('meta[name="description"]').getAttribute('content');
    expect(desc.length).toBeLessThanOrEqual(160);
    // Both versions name each other, for search engines and for readers.
    const alternates = await page.locator('link[rel="alternate"][hreflang]').evaluateAll(els => els.map(el => [el.hreflang, el.href]));
    expect(alternates).toEqual(helpAlternates(pair));
    await expect(page.locator(`.help-header a[href="${other}"]`)).toBeVisible();
    // Every other guide in the same language is linked, and none in the other language.
    for (const sibling of [...HELP_PAIRS, HELP_HUB].filter(p => p !== pair)) {
      await expect(page.locator(`main a[href="${sibling[lang]}"]`).first()).toBeAttached();
    }
    await expect(page.locator(`main a[href^="${lang === 'en' ? '/hilfe/' : '/en/'}"]`)).toHaveCount(0);
    // Links inside the page lead to an existing section.
    for (const hash of await page.locator('a[href^="#"]').evaluateAll(els => els.map(el => el.getAttribute('href')))) {
      await expect(page.locator(hash), hash).toHaveCount(1);
    }
    await context.close();
  });
}

test('guides fit a phone and their template links download', async ({ page, request }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const files = new Set();
  for (const { path } of GUIDES) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), path).toBe(true);
    for (const link of await page.locator('.help-actions a, .help-header a').all()) {
      expect((await link.boundingBox()).height, path).toBeGreaterThanOrEqual(44);
    }
    for (const href of await page.locator('a[download]').evaluateAll(els => els.map(el => el.href))) files.add(href);
  }
  expect(files.size).toBe(4);
  for (const href of files) {
    const res = await request.get(href);
    expect(res.ok(), href).toBe(true);
    expect(await res.text(), href).toMatch(/^\uFEFFName[;,]ISIN[;,]/);
  }
});

test('guides are listed once in the sitemap with both languages', () => {
  const sitemap = fs.readFileSync('public/sitemap.xml', 'utf8');
  for (const { path, pair } of GUIDES) {
    expect(sitemap.split(`<loc>${ORIGIN}${path}</loc>`), path).toHaveLength(2);
    const block = sitemap.match(new RegExp(`<loc>${ORIGIN}${path}</loc>[\\s\\S]*?</url>`))[0];
    expect([...block.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)].map(m => [m[1], m[2]]), path).toEqual(helpAlternates(pair));
  }
});

test('README links the English guides first', () => {
  const readme = fs.readFileSync('README.md', 'utf8');
  for (const { en, de } of HELP_PAIRS) {
    expect(readme.indexOf(ORIGIN + en), en).toBeGreaterThan(-1);
    expect(readme.indexOf(ORIGIN + de), de).toBeGreaterThan(readme.indexOf(ORIGIN + en));
  }
});
