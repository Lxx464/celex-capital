import { test, expect } from '@playwright/test';
import { fetchBulkQuotes, fetchCloses, isinToSymbol, dayChangeInEur, convertToEur, infoOf, clearHistoryCache, forgetSymbols } from '../src/lib/market.js';
import { classifyAsset } from '../src/lib/assetClass.js';
import { companyName, aboutCompany, companyNews } from '../src/lib/news.js';
import { portfolioSeries, tradesInTodaysShares } from '../src/lib/historyValue.js';
import { payoutCalendar } from '../src/lib/dividends.js';
import { reconcileJournal } from '../src/lib/journal.js';
import { applyLivePrices } from '../src/lib/portfolio.js';
import { accountHoldings } from '../src/lib/accounts.js';

const D = 86400;
const NOON = Date.UTC(2026, 11, 22, 12) / 1000;
const meta = (price, previous, currency = 'EUR', at = NOON, instrumentType = 'EQUITY') => ({ regularMarketPrice: price, chartPreviousClose: previous, currency, regularMarketTime: at, instrumentType });
const RATES = { 'EURUSD=X': meta(1.25, 1.25, 'USD'), 'GBPUSD=X': meta(1.5, 1.5, 'USD'), 'EURCHF=X': meta(0.95, 0.95, 'CHF') };

/** Answers like Yahoo: up to 20 symbols per call, unknown ones left out. */
async function withYahoo(quotes, run, { bulk = true, search = () => ({ quotes: [], news: [] }) } = {}) {
  const calls = { spark: [], chart: [], search: [] }, original = globalThis.fetch, known = { ...RATES, ...quotes };
  const ok = body => ({ ok: true, json: async () => body });
  globalThis.fetch = async url => {
    const { pathname, searchParams } = new URL(url, 'http://localhost');
    if (pathname.endsWith('/v7/finance/spark')) {
      const symbols = searchParams.get('symbols').split(',');
      calls.spark.push(symbols);
      if (!bulk || symbols.length > 20) return { ok: false };
      return ok({ spark: { result: symbols.filter(s => known[s]).map(symbol => ({ symbol, response: [{ meta: known[symbol], timestamp: [NOON - D, NOON], indicators: { quote: [{ close: [known[symbol].chartPreviousClose, known[symbol].regularMarketPrice] }] } }] })) } });
    }
    if (pathname.includes('/v8/finance/chart/')) {
      const symbol = decodeURIComponent(pathname.split('/').at(-1));
      calls.chart.push(symbol);
      return known[symbol] ? ok({ chart: { result: [{ meta: known[symbol], timestamp: [NOON - D, NOON], indicators: { quote: [{ close: [known[symbol].chartPreviousClose, known[symbol].regularMarketPrice] }] } }] } }) : { ok: false };
    }
    calls.search.push(searchParams);
    return ok(search(searchParams));
  };
  try { return await run(calls); } finally { globalThis.fetch = original; clearHistoryCache(); forgetSymbols(); }
}

test('quotes are asked for twenty at a time and come back in the order of the question', async () => {
  const symbols = Array.from({ length: 45 }, (_, i) => `S${i}.DE`);
  await withYahoo(Object.fromEntries(symbols.map((s, i) => [s, meta(10 + i, 10)])), async calls => {
    const quotes = await fetchBulkQuotes([...symbols, 'UNKNOWN.DE']);
    expect(quotes.map(q => q.symbol)).toEqual(symbols);            // no rate, no gap for the unknown one
    expect(quotes[3]).toMatchObject({ price: 13, currency: 'EUR', kind: 'EQUITY', marketAt: NOON * 1000 });
    expect(calls.spark).toHaveLength(3);
    expect(Math.max(...calls.spark.map(s => s.length))).toBeLessThanOrEqual(20);
    expect(calls.chart).toEqual([]);
  });
});

test('where the collected request fails, every symbol is asked for on its own', async () => {
  await withYahoo({ 'SAP.DE': meta(200, 198), 'ROP.SW': meta(95, 95, 'CHF') }, async calls => {
    const quotes = await fetchBulkQuotes(['SAP.DE', 'ROP.SW', 'NONE.DE']);
    expect(quotes.map(q => [q.symbol, q.price])).toEqual([['SAP.DE', 200], ['ROP.SW', 95]]);
    expect(calls.chart).toEqual(expect.arrayContaining(['SAP.DE', 'ROP.SW', 'EURUSD=X', 'EURCHF=X']));
    expect(convertToEur(95, 'CHF')).toBeCloseTo(100, 9);
  }, { bulk: false });
});

