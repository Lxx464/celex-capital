import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { SEO_ROUTES, renderRoute } from '../scripts/seo-prerender.mjs';
import { APP_VERSION } from '../src/data/changelog.js';
import { STATIC_PAIRS, helpAlternates } from './broker-help-paths.js';
import { DEFAULT_DEPOT, DEMO_DEPOTS } from '../src/data/demoDepots.js';
import { START_ALTERNATES, alternatesFor, stripLang } from '../src/lib/langPath.js';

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
  await expect.poll(() => head(page)).toMatchObject({ canonical: ORIGIN + '/', h1: 1, title: 'Kostenloser Portfolio-Tracker ohne Anmeldung | Celex' });
  expect((await head(page)).robots).toMatch(/^index/);
});

test('app screens without a portfolio point their canonical at the start page', async ({ page }) => {
  await visit(page, '/dividenden');
  await expect.poll(() => head(page)).toMatchObject({ canonical: ORIGIN + '/', title: 'Kostenloser Portfolio-Tracker ohne Anmeldung | Celex' });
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

test('sitemap lists exactly the start page, the prerendered routes and the static pages', () => {
  const sitemap = fs.readFileSync('public/sitemap.xml', 'utf8');
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]).sort();
  const expected = ['/', ...STATIC_PAIRS.flatMap(p => [p.en, p.de]), ...SEO_ROUTES.map(r => r.path)].map(p => ORIGIN + p).sort();
  expect(locs).toEqual(expected);
  // Every page with a twin in the other language names it; the legal pages have none.
  const alternates = loc => {
    const block = sitemap.match(new RegExp(`<loc>${ORIGIN}${loc}</loc>[\\s\\S]*?</url>`))[0];
    return [...block.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)].map(m => [m[1], m[2]]);
  };
  expect(alternates('/')).toEqual(START_ALTERNATES);
  for (const r of SEO_ROUTES) expect(alternates(r.path), r.path).toEqual(r.twins ? alternatesFor(stripLang(r.path)) : []);
  for (const pair of STATIC_PAIRS) for (const path of [pair.en, pair.de]) expect(alternates(path), path).toEqual(helpAlternates(pair));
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
  // Pages with a twin list both versions; the legal pages drop the start page's links.
  const listed = html => [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)" \/>/g)].map(m => [m[1], m[2]]);
  expect(listed(html)).toEqual(START_ALTERNATES);
  for (const route of SEO_ROUTES) {
    expect(listed(renderRoute(html, route)), route.path).toEqual(route.twins ? alternatesFor(stripLang(route.path)) : []);
  }
  // One language per page: the English ones carry no German text, and the other way round.
  for (const route of SEO_ROUTES) {
    const out = renderRoute(html, route);
    expect(out, route.path).toContain(`<html lang="${route.lang || 'de'}"`);
    const fallback = out.slice(out.indexOf('<div id="app-fallback">'), out.indexOf('</div></div>'));
    expect(fallback, route.path).not.toMatch(route.lang === 'en' ? /Kostenlos|Häufig|Depotdaten/ : /Free, privacy|Frequently/);
  }
  const jsonLd = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  expect(jsonLd['@graph'].find(g => g['@type'] === 'WebApplication').softwareVersion).toBe(APP_VERSION);
});

test('nginx serves prerendered routes before the app shell, without caching HTML', () => {
  const conf = fs.readFileSync('deploy/nginx.conf', 'utf8');
  const root = conf.slice(conf.indexOf('location / {'));
  // Unknown URLs fall through to a real 404 that still shows the app (see below).
  expect(root).toMatch(/try_files \$uri \$uri\/index\.html =404;/);
  expect(root).toMatch(/error_page 404 @shell;/);
  expect(root).toMatch(/add_header Cache-Control "no-cache" always;/);
  expect(root).toMatch(/rewrite \^ \/index\.html break;/);
  expect(root).toMatch(/add_header Cache-Control "no-cache";/);
  expect(root).toMatch(/include \/etc\/nginx\/snippets\/security-headers\.conf;/);
});

