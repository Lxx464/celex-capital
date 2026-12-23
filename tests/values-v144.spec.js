import { test, expect } from '@playwright/test';

// v144: prices, sectors and news as Yahoo answers them since 2026, and figures
// that no longer count purchases as profit. Every name and amount is made up.

const DAY = 86400000;
const iso = back => new Date(Date.now() - back * DAY).toISOString().slice(0, 10);
const row = (name, isin, qty, price, buyPrice = price) => ({ name, isin, wkn: '', type: '', qty, price, value: qty * price, buyPrice, buyCost: qty * buyPrice, gain: qty * (price - buyPrice), gainPct: (price / buyPrice - 1) * 100 });
const HOLDINGS = [row('Netflix Inc', 'US64110L1061', 10, 90, 80), row('SAP SE', 'DE0007164600', 5, 180, 150), row('Core MSCI World', 'IE00B4L5Y983', 20, 100, 90)];
const LISTINGS = {
  US64110L1061: { symbol: 'NFC.DE', longname: 'Netflix, Inc.', sector: 'Communication Services', quoteType: 'EQUITY' },
  DE0007164600: { symbol: 'SAP.DE', longname: 'SAP SE', sector: 'Technology', quoteType: 'EQUITY' },
  IE00B4L5Y983: { symbol: 'EUNL.DE', longname: 'iShares Core MSCI World UCITS ETF', quoteType: 'ETF' },
  DE0008404005: { symbol: 'ALV.DE', longname: 'Allianz SE', sector: 'Financial Services', quoteType: 'EQUITY' },
};
const PRICES = { 'NFC.DE': 100, 'SAP.DE': 200, 'EUNL.DE': 110, 'ALV.DE': 300, 'EURUSD=X': 1.1, 'GBPUSD=X': 1.3 };

const LENGTH = { '1d': 1, '5d': 5, '1mo': 22, '3mo': 64, '1y': 252 };
/** Closes rising by 10 % over the range, up to today's price. */
function history(price, range) {
  const n = LENGTH[range] || 252, now = Math.floor(Date.now() / 1000);
  return { timestamp: Array.from({ length: n }, (_, i) => now - (n - 1 - i) * 86400), close: Array.from({ length: n }, (_, i) => price / 1.1 * (1 + 0.1 * (n > 1 ? i / (n - 1) : 1))) };
}

async function start(page, path, { store = {}, holdings = HOLDINGS, journal, dividends = {}, lang = 'de' } = {}) {
  const calls = { spark: [], chart: [], search: [] };
  await page.addInitScript(([rows, states, extra, language]) => {
    if (localStorage.getItem('app_settings_v2')) return;
    localStorage.setItem('app_settings_v2', JSON.stringify({ lang: language, showTicker: false, refreshInterval: 0 }));
    if (rows) localStorage.setItem('port_v2', JSON.stringify(rows));
    if (states) localStorage.setItem('celex_journal_v1', JSON.stringify(states));
    Object.entries(extra).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v)));
  }, [holdings, journal, store, lang]);
  await page.route(/\/yf[12]\//, route => {
    const url = new URL(route.request().url()), query = url.searchParams;
    const answer = symbol => {
      const price = PRICES[symbol], { timestamp, close } = history(price, query.get('range'));
      return { meta: { symbol, currency: symbol.endsWith('=X') ? 'USD' : 'EUR', instrumentType: symbol === 'EUNL.DE' ? 'ETF' : 'EQUITY', regularMarketPrice: price, chartPreviousClose: price * 0.99, regularMarketTime: Math.floor(Date.now() / 1000) }, timestamp, indicators: { quote: [{ close }] } };
    };
    if (url.pathname.endsWith('/v7/finance/spark')) {
      const symbols = query.get('symbols').split(',');
      calls.spark.push({ symbols, range: query.get('range') });
      return route.fulfill({ json: { spark: { result: symbols.filter(s => PRICES[s]).map(symbol => ({ symbol, response: [answer(symbol)] })) } } });
    }
    if (url.pathname.includes('/chart/')) {
      const symbol = decodeURIComponent(url.pathname.split('/chart/')[1]);
      calls.chart.push({ symbol, range: query.get('range') });
      if (!PRICES[symbol]) return route.fulfill({ status: 404, json: {} });
      return route.fulfill({ json: { chart: { result: [{ ...answer(symbol), events: { dividends: Object.fromEntries((dividends[symbol] || []).map(d => [d.date, d])) } }] } } });
    }
    const q = query.get('q'), listing = LISTINGS[q] || Object.values(LISTINGS).find(l => l.symbol === q);
    calls.search.push({ q, lang: query.get('lang') });
    const german = query.get('lang') === 'de-DE';
    const news = +query.get('newsCount') && !(german && q === 'Netflix') ? [{ title: `${q.startsWith('^') ? 'Börse' : q} ${german ? 'auf Deutsch' : 'in English'}`, link: 'https://example.com/' + encodeURIComponent(q), publisher: 'Quelle', providerPublishTime: Math.floor(Date.now() / 1000) - 600 }] : [];
    return route.fulfill({ json: { quotes: listing ? [listing] : [], news } });
  });
  await page.goto(path);
  return calls;
}
const metric = (page, label) => page.locator('.journal-metrics__item').filter({ hasText: label });
const amount = text => Number(text.replace(/[^\d,−-]/g, '').replace('−', '-').replace(',', '.'));