test('a rate used before comes along with the prices', async () => {
  await withYahoo({ 'ROP.SW': meta(95, 95, 'CHF') }, async calls => {
    await fetchBulkQuotes(['ROP.SW']);
    calls.spark.length = 0;
    await fetchBulkQuotes(['ROP.SW']);
    expect(calls.spark).toEqual([['ROP.SW', 'EURUSD=X', 'GBPUSD=X', 'EURCHF=X']]);
  });
});

test('the day in euros includes what the currency did, but only on the same day', async () => {
  const quotes = { 'AAPL': meta(200, 200, 'USD'), 'EURUSD=X': meta(1.01, 1, 'USD'), 'GBPUSD=X': meta(1.02, 1, 'USD') };
  await withYahoo(quotes, async () => {
    const [apple] = await fetchBulkQuotes(['AAPL']);
    expect(dayChangeInEur(apple)).toBeCloseTo((1 / 1.01 - 1) * 100, 9);         // the dollar fell
    expect(dayChangeInEur({ ...apple, marketAt: apple.marketAt - D * 1000 })).toBeCloseTo(0, 9);   // yesterday's close
    expect(dayChangeInEur({ pct: 2, currency: 'EUR', marketAt: apple.marketAt })).toBeCloseTo(2, 9);
    expect(dayChangeInEur({ pct: 0, currency: 'GBp', marketAt: apple.marketAt })).toBeCloseTo((1.02 / 1.01 - 1) * 100, 9);
  });
});

test('price histories come together, a missing one is not made up', async () => {
  await withYahoo({ 'SAP.DE': meta(200, 198), 'AAPL': meta(210, 200, 'USD') }, async calls => {
    const closes = await fetchCloses(['SAP.DE', 'AAPL', 'NONE.DE'], '3mo');
    expect(closes.get('SAP.DE')).toMatchObject({ currency: 'EUR', closes: [198, 200], timestamps: [NOON - D, NOON] });
    expect(closes.get('AAPL').currency).toBe('USD');
    expect(closes.get('NONE.DE')).toBeFalsy();
    await fetchCloses(['SAP.DE', 'AAPL'], '3mo');
    expect(calls.spark).toHaveLength(1);                           // kept, not asked for twice
  });
});

test('Irish and Luxembourg companies are shares, funds stay funds', () => {
  const kind = h => classifyAsset(h);
  for (const h of [
    { name: 'Netflix Inc', isin: 'US64110L1061' }, { name: 'Linde plc', isin: 'IE000S9YS762' }, { name: 'Accenture plc', isin: 'IE00B4BNMY34' },
    { name: 'Spotify Technology S.A.', isin: 'LU1778762911' }, { name: 'Unknown plc', isin: 'IE0000000001', quoteKind: 'EQUITY' }, { name: 'SAP SE', isin: 'DE0007164600' },
    { name: 'Metcash Ltd', isin: 'AU000000MTS0' },
  ]) expect(kind(h), h.name).toBe('asset_stock');
  for (const h of [
    { name: 'iShares Core MSCI World', isin: 'IE00B4L5Y983', quoteKind: 'ETF' }, { name: 'Some Fund', isin: 'IE0000000002' }, { name: 'Core DAX', isin: 'DE0005933931', quoteKind: 'ETF' },
    { name: 'Xetra-Gold', isin: 'DE000A0S9GB0', quoteKind: 'EQUITY' }, { name: 'S&P 500 ETF', isin: 'US78462F1030' },
  ]) expect(kind(h), h.name).toBe('asset_etf');
  for (const h of [{ name: 'Bitcoin', type: 'crypto' }, { name: 'CoinShares Physical Bitcoin ETP', isin: 'GB00BLD4ZL17', quoteKind: 'EQUITY' }]) expect(kind(h), h.name).toBe('asset_crypto');
  // What the broker says wins over every guess.
  expect(kind({ name: 'ETF Holdings plc', isin: 'IE0000000003', type: 'stock' })).toBe('asset_stock');
});

test('news: German first by company name, English when there is none, nothing about others', async () => {
  expect(companyName('Siemens Aktiengesellschaft')).toBe('Siemens');
  expect(companyName('Nestlé S.A.')).toBe('Nestlé');
  expect(companyName('LVMH Moët Hennessy - Louis Vuitton, Société Européenne')).toBe('LVMH Moët Hennessy');
  expect(companyName('NVIDIA Corporation')).toBe('NVIDIA');
  const answer = { quotes: [{ symbol: 'LIN', longname: 'Linde plc' }, { symbol: 'IDS.DE', longname: 'INDUS Holding' }],
    news: [{ title: 'INDUS erhöht Prognose', relatedTickers: ['IDS.DE'] }, { title: 'Linde baut aus' }, { title: 'Industriegase gefragt', relatedTickers: ['LIN'] }] };
  expect(aboutCompany(answer, 'Linde', 'LIN.DE').map(n => n.title)).toEqual(['Linde baut aus', 'Industriegase gefragt']);
  const search = p => ({ quotes: [], news: p.get('lang') === 'de-DE' && p.get('q') !== 'SAP' ? [] : [{ title: `${p.get('q')} (${p.get('lang')})` }] });
  await withYahoo({}, async calls => {
    expect((await companyNews('SAP SE', 'SAP.DE', 'de')).map(n => n.title)).toEqual(['SAP (de-DE)']);
    expect((await companyNews('Allianz SE', 'ALV.DE', 'de')).map(n => n.title)).toEqual(['Allianz (en-US)']);
    expect((await companyNews('SAP SE', 'SAP.DE', 'en')).map(n => n.title)).toEqual(['SAP (en-US)']);
    expect(calls.search).toHaveLength(4);
  }, { search });
});

