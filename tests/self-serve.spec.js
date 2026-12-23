import { test, expect } from '@playwright/test';
import fs from 'node:fs';

// Fictional data only. Covers the self-service import path: honest guide status,
// template download, actionable errors, browser language and the phone preview.
const start = 'Name;ISIN;Stück;Kurs;Kaufkurs\nTest ETF Alpha;IE00B4L5Y983;10;100,00;80,00\nTestaktie Beta;DE0007164600;5;120,00;100,00';

async function fresh(page, settings = { lang: 'en', refreshInterval: 0, showTicker: false }) {
  await page.route('**/yf*/**', r => r.fulfill({ status: 503, body: '{}' }));
  // These tests cover the import path, not the start-page 3D scene. Software
  // WebGL in headless Chromium can hold the main thread for seconds on a busy
  // runner (assertions then time out on v118 and v119 alike), so the hero
  // uses its drawn fallback here, as it does on devices without WebGL.
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return /webgl/.test(kind) ? null : original.call(this, kind, ...args);
    };
  });
  if (settings) await page.addInitScript(s => { if (!localStorage.getItem('app_settings_v2')) localStorage.setItem('app_settings_v2', JSON.stringify(s)); }, settings);
}
const upload = (page, name, text, mimeType = 'text/csv') =>
  page.locator('.s-import input[type=file]').setInputFiles({ name, mimeType, buffer: Buffer.from(text) });
const toast = page => page.locator('.cx-toast[role=alert]');

// The address decides the language of a first visit (src/lib/langPath.js); only
// Chinese, which has no address, follows the browser. Google renders with en-US.
for (const [locale, start] of [['de-DE', 'de'], ['en-US', 'de'], ['fr-FR', 'de'], ['zh-CN', 'zh']]) {
  test.describe(`first visit language (${locale})`, () => {
    test.use({ locale });
    test('follows the address and keeps a saved choice', async ({ page }) => {
      await fresh(page, null);
      for (const [path, lang] of [['/', start], ['/demo', start], ['/impressum', start], ['/en', 'en'], ['/en/demo/dividenden', 'en']]) {
        await page.goto(path);
        await expect(page.locator('#app-fallback')).toHaveCount(0);
        await expect(page.locator('html'), path).toHaveAttribute('lang', lang);
        expect(await page.evaluate(() => localStorage.getItem('app_settings_v2')), path).toBeNull();
      }
      await page.evaluate(() => localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'zh' })));
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('lang', 'zh');
    });
  });
}

// Before the address decided, a portfolio could be set up without ever saving
// a setting. Those visitors keep the language they know.
test('an own portfolio keeps its language without a saved setting', async ({ page }) => {
  await fresh(page, null);
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await page.evaluate(() => localStorage.setItem('port_v2', JSON.stringify([{ isin: 'US0378331005', name: 'Apple', qty: 1, price: 100, value: 100 }])));
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('app_settings_v2')).lang)).toBe('en');
});