test('the first day after an import already shows a chart, named as an estimate', async ({ page }) => {
  const today = { snapshots: [{ id: 's', date: iso(0), value: 3800, source: 'csv', holdings: HOLDINGS }], events: [], flowsConfirmed: false };
  await start(page, '/', { journal: today });
  await expect(page.locator('.chart-svg').first()).toBeVisible();
  await expect(page.getByText('Mindestens zwei Depotstände')).toHaveCount(0);
  await expect(page.getByText('Geschätzt aus früheren Kursen').first()).toContainText('keine tatsächliche Depotrendite');
  await expect(page.locator('.chart-pct').first()).toContainText('+10,00');
  await page.goto('/verlauf');
  await expect(page.locator('.chart-svg').first()).toBeVisible();
  await expect(page.getByText('Geschätzt aus früheren Kursen').first()).toContainText('eigene Depotstände');
});

test('all prices arrive in one request, whatever the number of positions', async ({ page }) => {
  const calls = await start(page, '/positionen');
  await expect(page.locator('.s-pos__table .quote-badge--fresh')).toHaveCount(3);
  expect(calls.chart.filter(c => c.range === '1d')).toEqual([]);
  calls.spark.length = 0;
  await page.keyboard.press('r');
  await expect.poll(() => calls.spark.length).toBe(1);
  expect(calls.spark[0].symbols).toEqual(expect.arrayContaining(['NFC.DE', 'SAP.DE', 'EUNL.DE', 'EURUSD=X', 'GBPUSD=X']));
});

test('a purchase in the range is not shown as performance', async ({ page }) => {
  const buy = { id: 't1', date: iso(30), type: 'buy', isin: 'DE0007164600', quantity: 4, amount: 760, fee: 0, currency: 'EUR' };
  await start(page, '/verlauf', { holdings: [HOLDINGS[1]], store: { 'celex_workspace_v1:personal:transactions': [buy] } });
  const change = page.locator('.chart-pct').first();
  await expect(change).toContainText('Kursentwicklung');
  await expect(change).toContainText('+10,00');                       // the value itself went up fivefold
});

test('the simulation starts with the yield of the portfolio and takes another one', async ({ page }) => {
  const paid = back => Math.floor(Date.now() / 1000) - back * 86400;
  // 5 SAP × 9.60 € on 4,200 € in total
  const calls = await start(page, '/simulation', { dividends: { 'SAP.DE': [{ amount: 9.6, date: paid(200) }] } });
  const control = page.locator('.s-sim__control').filter({ hasText: 'Dividendenrendite' });
  const field = control.locator('input[data-number]');
  await expect(control).toContainText('Aus deinem Depot');
  await expect(field).toHaveValue('1,14');
  await field.fill('3'); await field.blur();
  const reset = control.getByRole('button', { name: /Wert aus deinem Depot nehmen/ });
  await expect(reset).toContainText('1,14');
  await page.reload();
  await expect(field).toHaveValue('3');
  await reset.click();
  await expect(field).toHaveValue('1,14');
  await expect(reset).toHaveCount(0);
  expect(calls.chart.length).toBeGreaterThan(0);
});

