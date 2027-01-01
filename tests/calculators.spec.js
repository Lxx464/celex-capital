import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { CALCULATORS, CALCULATOR_HUB, DEPOT_HUB, helpAlternates } from './broker-help-paths.js';

const ORIGIN = 'https://celexstrategy.com';
const PAGES = [...CALCULATORS, CALCULATOR_HUB, DEPOT_HUB].flatMap(pair => ['de', 'en'].map(lang => ({ lang, path: pair[lang], other: pair[lang === 'en' ? 'de' : 'en'], pair })));
const path = (id, lang = 'de') => CALCULATORS.find(c => c.id === id)[lang];
const out = (page, name) => page.locator(`[data-out="${name}"]`);
const field = (page, name) => page.locator(`[data-in="${name}"]`);
/** What a calculator page shows: results, tables, chart. */
const shown = page => page.evaluate(() => ({
  out: [...document.querySelectorAll('[data-out]')].map(el => [el.dataset.out, el.textContent, el.dataset.tone || '']),
  tables: [...document.querySelectorAll('[data-table]')].map(el => [...el.children].map(row => row.outerHTML)),
  lines: [...document.querySelectorAll('[data-plot] polyline')].map(el => el.getAttribute('points')),
  chart: document.querySelector('[data-plot]')?.getAttribute('aria-label'),
}));