test('a portfolio set up on /en stays English on every screen', async ({ page }) => {
  await fresh(page, null);
  await page.goto('/en');
  await upload(page, 'depot.csv', start);
  await page.getByRole('button', { name: 'Confirm import', exact: true }).click();
  await expect(page.locator('.s-overview__hero')).toBeVisible();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('app_settings_v2') || '{}').lang)).toBe('en');
  await page.goto('/positionen');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('import errors stay with a next step and recognise booking lists', async ({ page }) => {
  await page.clock.install();
  await fresh(page); await page.goto('/');
  await upload(page, 'transaktionen.csv', 'Datum;Typ;Betrag\n2026-01-02;Einzahlung;500\n2026-02-03;Kauf;-250');
  await expect(toast(page)).toContainText('list of bookings');
  await expect(toast(page)).toContainText('History → Transactions');
  await page.clock.fastForward(30000);
  await expect(toast(page)).toBeVisible();
  await toast(page).getByRole('button', { name: 'Guide & template' }).click();
  await expect(toast(page)).toBeHidden();
  await expect(page.getByRole('dialog', { name: 'Export Guide' })).toBeVisible();
  await page.keyboard.press('Escape');

  await upload(page, 'depot.xlsx', 'PKfake', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  await expect(toast(page)).toContainText('CSV, TXT or TSV, and PDF statements');
  await expect(toast(page)).toContainText('Save it as CSV first');
  await toast(page).getByRole('button', { name: 'Close' }).click();
  await expect(toast(page)).toBeHidden();

  await upload(page, 'prosa.csv', 'Hallo,\ndas ist kein Depotexport.\nGruss');
  await expect(toast(page)).toContainText('one row per position');
  await toast(page).getByRole('button', { name: 'Add manually' }).click();
  await expect(toast(page)).toBeHidden();
});

test('guide marks each broker honestly and downloads a template the import reads', async ({ page }) => {
  await fresh(page); await page.goto('/');
  await page.getByRole('button', { name: /guide/i }).first().click();
  const guide = page.getByRole('dialog', { name: 'Export Guide' });
  await expect(guide.getByText(/Direct: export path confirmed/)).toBeVisible();
  await guide.getByRole('button', { name: 'Trade Republic' }).click();
  await expect(guide.locator('#guide-broker-tr .guide-broker__status')).toHaveText('Bookings');
  await expect(guide.getByText(/No positions export, but Celex works out your holdings/)).toContainText('not with real account data');
  const [download] = await Promise.all([page.waitForEvent('download'), guide.getByRole('button', { name: 'Download template' }).click()]);
  expect(download.suggestedFilename()).toBe('celex-vorlage-tr.csv');
  const text = fs.readFileSync(await download.path(), 'utf8');
  expect(text.charCodeAt(0)).toBe(0xFEFF);
  const [head, example] = text.slice(1).split('\n');
  expect(head).toBe('Name;ISIN;Anzahl;Ø Kaufpreis;Aktueller Kurs;Kurswert');
  expect(example.split(';')).toHaveLength(6);
  await page.keyboard.press('Escape');

  // Untouched template: the example row is never imported.
  await upload(page, 'vorlage.csv', text);
  await expect(toast(page)).toContainText('No positions recognised');
  // Filled-in template: the example row replaced by a fictional position.
  await upload(page, 'vorlage.csv', text.replace(/Beispielzeile[^;]*/, 'Test ETF Gamma'));
  const dialog = page.getByRole('dialog', { name: 'Review import' });
  await expect(dialog.getByRole('row').filter({ hasText: 'Test ETF Gamma' })).toContainText('10');
  await dialog.getByRole('button', { name: 'Confirm import', exact: true }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('port_v2')).map(h => [h.name, h.qty]))).toEqual([['Test ETF Gamma', 10]]);
});

test('fidelity is the direct path, unverified brokers say so', async ({ page }) => {
  await fresh(page); await page.goto('/');
  await page.getByRole('button', { name: /guide/i }).first().click();
  const guide = page.getByRole('dialog', { name: 'Export Guide' });
  await expect(guide.locator('#guide-broker-comdirect .guide-broker__status')).toHaveText('Unverified');
  await guide.getByRole('button', { name: 'USA' }).click();
  await expect(guide.locator('#guide-broker-fidelity .guide-broker__status')).toHaveText('Direct');
  await expect(guide.locator('#guide-broker-robinhood .guide-broker__status')).toHaveText('Template');
});