// The app opens every known route on purpose (src/hooks/useRoute.js) and marks
// anything else noindex. nginx must answer the same URLs with 200 and all
// others with 404, so the two lists cannot drift apart unnoticed.
test('nginx route list matches the routes the app knows', () => {
  const conf = fs.readFileSync('deploy/nginx.conf', 'utf8');
  const spaRoutes = [...conf.matchAll(/location (~\*?) (\^[^ ]+) \{[^}]*try_files \$uri \$uri\/index\.html (?:\/en)?\/index\.html;/g)]
    .map(([, op, source]) => new RegExp(source, op === '~*' ? 'i' : ''));
  expect(spaRoutes.length).toBeGreaterThan(0);
  const served = path => spaRoutes.some(re => re.test(path));

  const src = fs.readFileSync('src/hooks/useRoute.js', 'utf8');
  const screens = [...src.slice(src.indexOf('const PATHS'), src.indexOf('const BY_PATH')).matchAll(/:\s*'(\/[^']*)'/g)].map(m => m[1]);
  const legal = [...src.slice(src.indexOf('export const LEGAL_ROUTES'), src.indexOf('export function legalFromPath')).matchAll(/'(\/[^']+)'/g)].map(m => m[1]);
  expect(screens.length).toBe(7);
  expect(legal.length).toBeGreaterThanOrEqual(6);

  for (const path of screens.filter(p => p !== '/')) {
    expect(served(path), path).toBe(true);
    expect(served(path + '/'), path + '/').toBe(true);
    expect(served('/demo' + path), '/demo' + path).toBe(true);
    expect(served('/demo' + path + '/'), '/demo' + path + '/').toBe(true);
    expect(served('/en/demo' + path) && served('/en/demo' + path + '/'), '/en/demo' + path).toBe(true);
    expect(served('/en' + path), '/en' + path).toBe(false);
  }
  expect(served('/demo') && served('/demo/')).toBe(true);
  expect(served('/en') && served('/en/'), '/en').toBe(true);
  expect(served('/en/demo') && served('/en/demo/'), '/en/demo').toBe(true);
  expect(served('/EN') || served('/en/x') || served('/english'), 'other /en paths').toBe(false);
  // The further sample portfolios: an address each, the same screens below it.
  const viewRoute = conf.match(/location ~ (\^\(\?<lang>[^ ]+) \{[^}]*try_files \$lang\/demo\/\$view\/index\.html \$lang\/demo\/index\.html \/index\.html;/)[1];
  for (const { id } of DEMO_DEPOTS.filter(d => d.id !== DEFAULT_DEPOT)) for (const lang of ['', '/en']) {
    const root = `${lang}/demo/${id}`;
    expect(served(root) && served(root + '/'), root).toBe(true);
    for (const path of screens.filter(p => p !== '/')) expect(root + path).toMatch(new RegExp(viewRoute));
    expect(root + '/unknown').not.toMatch(new RegExp(viewRoute));
  }
  // The static pages are files of their own, and a wrong address among them a real 404.
  const pageRoute = new RegExp(conf.match(/location ~ (\^\/\(rechner[^ ]+\/\$) \{[^}]*try_files \/\$1\/index\.html =404;/)[1]);
  for (const path of STATIC_PAIRS.flatMap(p => [p.en, p.de]).filter(p => !/^\/(hilfe|en\/help)\//.test(p))) expect(path).toMatch(pageRoute);
  // The guides are static files: a wrong /en/help/ URL must be a real 404, not the app.
  expect(conf).toContain('try_files /en/help/$1/index.html =404;');
  // One address for the start page and for each list of guides.
  expect(conf).toMatch(/if \(\$request_uri ~ \^\/index\\\.html\) \{\s*return 301 \/\$is_args\$args;/);
  expect(conf).toContain('location ~ ^/(hilfe|en/help)/$ {');
  for (const path of legal) {
    expect(served(path), path).toBe(true);
    expect(served(path.toUpperCase()), path.toUpperCase()).toBe(true);
  }
  for (const path of ['/does-not-exist', '/Positionen', '/demo/unknown', '/en/demo/unknown', '/positionen/x', '/foo/bar/', '/demo/demo', '/impressum/x', '/admin']) {
    expect(served(path), path).toBe(false);
  }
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