for (const { lang, path, other, pair } of PAGES) {
  test(`${path} is complete without JavaScript and shows what the script computes`, async ({ browser, page }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const plain = await context.newPage();
    expect((await plain.goto(path)).ok()).toBe(true);
    await expect(plain.locator('html')).toHaveAttribute('lang', lang);
    await expect(plain.locator('h1')).toHaveCount(1);
    await expect(plain.locator('link[rel="canonical"]')).toHaveAttribute('href', ORIGIN + path);
    expect((await plain.title()).length).toBeLessThanOrEqual(60);
    expect((await plain.locator('meta[name="description"]').getAttribute('content')).length).toBeLessThanOrEqual(160);
    expect(await plain.locator('link[rel="alternate"][hreflang]').evaluateAll(els => els.map(el => [el.hreflang, el.href]))).toEqual(helpAlternates(pair));
    await expect(plain.locator(`.help-header a[href="${other}"]`)).toBeVisible();
    // The hub and every other calculator are linked, never the other language.
    if (pair !== DEPOT_HUB) for (const sibling of [...CALCULATORS, CALCULATOR_HUB, DEPOT_HUB].filter(p => p !== pair)) {
      await expect(plain.locator(`main a[href="${sibling[lang]}"]`).first()).toBeAttached();
    }
    const links = await plain.locator('main a').evaluateAll(els => els.map(el => el.getAttribute('href')));
    // Links to the law and the ministry leave the site on purpose.
    for (const href of links.filter(href => !href.startsWith('https://'))) expect(/^\/en(\/|#|$)/.test(href), href).toBe(lang === 'en' && !href.startsWith('#'));
    for (const hash of links.filter(href => href.startsWith('#'))) await expect(plain.locator(hash), hash).toHaveCount(1);
    const jsonLd = await plain.locator('script[type="application/ld+json"]').allTextContents();
    for (const text of jsonLd) expect(JSON.parse(text).itemListElement[0].item).toBe(ORIGIN + CALCULATOR_HUB[lang]);

    if (CALCULATORS.includes(pair)) {
      const baked = await shown(plain);
      expect(baked.out.length).toBeGreaterThanOrEqual(3);
      await page.goto(path);
      await expect(page.locator('[data-remove]').or(page.locator('[data-slider]')).or(page.locator('[data-table="capital"]')).first()).toBeAttached();
      await expect.poll(() => page.evaluate(() => performance.getEntriesByType('resource').some(r => /assets\/main-|calculators\/main/.test(r.name)))).toBe(true);
      expect(await shown(page)).toEqual(baked);
    }
    await context.close();
  });
}

test('average price: German numbers, more buys, a target', async ({ page }) => {
  await page.goto(path('average'));
  await field(page, 'qty').first().fill('1.200');
  await field(page, 'price').first().fill('10,50');
  await field(page, 'fee').first().fill('');
  await field(page, 'fee').first().blur();
  await field(page, 'qty').first().blur();
  await expect(field(page, 'qty').first()).toHaveValue('1200');
  // 1,200 × 10.50 + 15 × 98.50 + 1 = 14,078.50 over 1,215 shares
  await expect(out(page, 'average')).toHaveText('11,59 €');
  await expect(out(page, 'qty')).toHaveText('1.215');

  // A new buy counts once shares and price are there.
  await page.getByRole('button', { name: 'Kauf hinzufügen' }).click();
  const third = page.getByRole('group', { name: 'Kauf 3' });
  await expect(third.locator('[data-in="qty"]')).toBeFocused();
  await expect(page.locator('[data-message]')).toHaveText('');
  await third.locator('[data-in="qty"]').fill('785');
  await expect(page.locator('[data-message]')).toHaveText('Kauf 3 zählt noch nicht: Stück und Kurs fehlen.');
  await expect(out(page, 'qty')).toHaveText('1.215');
  await third.locator('[data-in="price"]').fill('8');
  await expect(out(page, 'qty')).toHaveText('2.000');
  await expect(page.locator('[data-message]')).toHaveText('');

  // Removing one renumbers the rest and keeps their numbers.
  await page.getByRole('button', { name: 'Kauf 2 entfernen' }).click();
  await expect(page.locator('[data-row]')).toHaveCount(2);
  await expect(page.getByRole('group', { name: 'Kauf 2' }).locator('[data-in="qty"]')).toHaveValue('785');
  await expect(out(page, 'invested')).toHaveText('18.880,00 €');

  await field(page, 'now').fill('8');
  await field(page, 'target').fill('9');
  // 1,985 × (9.5113 − 9) ÷ (9 − 8) = 1,015 shares
  await expect(out(page, 'extra')).toHaveText('Für einen Durchschnitt von 9,00 € müsstest du beim Kurs von 8,00 € noch 1.015 Stück kaufen. Das kostet 8.120,00 €, ohne Gebühren.');
  await field(page, 'target').fill('7');
  await expect(out(page, 'extra')).toContainText('7,00 € erreichst du mit einem Kauf zu 8,00 € nicht.');
});

test('an entry that is no number is named and hides the result', async ({ page }) => {
  await page.goto(path('average'));
  await field(page, 'price').first().fill('abc');
  await expect(page.locator('[data-message]')).toHaveText('Kurs: bitte eine Zahl von 0 bis 1.000.000.000 eingeben.');
  await expect(field(page, 'price').first()).toHaveAttribute('aria-invalid', 'true');
  await expect(out(page, 'average')).toHaveText('–');
  await expect(out(page, 'gain')).toHaveText('–');
  await field(page, 'price').first().fill('120');
  await expect(out(page, 'average')).toHaveText('107,18 €');
  await expect(page.locator('[aria-invalid]')).toHaveCount(0);
});

test('dividends: both questions, funds, allowance', async ({ page }) => {
  await page.goto(path('dividends'));
  await expect(out(page, 'month')).toHaveText('129,35 €');
  await field(page, 'exempt').selectOption('30');
  await expect(out(page, 'taxes')).toHaveText('59,34 €');
  await field(page, 'exempt').selectOption('0');
  await page.getByRole('radio', { name: 'Wie viel Kapital brauche ich?' }).check();
  await expect(field(page, 'net')).toBeVisible();
  await expect(field(page, 'capital')).toBeHidden();
  await expect(out(page, 'need')).toHaveText('222.605 €');
  await expect(out(page, 'year')).toHaveText('6.000,00 €');
  await field(page, 'allowance').fill('2000');
  await expect(out(page, 'need')).toHaveText('212.370 €');
  // The table follows the tax fields.
  await expect(page.locator('[data-table="capital"] tr').first()).toContainText('40.000 €');
  await field(page, 'yield').fill('0');
  await expect(page.locator('[data-message]')).toHaveText('Ohne Dividendenrendite gibt es keine Ausschüttung.');
  await expect(out(page, 'need')).toHaveText('–');
});

test('Vorabpauschale: several funds, purchases during the year, allowance', async ({ page }) => {
  await page.goto(path('advance'));
  const funds = page.locator('[data-table="funds"] li');
  await expect(out(page, 'due')).toHaveText('67,10 €');
  await expect(funds).toHaveCount(2);
  await field(page, 'allowance').fill('2000');
  await expect(out(page, 'due')).toHaveText('0,00 €');
  await expect(out(page, 'advice')).toHaveText('Dein Pauschbetrag deckt alles ab, es wird nichts abgebucht. Danach sind noch 745,60 € frei.');
  // Bought in June: five full months before it, so 7/12 of 1,792.
  await field(page, 'bought').first().selectOption({ label: 'Im Juni 2026' });
  await expect(out(page, 'total')).toHaveText('1.045,33 €');
  await field(page, 'bought').first().selectOption({ label: 'Sparplan, jeden Monat 2026' });
  await expect(out(page, 'total')).toHaveText('970,67 €');
  // A loss leaves nothing to tax, for the one fund and for all of them.
  await field(page, 'end').first().fill('95');
  await expect(funds.first()).toContainText('Kein Plus im Jahr');
  await expect(out(page, 'advice')).toHaveText('Für diese Fonds fällt keine Vorabpauschale an.');

  await page.getByRole('button', { name: 'Fonds hinzufügen' }).click();
  const third = page.getByRole('group', { name: 'Fonds 3' });
  await third.locator('[data-in="name"]').fill('<b>Anleihen</b>');
  await expect(page.locator('[data-message]')).toHaveText('');
  await third.locator('[data-in="qty"]').fill('1.000');
  await expect(page.locator('[data-message]')).toHaveText('Fonds 3 zählt noch nicht: Stück und beide Kurse müssen ausgefüllt sein.');
  await third.locator('[data-in="start"]').fill('50');
  await third.locator('[data-in="end"]').fill('50,50');
  await third.locator('[data-in="exempt"]').selectOption('0');
  // The base return would be 1.12 per share, the gain is only 0.50.
  await expect(funds.last()).toContainText('<b>Anleihen</b>');
  await expect(funds.last()).toContainText('Auf den Wertzuwachs begrenzt. Davon steuerpflichtig: 500,00 €');

  await field(page, 'rate').fill('0');
  await expect(page.locator('[data-message]')).toHaveText('Basiszins: bitte eine Zahl von 0,01 bis 20 eingeben.');
  await expect(out(page, 'due')).toHaveText('–');
  await expect(funds.first()).toBeHidden();
});

test('rebalancing: with and without selling, targets must add up', async ({ page }) => {
  await page.goto(path('rebalancing'));
  const plan = page.locator('[data-table="plan"] li strong');
  await expect(plan).toHaveText(['Kaufen 1.025,00 €', 'Kaufen 975,00 €', 'nichts tun']);
  await page.getByRole('radio', { name: 'Kaufen und verkaufen' }).check();
  await expect(plan).toHaveText(['Kaufen 2.120,00 €', 'Kaufen 1.340,00 €', 'Verkaufen 1.460,00 €']);
  await expect(out(page, 'without')).toHaveText('Danach entspricht dein Depot genau dem Ziel.');
  await field(page, 'share').first().fill('50');
  await expect(page.locator('[data-message]')).toHaveText(/Die Ziele ergeben zusammen 90\s%\./);
  await expect(plan.first()).toBeHidden();
  await page.getByRole('button', { name: 'Position hinzufügen' }).click();
  await page.getByRole('group', { name: 'Position 4' }).locator('[data-in="name"]').fill('<b>Gold</b>');
  await page.getByRole('group', { name: 'Position 4' }).locator('[data-in="share"]').fill('10');
  await expect(plan).toHaveCount(4);
  await expect(page.locator('.calc-plan__name').last()).toHaveText('<b>Gold</b>');
  await expect(plan.last()).toHaveText('Kaufen 2.720,00 €');
});

test('savings plan: slider and field stay together, the chart reads out a year', async ({ page }) => {
  await page.goto(path('savings'));
  await expect(out(page, 'wealth')).toHaveText('135.865 €');
  const slider = page.getByRole('slider', { name: 'Laufzeit in Jahren' });
  await slider.press('ArrowLeft');
  await expect(field(page, 'years')).toHaveValue('24');
  await expect(page.locator('[data-table="years"] tr')).toHaveCount(24);
  await field(page, 'years').fill('10');
  await expect(slider).toHaveValue('10');
  await expect(out(page, 'paid')).toHaveText('25.000 €');
  await field(page, 'years').fill('2,5');
  await expect(page.locator('[data-message]')).toHaveText('Laufzeit in Jahren: bitte eine Zahl von 1 bis 60 eingeben.');
  await expect(page.locator('[data-chart]')).toBeHidden();
  await field(page, 'years').fill('10');
  const box = await page.locator('[data-plot]').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + 50);
  await expect(out(page, 'readout')).toContainText('Nach 5 Jahren');
  await page.mouse.move(box.x + box.width / 2, box.y - 60);
  await expect(out(page, 'readout')).toContainText('Nach 10 Jahren');
  // Without return, fees and inflation the plan is what was paid in.
  for (const name of ['growth', 'fees', 'inflation']) await field(page, name).fill('0');
  for (const name of ['wealth', 'paid', 'real']) await expect(out(page, name)).toHaveText('25.000 €');
  await expect(out(page, 'gain')).toHaveText('0 €');
});

test('the English pages read English numbers and other currencies', async ({ page }) => {
  await page.goto(path('average', 'en'));
  await field(page, 'qty').first().fill('1,200');
  await field(page, 'qty').first().blur();
  await expect(field(page, 'qty').first()).toHaveValue('1200');
  await field(page, 'currency').selectOption('USD');
  await expect(out(page, 'average')).toHaveText('$119.74');
  await expect(page.locator('[data-unit]').first()).toHaveText('$');
  // A row added later shows the chosen currency too.
  await page.getByRole('button', { name: 'Add a buy' }).click();
  await expect(page.locator('[data-row]').last().locator('[data-unit]').first()).toHaveText('$');
});

test('calculators run under the production CSP and send nothing that is typed', async ({ page }) => {
  const csp = readFileSync('deploy/security-headers.conf', 'utf8').match(/Content-Security-Policy "([^"]+)"/)[1];
  await page.route('**/*', async route => {
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': csp } });
  });
  const violations = [], requests = [];
  page.on('console', msg => { if (/Content Security Policy/.test(msg.text())) violations.push(msg.text()); });
  page.on('pageerror', error => violations.push(error.message));
  for (const { id } of CALCULATORS) {
    await page.goto(path(id), { waitUntil: 'networkidle' });
    const log = request => requests.push(request.url());
    page.on('request', log);
    const input = page.locator('input[data-in][inputmode]').first();
    await input.fill('7');
    await input.blur();
    await expect(page.locator('.calc')).toBeVisible();
    page.off('request', log);
  }
  expect(violations).toEqual([]);
  expect(requests).toEqual([]);
});

test('calculators and sample portfolios fit a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  for (const { path } of PAGES) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), path).toBe(true);
    for (const el of await page.locator('.help-actions a, .help-header a, .calc button, .calc select, .calc input[data-in], .calc-slider, .calc-mode label, .calc-index a, summary').all()) {
      if (await el.isVisible()) expect((await el.boundingBox()).height, path).toBeGreaterThanOrEqual(43.9);
    }
    // iOS zooms into fields with less than 16px.
    expect(await page.locator('.calc input[data-in], .calc select').evaluateAll(els => els.every(el => parseFloat(getComputedStyle(el).fontSize) >= 16)), path).toBe(true);
  }
});