test('sectors come from the search, once per listing', async () => {
  const search = p => ({ quotes: [{ symbol: p.get('q'), longname: 'Netflix, Inc.', sector: 'Communication Services' }] });
  await withYahoo({}, async calls => {
    expect(await infoOf('NFC.DE')).toEqual({ sector: 'Communication', name: 'Netflix, Inc.' });
    await infoOf('NFC.DE');
    expect(calls.search).toHaveLength(1);
  }, { search });
});

test('an ISIN the search does not know is not searched again every minute', async () => {
  await withYahoo({}, async calls => {
    expect(await isinToSymbol('DE000A0S9GB0')).toBe('4GLD.DE');      // Xetra-Gold: known here, unknown to the search
    calls.search.length = 0;
    expect(await isinToSymbol('XX0000000001')).toBeNull();
    expect(await isinToSymbol('XX0000000001')).toBeNull();
    expect(calls.search).toHaveLength(1);
  });
});

test('a purchase raises the value, not the performance', () => {
  const day = d => Date.UTC(2026, 0, d) / 1000 + 9 * 3600, ts = [day(5), day(6), day(7)];
  const { points, traded } = portfolioSeries([{ qty: 20, ts, cl: [10, 11, 11.7], cur: 'EUR', trades: [{ day: '2026-01-06', delta: 10 }] }]);
  expect(points.map(p => p.val)).toEqual([100, 220, 234]);
  expect(points.at(-1).growth).toBeCloseTo(1.17, 9);                // +17 %, not +134 %
  expect(traded).toBe(true);
  expect(portfolioSeries([{ qty: 20, ts, cl: [10, 11, 12], cur: 'EUR' }]).traded).toBe(false);
});

test('the line starts with the first purchase', () => {
  const day = d => Date.UTC(2026, 0, d) / 1000 + 9 * 3600, ts = [day(5), day(6), day(7)];
  const { points } = portfolioSeries([{ qty: 2, ts, cl: [10, 11, 22], cur: 'EUR', trades: [{ day: '2026-01-06', delta: 2 }] }]);
  expect(points.map(p => [p.val, p.growth])).toEqual([[22, 1], [44, 2]]);
});

test('quantities traded before a split follow it', () => {
  const split = [{ ts: Date.UTC(2026, 0, 7, 9) / 1000, ratio: 10 }];
  expect(tradesInTodaysShares([{ day: '2026-01-06', delta: 1 }, { day: '2026-01-07', delta: 1 }], split)).toEqual([{ day: '2026-01-06', delta: 10 }, { day: '2026-01-07', delta: 1 }]);
  expect(tradesInTodaysShares(null, split)).toBeNull();
});

test('payout months follow the real payments, today\'s month included', () => {
  const at = (y, m, d) => Math.floor(new Date(y, m, d, 9).getTime() / 1000);
  const now = new Date(2026, 11, 22, 12).getTime();
  const rows = [
    { name: 'Interim', qty: 10, yearly: [{ date: at(2026, 4, 8), amount: 5 }, { date: at(2026, 10, 9), amount: 1 }] },
    { name: 'Late', qty: 1, yearly: [{ date: at(2025, 11, 28), amount: 3 }] },
  ];
  const { monthly, details, next } = payoutCalendar(rows, now);
  expect(monthly[4]).toBe(50); expect(monthly[10]).toBe(10); expect(monthly[11]).toBe(3);
  expect(details[4]).toEqual([{ name: 'Interim', amount: 50 }]);
  expect(next).toEqual({ month: 11, amount: 3 });                    // 28 December is still to come
  expect(payoutCalendar(rows.slice(0, 1), now).next).toEqual({ month: 4, amount: 50 });
  expect(payoutCalendar([], now).next).toBeNull();
});

const state = (date, holdings, extra = {}) => ({ date, value: holdings.reduce((s, h) => s + h.value, 0), holdings, ...extra });
const journal = (snapshots, events = []) => ({ snapshots, events, flowsConfirmed: true });

