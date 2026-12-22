import { test, expect } from '@playwright/test';

// Synthetic files only. No real portfolio data.
const FIDELITY = 'Symbol,Description,Quantity,Last Price,Current Value,Average Cost Basis\nAAPL,APPLE INC,10,$250.00,"$2,500.00",$150.00';
const FLEX = 'Symbol,Description,Quantity,Mark Price,Position Value,Cost Basis Price,Cost Basis Money\nAAPL,APPLE INC,10,250,2500,150,1500';
const FLEX_MIXED = 'Symbol,Description,CurrencyPrimary,Quantity,Mark Price,Position Value,Cost Basis Price,Cost Basis Money\nAAPL,APPLE INC,USD,10,250,2500,150,1500\nSAP,SAP SE,EUR,5,175,875,120,600';
const SCALABLE = 'date;time;status;reference;description;assetType;type;isin;shares;price;amount;fee;tax;currency\n2026-03-02;09:12:00;Executed;"T1";"iShares Core MSCI World";Security;Buy;IE00B4L5Y983;10;100,50;-1005,00;0,99;0,00;EUR\n2026-04-02;09:12:00;Executed;"T2";"SAP";Security;Sell;DE0007164600;5;180,00;900,00;0,99;12,00;EUR\n2026-04-03;09:12:00;Cancelled;"T3";"Allianz";Security;Buy;DE0008404005;3;300,00;-900,00;0,00;0,00;EUR';

/** Quotes by symbol [price, currency]; everything else fails. `state.quotes` can change during a test. */
async function open(page, quotes = {}, init = {}) {
  const state = { quotes };
  await page.route(/\/yf[12]\//, route => {
    const url = new URL(route.request().url());
    const hit = state.quotes[decodeURIComponent(url.pathname.split('/chart/')[1] || '')];
    if (hit) return route.fulfill({ json: { chart: { result: [{ meta: { symbol: decodeURIComponent(url.pathname.split('/chart/')[1]), regularMarketPrice: hit[0], chartPreviousClose: hit[0], currency: hit[1] } }] } } });
    if (url.pathname.includes('/search')) return route.fulfill({ json: { quotes: state.search?.[url.searchParams.get('q')] || [] } });
    return route.fulfill({ status: 503, body: '{}' });
  });
  await page.addInitScript(values => {
    localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'de', showTicker: false, refreshInterval: 0 }));
    for (const [k, v] of Object.entries(values)) if (localStorage.getItem(k) === null) localStorage.setItem(k, v);
  }, init);
  await page.goto('/');
  return state;
}
const choose = (page, name, text) => page.locator('.s-import input[type=file]').setInputFiles({ name, mimeType: 'text/csv', buffer: Buffer.from(text) });
const review = page => page.getByRole('dialog', { name: 'Import prüfen' });
const currency = page => review(page).getByLabel('Währung der Beträge in der Datei');
const confirm = page => review(page).getByRole('button', { name: 'Import bestätigen' });
const stored = page => page.evaluate(() => JSON.parse(localStorage.getItem('port_v2')));

test('a dollar file is stored in euros and the preview says at which rate', async ({ page }) => {
  await open(page, { 'EURUSD=X': [1.25, 'USD'] });
  await choose(page, 'fidelity.csv', FIDELITY);
  await expect(currency(page)).toHaveValue('USD');
  await expect(review(page)).toContainText('1 € = 1,2500 USD');
  await expect(review(page)).toContainText('2.000,00'); // 2,500 USD
  await confirm(page).click();
  expect((await stored(page))[0]).toMatchObject({ qty: 10, buyPrice: 120, buyCost: 1200, price: 200, value: 2000 });
});

test('without a rate nothing is saved until it can be loaded', async ({ page }) => {
  const state = await open(page);
  await choose(page, 'fidelity.csv', FIDELITY);
  await expect(review(page).getByRole('alert')).toContainText('Wechselkurs konnte nicht geladen werden');
  await expect(confirm(page)).toBeDisabled();
  state.quotes = { 'EURUSD=X': [1.25, 'USD'] };
  await review(page).getByRole('button', { name: 'Erneut versuchen' }).click();
  await confirm(page).click();
  expect((await stored(page))[0].buyCost).toBe(1200);
});

test('a file that names no currency asks, the corrected values are in that currency', async ({ page }) => {
  await open(page, { 'EURUSD=X': [1.25, 'USD'] });
  await choose(page, 'flex.csv', FLEX);
  await expect(currency(page)).toHaveValue('');
  await expect(confirm(page)).toBeDisabled();
  await currency(page).selectOption('USD');
  await review(page).getByText('Werte korrigieren').click();
  await review(page).getByLabel('Einstandswert (USD)').fill('1000');
  await confirm(page).click();
  expect((await stored(page))[0]).toMatchObject({ buyCost: 800, buyPrice: 80, value: 2000 });
});

test('several currencies in one file are converted row by row', async ({ page }) => {
  await open(page, { 'EURUSD=X': [1.25, 'USD'] });
  await choose(page, 'flex.csv', FLEX_MIXED);
  await expect(currency(page)).toHaveValue('file');
  await confirm(page).click();
  expect((await stored(page)).map(h => h.buyCost)).toEqual([1200, 600]);
});

test('a euro file needs no rate and shows no conversion note', async ({ page }) => {
  await open(page);
  await choose(page, 'eur.csv', 'Name;ISIN;Anzahl;Kurs;Kaufkurs\nSAP;DE0007164600;5;175,50;120,00');
  await expect(currency(page)).toHaveValue('EUR');
  await expect(review(page)).not.toContainText('1 € =');
  await confirm(page).click();
  expect((await stored(page))[0].buyCost).toBe(600);
});

test('a Scalable transaction list becomes holdings in euros, without cancelled orders and unexplained sales', async ({ page }) => {
  await open(page);
  await choose(page, 'scalable.csv', SCALABLE);
  await expect(currency(page)).toHaveValue('EUR');
  await expect(review(page)).toContainText('Nicht ausgeführte Aufträge');
  await expect(review(page).locator('.icheck__issues')).toContainText('SAP: Käufe fehlen in der Datei');
  await confirm(page).click();
  expect((await stored(page)).map(h => [h.name, h.qty, h.buyCost])).toEqual([['iShares Core MSCI World', 10, 1005]]);
});

test('a stored price of another security disappears', async ({ page }) => {
  const holding = { name: 'Alphabet A', isin: 'US02079K3059', wkn: '', type: 'Asset', qty: 1, buyPrice: 150, buyCost: 150, price: 260, priceDate: '', value: 260, gainEur: 110, gainPct: 73.33 };
  const other = { ...holding, name: 'Unbekannt AG', isin: '' };
  const wrong = { price: 23.18, nativePrice: 25, fxRate: 0.93, pct: 0, currency: 'USD', symbol: 'GMIX', fetchedAt: 1, stale: false };
  await open(page, { 'EURUSD=X': [1.25, 'USD'], 'GBPUSD=X': [1.3, 'USD'], 'ABEA.DE': [270, 'EUR'] }, {
    port_v2: JSON.stringify([holding, other]), 'isin_ALPHABET A': 'GMIX', 'isin_UNBEKANNT AG': 'GMIX',
    live_prices_v1: JSON.stringify({ US02079K3059: wrong, 'Unbekannt AG': wrong }),
  });
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('live_prices_v1')))).toMatchObject({ US02079K3059: { price: 270, symbol: 'ABEA.DE' } });
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('live_prices_v1'))['Unbekannt AG'])).toBeUndefined();
});