test('phone preview shows the resulting holding and keeps confirm reachable', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await fresh(page); await page.goto('/');
  await upload(page, 'start.csv', start);
  const dialog = page.getByRole('dialog', { name: 'Review import' });
  const cards = dialog.getByRole('list', { name: 'Holding after import' });
  await expect(cards.getByRole('listitem')).toHaveCount(2);
  const first = cards.getByRole('listitem').filter({ hasText: 'Test ETF Alpha' });
  await expect(first).toContainText('Quantity after');
  await expect(first).toContainText('10');
  expect(await dialog.locator('table').count()).toBe(0);
  const confirm = dialog.getByRole('button', { name: 'Confirm import', exact: true });
  await expect(confirm).toBeInViewport();
  expect((await confirm.boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await confirm.click();
  await expect(dialog).toBeHidden();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('port_v2')).length)).toBe(2);
});

test('privacy policy describes the price lookup without absolute promises', async ({ page }) => {
  await fresh(page, { lang: 'de', refreshInterval: 0, showTicker: false });
  await page.goto('/datenschutz');
  const body = page.getByRole('dialog');
  await expect(body).toContainText('ersatzweise ihr Wertpapiername');
  await expect(body).not.toContainText('100%');
  await expect(body).not.toContainText('ausnahmslos');
  await expect(body).not.toContainText('7 bis 14');
  await expect(body).toContainText('Zugriffsprotokolle werden auf unserem Webserver nicht gespeichert');
  await expect(body).toContainText('Cloudflare, Inc.');
  await expect(body).toContainText('EU-US Data Privacy Framework');
});

test('server config matches the privacy policy: no access log, no client IP or cookies to Yahoo', () => {
  const conf = fs.readFileSync('deploy/nginx.conf', 'utf8');
  expect(conf).toMatch(/^\s*access_log off;/m);
  expect(conf).toMatch(/^\s*error_log \S+ crit;/m);
  for (const route of ['/yf1/', '/yf2/']) {
    const block = conf.slice(conf.indexOf(`location ${route}`), conf.indexOf('}', conf.indexOf(`location ${route}`)));
    for (const header of ['Cookie', 'X-Forwarded-For', 'X-Real-IP', 'CF-Connecting-IP', 'True-Client-IP', 'Forwarded']) {
      expect(block, route + ' ' + header).toContain(`proxy_set_header ${header} "";`);
    }
    expect(block).toContain('proxy_hide_header Set-Cookie;');
  }
});

test('the Yahoo proxy forwards exactly the endpoints the app calls', () => {
  const conf = fs.readFileSync('deploy/nginx.conf', 'utf8');
  const source = ['src/lib/market.js', 'src/lib/news.js'].map(f => fs.readFileSync(f, 'utf8')).join('\n');
  // `/${host}/v8/…` runs against both hosts, `/yf1/v1/…` against the named one.
  const used = [...source.matchAll(/`\/(yf[12]|\$\{host\})(\/v\d+\/[a-z/]+)/g)]
    .flatMap(([, host, path]) => (host.startsWith('yf') ? [host] : ['yf1', 'yf2']).map(h => `/${h}${path}${path.endsWith('/') ? '%5EGDAXI' : ''}`));
  expect(new Set(used.map(u => u.split('/')[4]))).toEqual(new Set(['search', 'spark', 'chart']));

  for (const host of ['yf1', 'yf2']) {
    const allowed = conf.match(new RegExp(`if \\(\\$uri !~ "(\\^/${host}/[^"]+)"\\) \\{\\s*return 403;`))?.[1];
    expect(allowed, host).toBeTruthy();
    const passes = path => new RegExp(allowed).test(decodeURIComponent(path));
    for (const path of used.filter(u => u.startsWith(`/${host}/`))) expect(passes(path), path).toBe(true);
    for (const symbol of ['EUR%3DX', 'BRK-B', 'SAP.DE', 'BTC-EUR']) expect(passes(`/${host}/v8/finance/chart/${symbol}`), symbol).toBe(true);
    for (const path of ['/', '/v7/finance/quote', '/v10/finance/quoteSummary/SAP.DE', '/v1/test/getcrumb', '/v8/finance/chart/', '/v1/finance/search/x']) {
      expect(passes(`/${host}${path}`), path).toBe(false);
    }
  }
});
