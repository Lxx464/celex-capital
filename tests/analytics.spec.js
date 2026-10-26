import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

// Umami is the only third-party host. The loader must run on the production
// host only, respect the Settings opt-out and pass the production CSP.
const CSP = readFileSync('deploy/security-headers.conf', 'utf8').match(/Content-Security-Policy "([^"]+)"/)[1];
const STUB = 'window.__umami = Object.fromEntries([...document.currentScript.attributes].map(a => [a.name, a.value]));';

async function asProduction(page, baseURL) {
  const umami = [];
  const violations = [];
  page.on('console', m => { if (/Content Security Policy/i.test(m.text())) violations.push(m.text()); });
  await page.route('**/yf*/**', r => r.fulfill({ status: 503, body: '{}' }));
  await page.route('https://celexstrategy.com/**', async route => {
    // Idle-time chunk preloads can outlive the test; a closed page is not a failure.
    try {
      const response = await route.fetch({ url: route.request().url().replace('https://celexstrategy.com', baseURL) });
      await route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': CSP } });
    } catch (error) {
      if (!page.isClosed()) throw error;
    }
  });
  await page.route('https://cloud.umami.is/**', route => { umami.push(route.request().url()); route.fulfill({ contentType: 'text/javascript', body: STUB }); });
  return { umami, violations };
}

test('production host loads Umami with the site ID, Do Not Track and domain lock, within the CSP', async ({ page, baseURL }) => {
  const { umami, violations } = await asProduction(page, baseURL);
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

test('the CSP lets Umami load its script and report to its collection endpoint', () => {
  const directive = name => CSP.split(';').map(d => d.trim()).find(d => d.startsWith(name + ' ')).split(/\s+/).slice(1);
  expect(directive('script-src')).toEqual(["'self'", 'https://cloud.umami.is']);
  expect(directive('connect-src')).toEqual(["'self'", 'https://cloud.umami.is', 'https://gateway.umami.is']);
});

test('the Settings opt-out stops Umami from loading', async ({ page, baseURL }) => {
  const { umami } = await asProduction(page, baseURL);
  await page.addInitScript(() => localStorage.setItem('umami.disabled', '1'));
  await page.goto('https://celexstrategy.com/');
  await expect(page.locator('#app-fallback')).toHaveCount(0);
  await page.waitForLoadState('networkidle');
  expect(umami).toEqual([]);
});

test('local and preview builds never contact Umami; the switch sets the opt-out flag', async ({ page }) => {
  const external = [];
  page.on('request', r => { if (new URL(r.url()).hostname.includes('umami')) external.push(r.url()); });
  await page.route('**/yf*/**', r => r.fulfill({ status: 503, body: '{}' }));
  await page.addInitScript(() => localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', refreshInterval: 0, showTicker: false })));
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings' }).first().click();
  const toggle = page.getByRole('switch', { name: 'Usage statistics' });
  await expect(toggle).toBeChecked();
  await toggle.click({ force: true });
  await expect(toggle).not.toBeChecked();
  expect(await page.evaluate(() => localStorage.getItem('umami.disabled'))).toBe('1');
  await toggle.click({ force: true });
  expect(await page.evaluate(() => localStorage.getItem('umami.disabled'))).toBeNull();
  expect(external).toEqual([]);
});