test('a portfolio without distributions simulates none and says so', async ({ page }) => {
  await start(page, '/simulation');
  const control = page.locator('.s-sim__control').filter({ hasText: 'Dividendenrendite' });
  await expect(control).toContainText('keine Ausschüttungen bekannt');
  await expect(control.locator('input[data-number]')).toHaveValue('0');
});

test('the total over several portfolios uses current prices for all of them', async ({ page }) => {
  const other = { port_v2: JSON.stringify([row('Allianz SE', 'DE0008404005', 10, 100)]), port_synced: '01.01.2026' };
  await start(page, '/', { store: { celex_accounts_v1: { active: 'default', accounts: [{ id: 'default', name: 'Erstes', data: {} }, { id: 'second', name: 'Zweites', data: other }] } } });
  const panel = page.locator('.accounts-panel');
  await expect(panel.locator('.cx-panel__head .num')).toContainText('7.200');   // 1000 + 1000 + 2200 + 3000
  await panel.getByText('Depots & Gesamtübersicht').click();
  await expect(panel.locator('tbody tr').filter({ hasText: 'Zweites' })).toContainText('Aktuelle Kurse');
  await panel.getByLabel('Aktives Depot').selectOption('second');
  await expect(panel.locator('.cx-panel__head .num')).toContainText('7.200');
});

test('shares have a sector, and Netflix is a share', async ({ page }) => {
  await start(page, '/allokation');
  const sectors = page.locator('.cx-panel').filter({ has: page.getByRole('heading', { name: 'Sektoren' }) });
  await expect(sectors).toContainText('Kommunikation');
  await expect(sectors).toContainText('Technologie');
  await expect(page.locator('.s-alloc__legend li, .s-alloc__legend button').filter({ hasText: 'Aktien' }).first()).toContainText('47,6');  // 2,000 of 4,200 €
});

test('news come in German by company name, in English where there are none', async ({ page }) => {
  const calls = await start(page, '/news');
  await expect(page.locator('.s-news')).toContainText('SAP auf Deutsch');
  await expect(page.locator('.s-news')).toContainText('Netflix in English');
  await expect(page.locator('.s-news')).toContainText('Börse auf Deutsch');
  const asked = calls.search.filter(c => c.lang).map(c => `${c.q} ${c.lang}`);
  expect(asked).toEqual(expect.arrayContaining(['SAP de-DE', 'Netflix de-DE', 'Netflix en-US']));
  expect(asked.some(a => a.includes('MSCI'))).toBe(false);            // no news about funds
});

test('recorded payouts name the same money as the yearly table', async ({ page }) => {
  const paid = { id: 'd1', date: iso(5), type: 'dividend', isin: 'DE0007164600', quantity: 0, amount: 200, fee: 52.75, currency: 'EUR' };
  await start(page, '/dividenden', { store: { 'celex_workspace_v1:personal:transactions': [paid] } });
  await expect(page.locator('.payout-summary')).toContainText('147,25');
  await expect(page.locator('#dividend-tax tbody')).toContainText('147,25');
});

test('without a cash account the journal does not count a purchase as profit', async ({ page }) => {
  const before = [row('SAP SE', 'DE0007164600', 5, 200)], after = [row('SAP SE', 'DE0007164600', 5, 202), row('Allianz SE', 'DE0008404005', 2, 250)];
  const journal = { snapshots: [{ id: 'a', date: iso(20), value: 1000, source: 'csv', holdings: before }, { id: 'b', date: iso(10), value: 1510, source: 'csv', holdings: after }], events: [], flowsConfirmed: true };
  await start(page, '/verlauf', { journal, holdings: null, store: { port_v2: after } });
  await expect(metric(page, 'Netto-Käufe')).toBeVisible();
  const flows = amount(await metric(page, 'Netto-Käufe').locator('.num').textContent());
  expect(flows).toBeGreaterThanOrEqual(500);                          // not a contribution of 0 €
  await expect(page.locator('#journal-panel')).toContainText('Ohne Geldkonto zählen Käufe als Einzahlung');
});

for (const width of [320, 390, 768, 1280]) {
  test(`the new notes fit at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 860 });
    await start(page, '/simulation', { store: { 'celex_workspace_v1:personal:simulation.dividendYield': 3 } });
    await expect(page.getByRole('button', { name: /Wert aus deinem Depot nehmen/ })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