test('without a cash account a purchase is not profit', () => {
  const first = state('2026-01-01', [{ isin: 'A', name: 'A', qty: 10, value: 1000 }]);
  const last = state('2026-01-11', [{ isin: 'A', name: 'A', qty: 10, value: 1010 }, { isin: 'B', name: 'B', qty: 5, value: 500 }]);
  const result = reconcileJournal(journal([first, last]));
  expect(result).toMatchObject({ byPositions: true, netFlows: 500, totalGain: 10 });
  expect(result.returnPct).toBeCloseTo(1, 9);                        // not +51 %
});

test('a booking names the amount and day of a purchase, fees cost performance', () => {
  const snapshots = [state('2026-01-01', [{ isin: 'A', name: 'A', qty: 10, value: 1000 }]), state('2026-01-11', [{ isin: 'A', name: 'A', qty: 15, value: 1650 }])];
  const buy = { type: 'buy', isin: 'A', quantity: 5, amount: 500, fee: 5, date: '2026-01-06' };
  const result = reconcileJournal(journal(snapshots), [buy]);
  expect(result.netFlows).toBe(505);
  expect(result.totalGain).toBe(145);
  expect(result.returnPct).toBeCloseTo(145 / (1000 + 505 * 0.5) * 100, 9);
  // Bookings that do not explain the change are not trusted.
  expect(reconcileJournal(journal(snapshots), [{ ...buy, quantity: 3 }]).netFlows).toBeCloseTo(550, 9);
  // A deposit entered for the same purchase is not counted again.
  expect(reconcileJournal(journal(snapshots, [{ type: 'deposit', amount: 505, date: '2026-01-06' }]), [buy]).netFlows).toBe(505);
});

test('sales, splits and dividends without a cash account', () => {
  const a = (qty, value) => [{ isin: 'A', name: 'A', qty, value }];
  const sold = reconcileJournal(journal([state('2026-01-01', a(10, 1000)), state('2026-01-11', a(5, 550))]));
  expect(sold.netFlows).toBe(-550); expect(sold.totalGain).toBe(100);
  const gone = reconcileJournal(journal([state('2026-01-01', [...a(10, 1000), { isin: 'B', name: 'B', qty: 1, value: 50 }]), state('2026-01-11', a(10, 1000))]));
  expect(gone.netFlows).toBe(-50); expect(gone.totalGain).toBe(0);
  const split = reconcileJournal(journal([state('2026-01-01', a(10, 1000)), state('2026-01-11', a(100, 1050))]));
  expect(split.netFlows).toBe(0); expect(split.totalGain).toBe(50);
  const doubled = reconcileJournal(journal([state('2026-01-01', a(10, 1000)), state('2026-01-11', a(20, 2000))]));
  expect(doubled.netFlows).toBe(1000); expect(doubled.totalGain).toBe(0);   // bought, not split
  const paid = reconcileJournal(journal([state('2026-01-01', a(10, 1000)), state('2026-01-11', a(10, 1000))], [{ type: 'dividend_retained', amount: 20, date: '2026-01-05' }]));
  expect(paid).toMatchObject({ dividends: 20, totalGain: 20, netFlows: 0 });
  const reinvested = reconcileJournal(journal([state('2026-01-01', a(10, 1000)), state('2026-01-11', a(10.2, 1020))], [{ type: 'dividend_reinvested', amount: 20, date: '2026-01-05' }]));
  expect(reinvested.totalGain).toBeCloseTo(20, 9); expect(reinvested.dividends).toBe(20); expect(reinvested.netFlows).toBeCloseTo(0, 9);
});

test('with a cash account deposits count as before', () => {
  const a = (qty, value) => [{ isin: 'A', name: 'A', qty, value }];
  const cash = { cashIncluded: true };
  const result = reconcileJournal(journal([state('2026-01-01', a(10, 1000), cash), state('2026-01-11', a(20, 2010), cash)], [{ type: 'deposit', amount: 1000, date: '2026-01-06' }]));
  expect(result).toMatchObject({ byPositions: false, netFlows: 1000, totalGain: 10 });
});

test('other portfolios are valued like the open one', () => {
  const account = { id: 'b', data: { port_v2: JSON.stringify([{ name: 'SAP', isin: 'DE0007164600', qty: 2, buyPrice: 100, price: 100, value: 200 }]) } };
  const [sap] = applyLivePrices(accountHoldings(account), { DE0007164600: { price: 150, pct: 1, currency: 'EUR', kind: 'EQUITY' } });
  expect(sap.value).toBe(300);
  expect(accountHoldings({ id: 'c', data: {} })).toEqual([]);
});
