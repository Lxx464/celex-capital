import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

// Umami is the only third-party host. The loader must run on the production
// host only, only after consent (§ 25 TDDDG), respect the Settings switch and
// pass the production CSP.
const CSP = readFileSync('deploy/security-headers.conf', 'utf8').match(/Content-Security-Policy "([^"]+)"/)[1];
// The app's service worker answers reloads itself, past page.route, and would
// reach the live site; keep every request on the local build.
test.use({ serviceWorkers: 'block' });

const STUB = 'window.__umami = Object.fromEntries([...document.currentScript.attributes].map(a => [a.name, a.value]));';

async function asProduction(page, baseURL, script = STUB) {
  const umami = [];
  const violations = [];
  page.on('console', m => { if (/Content Security Policy/i.test(m.text())) violations.push(m.text()); });
  await page.route('**/yf*/**', r => r.fulfill({ status: 503, body: '{}' }));
  await page.route('https://celexstrategy.com/**', async route => {
    if (/\/yf[12]\//.test(route.request().url())) return route.fulfill({ status: 503, body: '{}' });
    try {
      const response = await route.fetch({ url: route.request().url().replace('https://celexstrategy.com', baseURL) });
      const body = await response.body();
      await route.fulfill({ status: response.status(), body, headers: { ...response.headers(), 'content-security-policy': CSP } });
    } catch (error) {
      // A navigation cancels in-flight requests (idle chunk preloads, the old
      // page's assets); Playwright then reports the response as disposed or
      // the page as closed. Anything the test needs fails its own assertions.
      if (!page.isClosed() && !/disposed|has been closed/.test(error.message)) throw error;
    }
  });
  await page.route('https://cloud.umami.is/**', route => { umami.push(route.request().url()); route.fulfill({ contentType: 'text/javascript', body: script }); });
  return { umami, violations };
}

const GRANT = () => localStorage.setItem('celex_stats_consent_v1', 'granted');

test('with consent the production host loads Umami with the site ID, Do Not Track and domain lock, within the CSP', async ({ page, baseURL }) => {
  const { umami, violations } = await asProduction(page, baseURL);
  await page.addInitScript(GRANT);
  await page.goto('https://celexstrategy.com/');
  await expect.poll(() => page.evaluate(() => window.__umami)).toMatchObject({
    'data-website-id': '308a608b-f579-4ecd-a8e7-89eee431fa92',
    'data-do-not-track': 'true',
    'data-domains': 'celexstrategy.com,www.celexstrategy.com',
  });
  await page.waitForLoadState('networkidle');
  expect(umami).toEqual(['https://cloud.umami.is/script.js']);
  expect(violations).toEqual([]);
});

test('without an answer nothing loads; Allow loads Umami at once and the panel stays gone', async ({ page, baseURL }) => {
  const { umami, violations } = await asProduction(page, baseURL);
  await page.addInitScript(() => localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', refreshInterval: 0, showTicker: false })));
  await page.goto('https://celexstrategy.com/');
  const panel = page.getByRole('complementary', { name: 'Usage statistics' });
  await expect(panel).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(umami).toEqual([]);
  // Same weight for both answers: one button style, same size.
  const [decline, allow] = [panel.getByRole('button', { name: 'Decline' }), panel.getByRole('button', { name: 'Allow' })];
  expect(await decline.getAttribute('class')).toBe(await allow.getAttribute('class'));
  const [d, a] = [await decline.boundingBox(), await allow.boundingBox()];
  expect(Math.abs(d.width - a.width)).toBeLessThanOrEqual(1);
  expect(d.height).toBe(a.height);
  await allow.click();
  await expect(panel).toHaveCount(0);
  await expect.poll(() => umami).toEqual(['https://cloud.umami.is/script.js']);
  await page.reload();
  await expect(page.locator('#app-fallback')).toHaveCount(0);
  await expect(panel).toHaveCount(0);
  expect(violations).toEqual([]);
});

test('the question covers neither the start picture nor the buttons on a computer', async ({ page, baseURL }) => {
  await asProduction(page, baseURL);
  for (const [width, height] of [[1280, 720], [1366, 768], [1440, 900], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    await page.goto('https://celexstrategy.com/');
    const panel = page.locator('.stats-consent');
    await expect(panel).toBeVisible();
    await expect.poll(() => panel.evaluate(el => getComputedStyle(el).opacity)).toBe('1');
    const box = await panel.boundingBox();
    for (const part of ['.lp-hero__shot', '.lp-hero__actions', '.landing-proof']) {
      const other = await page.locator(`#app ${part}`).boundingBox();
      expect(other.y + other.height, `${part} at ${width}`).toBeLessThanOrEqual(box.y);
    }
    const nav = await page.locator('#app .sidebar').boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(nav.x + nav.width);
  }
});

test('Decline keeps Umami off for good; an earlier opt-out is not asked again', async ({ browser, baseURL }) => {
  for (const before of [null, 'umami.disabled']) {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    const page = await ctx.newPage();
    const { umami } = await asProduction(page, baseURL);
    await page.addInitScript(key => { localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', refreshInterval: 0, showTicker: false })); if (key) localStorage.setItem(key, '1'); }, before);
    await page.goto('https://celexstrategy.com/');
    const panel = page.getByRole('complementary', { name: 'Usage statistics' });
    if (!before) {
      await panel.getByRole('button', { name: 'Decline' }).click();
      await expect(panel).toHaveCount(0);
      expect(await page.evaluate(() => localStorage.getItem('celex_stats_consent_v1'))).toBe('denied');
      await page.reload();
    }
    await expect(page.locator('#app-fallback')).toHaveCount(0);
    await page.waitForLoadState('networkidle');
    await expect(panel).toHaveCount(0);
    expect(umami).toEqual([]);
    await ctx.close();
  }
});

test('Do Not Track: no question, nothing loads', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ serviceWorkers: 'block', extraHTTPHeaders: { DNT: '1' } });
  const page = await ctx.newPage();
  const { umami } = await asProduction(page, baseURL);
  await page.addInitScript(() => Object.defineProperty(navigator, 'doNotTrack', { get: () => '1' }));
  await page.goto('https://celexstrategy.com/');
  await expect(page.locator('#app-fallback')).toHaveCount(0);
  await page.waitForLoadState('networkidle');
  await expect(page.locator('.stats-consent')).toHaveCount(0);
  expect(umami).toEqual([]);
  await ctx.close();
});

test('the CSP lets Umami load its script and report to its collection endpoint', () => {
  const directive = name => CSP.split(';').map(d => d.trim()).find(d => d.startsWith(name + ' ')).split(/\s+/).slice(1);
  expect(directive('script-src')).toEqual(["'self'", 'https://cloud.umami.is']);
  expect(directive('connect-src')).toEqual([
    "'self'", 'https://cloud.umami.is', 'https://gateway.umami.is',
    'https://o4511592340127744.ingest.de.sentry.io',
  ]);
});

test('the Settings opt-out stops Umami from loading', async ({ page, baseURL }) => {
  const { umami } = await asProduction(page, baseURL);
  await page.addInitScript(() => localStorage.setItem('umami.disabled', '1'));
  await page.goto('https://celexstrategy.com/');
  await expect(page.locator('#app-fallback')).toHaveCount(0);
  await page.waitForLoadState('networkidle');
  expect(umami).toEqual([]);
});

test('local and preview builds never ask or contact Umami; the switch gives and withdraws consent', async ({ page }) => {
  const external = [];
  page.on('request', r => { if (new URL(r.url()).hostname.includes('umami')) external.push(r.url()); });
  await page.route('**/yf*/**', r => r.fulfill({ status: 503, body: '{}' }));
  await page.addInitScript(() => localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', refreshInterval: 0, showTicker: false })));
  await page.goto('/');
  await expect(page.locator('#app-fallback')).toHaveCount(0);
  await expect(page.locator('.stats-consent')).toHaveCount(0);
  await page.getByRole('button', { name: 'Settings' }).first().click();
  const toggle = page.getByRole('switch', { name: 'Usage statistics' });
  await expect(toggle).not.toBeChecked();
  await page.getByRole('dialog').evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));   // the drawer slides in
  await toggle.click({ force: true });
  await expect(toggle).toBeChecked();
  expect(await page.evaluate(() => [localStorage.getItem('celex_stats_consent_v1'), localStorage.getItem('umami.disabled')])).toEqual(['granted', null]);
  await toggle.click({ force: true });
  await expect(toggle).not.toBeChecked();
  expect(await page.evaluate(() => [localStorage.getItem('celex_stats_consent_v1'), localStorage.getItem('umami.disabled')])).toEqual(['denied', '1']);
  expect(external).toEqual([]);
});


const EVENTS_STUB = `window.__events = []; window.umami = { track: callback => {
  window.__events.push(callback({hostname: location.hostname, language: 'en', screen: '1280x900', website: 'test', url: location.href, title: document.title, referrer: document.referrer}));
} };`;
async function prepareEvents(page, baseURL) {
  await asProduction(page, baseURL, EVENTS_STUB);
  // No requests leave the test browser, including a faulty collection call.
  await page.route('https://gateway.umami.is/**', route => route.abort());
  await page.addInitScript(() => localStorage.setItem('app_settings_v2', JSON.stringify({lang: 'en', refreshInterval: 0, showTicker: false})));
  await page.addInitScript(GRANT);
}

test('direct demo entry counts once across demo navigation', async ({ page, baseURL }) => {
  await prepareEvents(page, baseURL);
  await page.goto('https://celexstrategy.com/demo/positionen');
  await expect.poll(() => page.evaluate(() => window.__events?.map(e => e.name))).toEqual(['demo_started']);
  await page.locator('.sidebar').getByRole('tab', {name: /Allocation/}).click();
  await expect(page).toHaveURL(/demo\/allokation/);
  expect(await page.evaluate(() => window.__events.map(e => e.name))).toEqual(['demo_started']);
});

test('demo button counts a start and opt-out suppresses later starts', async ({ page, baseURL }) => {
  await prepareEvents(page, baseURL);
  await page.goto('https://celexstrategy.com/');
  await page.getByRole('button', {name: /View demo/i}).first().click();
  await expect.poll(() => page.evaluate(() => window.__events?.map(e => e.name))).toEqual(['demo_started']);
  await page.evaluate(() => localStorage.setItem('umami.disabled', '1'));
  await page.goBack();
  await page.getByRole('button', {name: /View demo/i}).first().click();
  expect(await page.evaluate(() => window.__events.map(e => e.name))).toEqual(['demo_started']);
});

for (const failStorage of [false, true]) {
  test(`import event only follows successful confirmation (storage failure: ${failStorage})`, async ({ page, baseURL }) => {
    await prepareEvents(page, baseURL);
    await page.goto('https://celexstrategy.com/');
    await expect.poll(() => page.evaluate(() => !!window.umami)).toBe(true);
    const file = {name: 'PRIVATE-FINANCIAL-DATA.csv', mimeType: 'text/csv', buffer: Buffer.from('Name;ISIN;Stück;Kurs;Kaufkurs\nSecret Holding;US0378331005;3;110;100')};
    await page.locator('input[type=file]').first().setInputFiles(file);
    const review = page.getByRole('dialog', {name:'Review import', exact:true});
    await expect(review).toBeVisible();
    expect(await page.evaluate(() => window.__events)).toEqual([]);
    // A cancelled preview is never a completed import.
    await review.getByRole('button', {name:'Cancel', exact:true}).click();
    expect(await page.evaluate(() => window.__events)).toEqual([]);
    await page.locator('input[type=file]').first().setInputFiles(file);
    await expect(review).toBeVisible();
    if (failStorage) await page.evaluate(() => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function(key, value) {
        if (key === 'port_v2') throw new DOMException('Quota exceeded', 'QuotaExceededError');
        return original.call(this, key, value);
      };
    });
    await review.getByRole('button', {name:'Confirm import', exact:true}).click();
    if (failStorage) {
      await expect(review).toBeVisible();
      expect(await page.evaluate(() => localStorage.getItem('port_v2'))).toBeNull();
      expect(await page.evaluate(() => window.__events)).toEqual([]);
    } else {
      await expect(review).toBeHidden();
      expect(await page.evaluate(() => JSON.parse(localStorage.getItem('port_v2'))[0].qty)).toBe(3);
      const events = await page.evaluate(() => window.__events);
      expect(events).toEqual([{hostname:'celexstrategy.com', language:'en', screen:'1280x900', website:'test', name:'portfolio_import_completed', url:'/', title:'Celex portfolio', referrer:''}]);
    }
  });
}
