import { test, expect } from '@playwright/test';
import { TOPIC_PAIRS } from './broker-help-paths.js';

const position = (name, isin, qty, price) => ({ name, isin, wkn: '', type: 'Asset', qty, buyPrice: price / 2, buyCost: qty * price / 2, price, value: qty * price, gainEur: qty * price / 2, gainPct: 100, priceDate: '' });
const HOLDINGS = [position('SAP SE', 'DE0007164600', 10, 200), position('Allianz SE', 'DE0008404005', 5, 340)];
const SECOND = { id: 'b', name: 'Altersvorsorge mit langem Namen', data: { port_v2: JSON.stringify(HOLDINGS.slice(0, 1)), port_synced: '01.10.2026' } };

async function start(page, path, { holdings = HOLDINGS, accounts, ticker = false } = {}) {
  await page.route(/\/yf[12]\//, route => {
    const url = new URL(route.request().url());
    if (url.pathname.includes('/finance/search') && url.searchParams.get('q') === 'SAP') return route.fulfill({ json: { quotes: [{ symbol: 'SAP.DE', shortname: 'SAP SE', quoteType: 'EQUITY', typeDisp: 'Equity' }], news: [] } });
    return route.fulfill({ status: 503, body: '{}' });
  });
  await page.addInitScript(([rows, list, showTicker]) => {
    if (localStorage.getItem('app_settings_v2')) return;
    localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'de', refreshInterval: 0, showTicker }));
    if (rows) localStorage.setItem('port_v2', JSON.stringify(rows));
    if (list) localStorage.setItem('celex_accounts_v1', JSON.stringify({ active: 'default', accounts: [{ id: 'default', name: '', data: {} }, ...list] }));
  }, [holdings, accounts, ticker]);
  await page.goto(path);
}
const top = locator => locator.evaluate(e => e.getBoundingClientRect().top);

test.describe('phones start with the content', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  for (const [path, content] of [['/positionen', '.h-card'], ['/verlauf', '[role=tablist]'], ['/allokation', '.cx-panel'], ['/dividenden', '.cx-panel'], ['/simulation', '.cx-panel']]) {
    test(`${path}: title first, explanation and portfolios at the end`, async ({ page }) => {
      await start(page, path);
      const first = page.locator(`main :is(${content})`).first();
      await expect(first).toBeVisible();
      if (path === '/positionen') await expect(page.locator('main .data-state[role=alert]')).toBeVisible();   // the note about old prices pushes the list down
      expect(await top(first)).toBeLessThan(path === '/positionen' ? 480 : 300);   // the list has its own search and filter above
      // One reading for all three: charts below still load and change their height.
      const [panel, help, begin] = await page.evaluate(content => ['.accounts-panel', 'section.screen-intro', `main :is(${content})`].map(q => document.querySelector(q).getBoundingClientRect().top), content);
      expect(panel).toBeGreaterThan(begin);
      expect(help).toBeGreaterThan(begin);
    });
  }
  test('portfolio and prices stay in reach in the top bar', async ({ page }) => {
    await start(page, '/positionen', { accounts: [SECOND] });
    const bar = page.locator('.contextbar');
    await expect(bar.getByRole('button', { name: 'Kurse aktualisieren' })).toBeVisible();
    await bar.getByRole('combobox', { name: 'Aktives Depot' }).selectOption('b');
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('port_v2')).length)).toBe(1);
    await expect(bar.getByRole('combobox', { name: 'Aktives Depot' })).toHaveValue('b');
    expect(await bar.evaluate(e => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
  });
  test('the start page shows the name at the top, also at 320 px', async ({ page }) => {
    await start(page, '/', { holdings: null });
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      const brand = page.locator('#app .contextbar__brand'), actions = page.locator('#app .contextbar__actions');
      await expect(brand).toHaveText('Celex Tracker');
      const right = await brand.evaluate(e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().right; });
      expect(right).toBeLessThanOrEqual(await actions.evaluate(e => e.firstElementChild.getBoundingClientRect().left));
    }
  });
});

