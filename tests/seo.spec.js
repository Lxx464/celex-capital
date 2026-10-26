import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { SEO_ROUTES, renderRoute } from '../scripts/seo-prerender.mjs';
import { APP_VERSION } from '../src/data/changelog.js';

const ORIGIN = 'https://celexstrategy.com';
const head = page => page.evaluate(() => ({
  title: document.title,
  canonical: document.querySelector('link[rel=canonical]').href,
  robots: document.querySelector('meta[name=robots]').content,
  description: document.querySelector('meta[name=description]').content,
  h1: document.querySelectorAll('h1').length,
}));
async function visit(page, path, lang = 'de') {
  await page.route('**/yf*/**', r => r.fulfill({ status: 503, body: '{}' }));
  await page.addInitScript(lang => localStorage.setItem('app_settings_v2', JSON.stringify({ lang, refreshInterval: 0, showTicker: false })), lang);
  await page.goto(path);
  await expect(page.locator('#app-fallback')).toHaveCount(0);
}

test('start page has one heading and indexable metadata', async ({ page }) => {
  await visit(page, '/');
  await expect.poll(() => head(page)).toMatchObject({ canonical: ORIGIN + '/', h1: 1, title: 'Portfolio Tracker für Aktien, ETFs & Dividenden | Celex' });
  expect((await head(page)).robots).toMatch(/^index/);
});

test('app screens without a portfolio point their canonical at the start page', async ({ page }) => {
  await visit(page, '/dividenden');
  await expect.poll(() => head(page)).toMatchObject({ canonical: ORIGIN + '/', title: 'Portfolio Tracker für Aktien, ETFs & Dividenden | Celex' });
});

test('demo screens and legal pages carry their own title, description and canonical', async ({ page }) => {
  await visit(page, '/demo/dividenden');
  await expect.poll(() => head(page)).toMatchObject({ canonical: ORIGIN + '/demo/dividenden', title: 'Dividenden – Portfolio-Tracker Demo | Celex' });
  expect((await head(page)).description).toContain('Dividenden-Tracker');
  await visit(page, '/impressum');
  await expect.poll(() => head(page)).toMatchObject({ canonical: ORIGIN + '/impressum', title: 'Impressum | Celex' });
});

test('unknown URLs are kept out of the index', async ({ page }) => {
  await visit(page, '/gibt-es-nicht');
  await expect.poll(async () => (await head(page)).robots).toBe('noindex, follow');
  await visit(page, '/demo');
  await expect.poll(async () => (await head(page)).robots).toMatch(/^index/);
});

test('sitemap lists exactly the start page, the prerendered routes and the help page', () => {
  const sitemap = fs.readFileSync('public/sitemap.xml', 'utf8');
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]).sort();
  const expected = ['/', '/hilfe/portfolio-csv-import/', ...SEO_ROUTES.map(r => r.path)].map(p => ORIGIN + p).sort();
  expect(locs).toEqual(expected);
  expect(sitemap).not.toContain('hreflang');
});

test('prerendered HTML matches what the app sets at runtime', () => {
  const html = fs.readFileSync('index.html', 'utf8');
  for (const route of SEO_ROUTES) {
    const out = renderRoute(html, route);
    expect(out).toContain(`<link rel="canonical" href="${ORIGIN}${route.path}" />`);
    expect(out).toContain(`<meta property="og:url" content="${ORIGIN}${route.path}" />`);
    expect(out.match(/<title>([^<]*)<\/title>/)[1].length, route.path).toBeLessThanOrEqual(60);
    expect(out.match(/<meta name="description" content="([^"]*)"/)[1].length, route.path).toBeLessThanOrEqual(160);
  }
  expect(html).not.toContain('hreflang');
  const jsonLd = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  expect(jsonLd['@graph'].find(g => g['@type'] === 'WebApplication').softwareVersion).toBe(APP_VERSION);
});

test('nginx serves prerendered routes before the app shell, without caching HTML', () => {
  const conf = fs.readFileSync('deploy/nginx.conf', 'utf8');
  const root = conf.slice(conf.indexOf('location / {'));
  expect(root).toMatch(/try_files \$uri \$uri\/index\.html \/index\.html;/);
  expect(root).toMatch(/add_header Cache-Control "no-cache";/);
  expect(root).toMatch(/include \/etc\/nginx\/snippets\/security-headers\.conf;/);
});

test('robots.txt matches the AI bot policy: search and answer bots yes, training crawlers no', () => {
  const groups = fs.readFileSync('public/robots.txt', 'utf8').split(/\n\s*\n/).map(block => {
    const lines = block.split('\n').map(l => l.replace(/#.*/, '').trim()).filter(Boolean);
    return { agents: lines.filter(l => /^user-agent:/i.test(l)).map(l => l.split(':')[1].trim()), rules: lines.filter(l => /^(allow|disallow):/i.test(l)) };
  }).filter(g => g.agents.length);
  const rulesFor = agent => (groups.find(g => g.agents.includes(agent)) || groups.find(g => g.agents.includes('*'))).rules;
  for (const bot of ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'Claude-User']) {
    expect(rulesFor(bot), bot).toContain('Allow: /');
    expect(rulesFor(bot), bot).toContain('Disallow: /yf1/');
  }
  for (const bot of ['GPTBot', 'ClaudeBot', 'CCBot', 'Google-Extended']) expect(rulesFor(bot), bot).toEqual(['Disallow: /']);
});
