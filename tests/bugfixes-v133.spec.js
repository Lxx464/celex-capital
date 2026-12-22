import { test, expect } from '@playwright/test';

const HOLDINGS = [
  { name: 'iShares Core MSCI World', isin: 'IE00B4L5Y983', wkn: 'A0RPWH', type: 'ETF', qty: 10, buyPrice: 80, buyCost: 800, price: 100, priceDate: '', value: 1000, gainEur: 200, gainPct: 25 },
  { name: 'Nestlé', isin: 'CH0038863350', wkn: '', type: 'Asset', qty: 5, buyPrice: 90, buyCost: 450, price: 91, priceDate: '', value: 455, gainEur: 5, gainPct: 1.11 },
  { name: 'Bitcoin', isin: '', wkn: 'BTC-EUR', type: 'Asset', qty: 0.0042, buyPrice: 50000, buyCost: 210, price: 60000, priceDate: '', value: 252, gainEur: 42, gainPct: 20 },
];
const QUOTES = { 'EUNL.DE': [110, 'EUR'], 'NESN.SW': [92.65, 'CHF'], 'BTC-EUR': [61000, 'EUR'], 'TSCO.L': [450, 'GBp'], 'EURUSD=X': [1.1, 'USD'], 'GBPUSD=X': [1.3, 'USD'], 'EURCHF=X': [0.9265, 'CHF'] };
const SEARCH = { IE00B4L5Y983: 'EUNL.DE', CH0038863350: 'NESN.SW', 'BTC-EUR': 'BTC-EUR', TESCO: 'TSCO.L' };

async function start(page, path, { holdings = HOLDINGS, lang = 'de' } = {}) {
  await page.addInitScript(([rows, l]) => {
    if (localStorage.getItem('app_settings_v2')) return;
    localStorage.setItem('app_settings_v2', JSON.stringify({ lang: l, showTicker: false, refreshInterval: 0 }));
    if (rows) localStorage.setItem('port_v2', JSON.stringify(rows));
  }, [holdings, lang]);
  await page.route(/\/yf[12]\//, route => {
    const u = new URL(route.request().url());
    if (u.pathname.includes('/chart/')) {
      const symbol = decodeURIComponent(u.pathname.split('/chart/')[1]), q = QUOTES[symbol];
      return q ? route.fulfill({ json: { chart: { result: [{ meta: { symbol, currency: q[1], regularMarketPrice: q[0], chartPreviousClose: q[0] } }] } } }) : route.fulfill({ status: 404, body: '{}' });
    }
    const query = (u.searchParams.get('q') || '').toUpperCase();
    return route.fulfill({ json: {
      quotes: SEARCH[query] ? [{ symbol: SEARCH[query], shortname: query, quoteType: 'EQUITY', exchDisp: 'X' }] : [],
      news: u.searchParams.get('newsCount') !== '0' ? [{ title: 'Nachricht zu ' + query, link: 'https://example.com/' + encodeURIComponent(query), publisher: 'Testblatt', providerPublishTime: Math.floor(Date.now() / 1000) - 600 }] : [],
    } });
  });
  await page.addInitScript(() => { window.__opened = []; window.open = url => { window.__opened.push(url); return null; }; });
  await page.goto(path);
}
const openDetails = el => { for (let d = el.closest('details'); d; d = d.parentElement.closest('details')) d.open = true; };
const opened = page => page.evaluate(() => window.__opened);

test('Enter on a focused row button opens its dialog, and single keys stay inside it', async ({ page }) => {
  await start(page, '/positionen');
  const row = page.locator('.s-pos__table tbody tr').first();
  await row.hover();
  await row.getByRole('button', { name: /^Position löschen/ }).focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Position löschen' });
  await expect(dialog).toBeVisible();
  expect(await opened(page)).toEqual([]);
  await page.keyboard.press('3');
  await expect(page).toHaveURL(/\/positionen$/);
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await page.evaluate(() => document.activeElement.blur());
  await page.keyboard.press('3');
  await expect(page).toHaveURL(/\/verlauf$/);
});

test('Enter on the highlighted row still opens the quote page', async ({ page }) => {
  await start(page, '/positionen');
  await expect(page.locator('.s-pos__table')).toBeVisible();
  await page.keyboard.press('j');
  await page.keyboard.press('Enter');
  expect((await opened(page))[0]).toContain('finance.yahoo.com/quote/');
});