test('a portfolio can be renamed and deleted, the last one stays', async ({ page }) => {
  await start(page, '/positionen', { accounts: [SECOND] });
  const panel = page.locator('.accounts-panel');
  await panel.locator('summary').click();
  await panel.getByRole('button', { name: 'Umbenennen: ' + SECOND.name }).click();
  await page.keyboard.type('Rente');
  await page.keyboard.press('Enter');
  await panel.getByRole('button', { name: 'Depot löschen: Rente' }).click();
  const dialog = page.getByRole('dialog', { name: 'Depot löschen' });
  await expect(dialog).toContainText('„Rente“ mit 1 Positionen');
  await dialog.getByRole('button', { name: 'Abbrechen' }).click();
  await expect(panel.getByRole('button', { name: 'Depot löschen: Rente' })).toBeVisible();
  await panel.getByRole('button', { name: 'Depot löschen: Rente' }).click();
  await dialog.getByRole('button', { name: 'Depot löschen', exact: true }).click();
  await expect(panel.getByRole('button', { name: /^Depot löschen/ })).toHaveCount(0);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('celex_accounts_v1')).accounts.map(a => a.id))).toEqual(['default']);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('port_v2')).length)).toBe(2);
});

test('deleting the open portfolio opens another one with its own positions', async ({ page }) => {
  await start(page, '/positionen', { accounts: [SECOND] });
  const panel = page.locator('.accounts-panel');
  await panel.locator('summary').click();
  await panel.getByRole('button', { name: /^Depot löschen/ }).first().click();
  await page.getByRole('dialog').getByRole('button', { name: 'Depot löschen', exact: true }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('celex_accounts_v1')).active)).toBe('b');
  await page.goto('/positionen');
  await expect(page.locator('.s-pos__table tbody tr')).toHaveCount(1);
});

test('positions typed in by hand survive a reload and can be discarded', async ({ page }) => {
  await start(page, '/#import', { holdings: null });
  const open = () => page.getByRole('button', { name: /manuell/i }).first().click();
  await open();
  await page.locator('.manual input[type=search]').fill('SAP');
  await page.locator('.manual__results button').first().click();
  const qty = page.locator('.manual__fields input').first();
  await qty.fill('12,5');
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('celex_manual_draft_v1') || '')).toContain('12');
  await page.reload();
  await open();
  await expect(qty).toHaveValue('12,5');
  await expect(page.getByText('Deine angefangene Eingabe ist noch da.')).toBeVisible();
  await page.getByRole('button', { name: 'Eingabe verwerfen' }).click();
  await expect(qty).toHaveCount(0);
  expect(await page.evaluate(() => sessionStorage.getItem('celex_manual_draft_v1'))).toBeNull();
});

test('the price tape stops and runs again on request', async ({ page }) => {
  await start(page, '/', { ticker: true });
  await page.getByRole('button', { name: /Kursband anhalten/ }).click();
  await expect(page.locator('.ticker__track')).toHaveClass(/is-paused/);
  await page.getByRole('button', { name: /Kursband weiterlaufen lassen/ }).click();
  await expect(page.locator('.ticker__track')).not.toHaveClass(/is-paused/);
});

test('topic pages are complete without JavaScript and linked from the list of guides', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  for (const lang of ['de', 'en']) {
    await page.goto(lang === 'de' ? '/hilfe/' : '/en/help/');
    for (const pair of TOPIC_PAIRS) await expect(page.locator(`main a[href="${pair[lang]}"]`), pair[lang]).toHaveCount(1);
    for (const pair of TOPIC_PAIRS) {
      await page.goto(pair[lang]);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://celexstrategy.com' + pair[lang]);
      expect((await page.title()).length, pair[lang]).toBeLessThanOrEqual(62);
      expect((await page.locator('meta[name=description]').getAttribute('content')).length, pair[lang]).toBeLessThanOrEqual(160);
      expect((await page.locator('main').innerText()).length, pair[lang]).toBeGreaterThan(1500);
    }
  }
  await context.close();
});

test('no static page scrolls sideways on a small phone, and tables keep words whole', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  for (const path of [...TOPIC_PAIRS.flatMap(p => [p.de, p.en]), '/hilfe/', '/hilfe/trade-republic-depot-importieren/', '/en/help/import-trade-republic/']) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0);
    expect(await page.locator('td').first().evaluate(e => getComputedStyle(e).overflowWrap), path).not.toBe('anywhere');
  }
});