test('positions show small quantities, crypto as crypto, a CHF price in euros and a German total', async ({ page }) => {
  await start(page, '/positionen');
  const table = page.locator('.s-pos__table');
  const btc = table.locator('tbody tr', { hasText: 'Bitcoin' });
  await expect(btc).toContainText('0,0042');
  await expect(btc).toContainText('Krypto');
  await expect(table.locator('tbody tr', { hasText: 'Nestlé' })).toContainText('500,00');
  await expect(table.locator('tfoot')).toContainText(/100,0\s%/);
  await page.locator('.s-pos__search').fill('NESN');
  await expect(table.locator('tbody tr')).toHaveCount(1);
});

test('number fields can be emptied and rebalancing accepts a sale', async ({ page }) => {
  await start(page, '/allokation');
  const field = page.locator('input[aria-label^="Nestlé"]');
  await field.evaluate(openDetails);
  await field.click();
  await page.keyboard.type('-5');
  await expect(field).toHaveValue('-5');

  await field.blur();
  await page.keyboard.press('1');
  const age = page.locator('input[data-number][aria-valuemax="720"]');
  await age.evaluate(openDetails);
  await age.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('Backspace');
  await expect(age).toHaveValue('');
  await page.keyboard.type('48');
  await expect(age).toHaveValue('48');
  await age.fill('');
  await age.blur();
  await expect(age).toHaveValue('48');
});

test('search opens cached news and shows a foreign price in its own currency', async ({ page }) => {
  await start(page, '/news');
  await expect(page.locator('.s-news__row').first()).toBeVisible();
  await page.keyboard.press('ControlOrMeta+k');
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('searchbox').fill('Nachricht');
  const item = dialog.locator('.s-cmd__item', { hasText: 'Testblatt' }).first();
  await expect(item).toBeVisible();
  await item.click();
  expect((await opened(page))[0]).toContain('https://example.com/');

  await page.keyboard.press('ControlOrMeta+k');
  await page.getByRole('dialog').locator('.workspace-toolbar label, .workspace-toolbar [data-slot="switch"]').first().click();
  await page.getByRole('dialog').getByRole('searchbox').fill('Tesco');
  await expect(page.getByRole('dialog').locator('.s-cmd__item', { hasText: 'TSCO.L' })).toContainText('450,00 GBp');
});

test('a Windows-1252 file is imported, a damaged PDF gives a message instead of the crash notice', async ({ page }) => {
  await start(page, '/', { holdings: null });
  const input = page.locator('input[type="file"]').first();
  const text = 'Name;ISIN;Stück;Kurs\nMünchener Rück;DE0008430026;5;500,00';
  await input.setInputFiles({ name: 'kaputt.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n<< /Filter /FlateDecode >>\nstream\nnot compressed at all\nendstream') });
  await expect(page.getByRole('alert').first()).toBeVisible();
  await expect(page.locator('#js-error')).toBeHidden();
  await input.setInputFiles({ name: 'depot.csv', mimeType: 'text/csv', buffer: Buffer.from(text, 'latin1') });
  await expect(page.getByRole('dialog')).toContainText('Münchener Rück');
});

test('trailing slashes open the right page, and closing the imprint returns to /en', async ({ page }) => {
  await start(page, '/demo/positionen/', { holdings: null });
  await expect(page.locator('.s-pos__table')).toBeVisible();
  await page.goto('/impressum/');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.goto('/en/');
  await page.getByRole('button', { name: 'Imprint' }).first().click();
  await expect(page).toHaveURL(/\/impressum$/);
  // The address changes first, the dialog loads after it; Escape needs the open dialog.
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\/en\/?$/);
});

test('a refused clipboard does not bring up the crash notice', async ({ page }) => {
  await start(page, '/positionen');
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('denied')) }, configurable: true }));
  await page.locator('.s-pos__copy').first().click();
  await page.waitForTimeout(200);
  await expect(page.locator('#js-error')).toBeHidden();
});

test('the status bar says so when the exchanges are closed for a holiday', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-25T15:00:00Z'));
  await start(page, '/positionen');
  await expect(page.locator('.statusbar')).toContainText('Feiertag');
});
