import { test, expect } from '@playwright/test';
import { convertToEur, setEurRate, setLatestEurUsd, setLatestGbpUsd, fetchBulkQuotes, isinToSymbol, symbolOf, knownSymbol, sectorFromName, getRegionalBreakdown } from '../src/lib/market.js';
import { decodeText } from '../src/lib/fileText.js';
import { marketHours } from '../src/lib/marketHours.js';
import { parsePortfolioCSV, portfolioCSVLines, manualHoldings } from '../src/lib/csv.js';
import { parseGermanNumber, parseWertpapierabrechnung, extractPdfText } from '../src/lib/pdf.js';
import { fmtQty, setNumberLocale } from '../src/lib/numfmt.js';
import { formatQuote, fmtPct } from '../src/lib/utils.js';
import { screenFromPath, legalFromPath } from '../src/hooks/useRoute.js';
import { deflateSync } from 'node:zlib';

const chart = (symbol, price, currency) => ({ chart: { result: [{ meta: { symbol, regularMarketPrice: price, chartPreviousClose: price, currency } }] } });

/** Replaces the network and localStorage for one test. */
function mock({ quotes = {}, search = {} } = {}) {
  const store = new Map();
  globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
  const before = globalThis.fetch;
  globalThis.fetch = async url => {
    const u = new URL(url, 'http://x');
    if (u.pathname.includes('/chart/')) {
      const s = decodeURIComponent(u.pathname.split('/chart/')[1]);
      return quotes[s] ? Response.json(chart(s, ...quotes[s])) : new Response('{}', { status: 404 });
    }
    return Response.json({ quotes: (search[u.searchParams.get('q')] || []).map(symbol => ({ symbol })) });
  };
  return { store, restore: () => { globalThis.fetch = before; delete globalThis.localStorage; setLatestEurUsd(1.08); setLatestGbpUsd(1.26); } };   // other files share this module
}

test.describe.configure({ mode: 'serial' });

test('quotes in CHF or DKK are converted with their own rate, and only with a current one', async () => {
  const quotes = { 'NESN.SW': [92.65, 'CHF'], 'EURCHF=X': [0.9265, 'CHF'], 'EURUSD=X': [1.1, 'USD'], 'GBPUSD=X': [1.3, 'USD'] };
  const m = mock({ quotes });
  try {
    expect(convertToEur(92.65, 'CHF')).toBeNull();
    await fetchBulkQuotes(['NESN.SW']);
    expect(convertToEur(92.65, 'CHF')).toBeCloseTo(100, 6);
    delete quotes['EURCHF=X'];
    await fetchBulkQuotes(['NESN.SW']);
    expect(convertToEur(92.65, 'CHF')).toBeNull();
  } finally { m.restore(); }
  setEurRate('ZAR', 20);
  expect(convertToEur(2000, 'ZAc')).toBeCloseTo(1, 6);
  setEurRate('ZAR', null);
});

test('the built-in ISIN table names existing listings of the right fund, and old wrong entries are replaced', async () => {
  const m = mock();
  try {
    m.store.set('isin_DE0002635307', 'EXS1.DE');
    expect(knownSymbol({ isin: 'DE0002635307' })).toBe('');
    expect(await isinToSymbol('DE0002635307')).toBe('EXSA.DE');
    expect(await isinToSymbol('DE0005933931')).toBe('EXS1.DE');
    expect(await isinToSymbol('LU1681045370')).toBe('AEEM.PA');
  } finally { m.restore(); }
});

test('symbol lookup prefers a correction, an exact ticker, then a listing in euros', async () => {
  const m = mock({ search: { T: ['DTE.DE', 'T'], US0378331005: ['AAPL', 'APC.DE'], DK0062498333: ['NVO', 'NOVO-B.CO'] } });
  try {
    expect(await symbolOf({ quoteSymbol: 'EUNL.DE', isin: 'US0378331005' })).toBe('EUNL.DE');
    expect(await symbolOf({ isin: '', wkn: 'T', name: 'AT&T' })).toBe('T');
    expect(await symbolOf({ isin: 'US0378331005' })).toBe('APC.DE');
    expect(await symbolOf({ isin: 'DK0062498333' })).toBe('NOVO-B.CO');
    expect(knownSymbol({ isin: '', wkn: 't' })).toBe('T');
  } finally { m.restore(); }
});

test('sectors match whole words', () => {
  expect(sectorFromName('Bayerische Motoren Werke AG')).toBe('Consumer Cyclical');
  expect(sectorFromName('BioNTech SE')).toBe('Healthcare');
  expect(sectorFromName('Nestlé S.A.')).toBe('Consumer Defensive');
  expect(sectorFromName('General Electric (GE)')).toBe('Industrials');
  expect(sectorFromName('Datadog Inc.')).toBe('Technology');
  expect(sectorFromName('Vanguard Total World Stock')).toBe('');
  expect(sectorFromName('Hannover Rueck Gesellschaft')).toBe('');
  expect(sectorFromName('AT&T Inc.')).toBe('Communication');
});

test('regions: "World ex USA" is not mostly North America, spelling variants are found', () => {
  expect(getRegionalBreakdown('Xtrackers MSCI World ex USA', 'x').r_north_america).toBeLessThan(0.2);
  expect(getRegionalBreakdown('Vanguard FTSE All World', 'x').r_north_america).toBe(0.62);
  expect(getRegionalBreakdown('Vanguard FTSE All-World', 'x').r_north_america).toBe(0.62);
  expect(getRegionalBreakdown('iShares STOXX Europe 600', 'Germany').r_uk).toBe(0.25);
  for (const name of ['MSCI World ex USA', 'MSCI World', 'FTSE All-World']) {
    expect(Object.values(getRegionalBreakdown(name, 'x')).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6);
  }
});

test('market hours follow local time in winter, in summer and in the weeks between', () => {
  const at = iso => marketHours(new Date(iso));
  expect(at('2026-12-22T07:30:00Z').xetra).toBe(false);   // 08:30 in Frankfurt
  expect(at('2026-12-22T16:00:00Z').xetra).toBe(true);    // 17:00
  expect(at('2026-12-22T14:00:00Z')).toMatchObject({ nyse: false, usPre: true });   // 09:00 in New York
  expect(at('2026-12-22T20:30:00Z').nyse).toBe(true);     // 15:30
  expect(at('2026-07-01T07:30:00Z').xetra).toBe(true);    // 09:30
  expect(at('2026-07-01T20:30:00Z').nyse).toBe(false);    // 16:30
  expect(at('2026-03-16T13:45:00Z').nyse).toBe(true);     // US already on summer time
  expect(at('2026-12-19T12:00:00Z')).toMatchObject({ weekend: true, xetra: false });
});

test('exchanges are closed on their holidays and NYSE closes early before some', () => {
  const noon = iso => marketHours(new Date(iso + 'T15:00:00Z'));   // 16:00 or 17:00 in Frankfurt, 10:00 or 11:00 in New York
  const closed = (key, days) => days.forEach(d => expect([d, noon(d)[key]]).toEqual([d, false]));
  const open = (key, days) => days.forEach(d => expect([d, noon(d)[key]]).toEqual([d, true]));
  // Published calendars of Deutsche Börse (2026, 2027) and NYSE (2026 to 2028).
  closed('xetra', ['2026-01-01', '2026-04-03', '2026-04-06', '2026-05-01', '2026-12-24', '2026-12-25', '2026-12-31', '2027-01-01', '2027-03-26', '2027-03-29', '2027-12-24']);
  open('xetra', ['2026-04-02', '2026-04-07', '2026-05-25', '2026-10-05', '2026-12-23', '2026-12-28', '2026-12-30']);
  closed('nyse', [
    '2026-01-01', '2026-01-19', '2026-02-16', '2026-04-03', '2026-05-25', '2026-06-19', '2026-07-03', '2026-09-07', '2026-11-26', '2026-12-25',
    '2027-01-01', '2027-01-18', '2027-02-15', '2027-03-26', '2027-05-31', '2027-06-18', '2027-07-05', '2027-09-06', '2027-11-25', '2027-12-24',
    '2028-01-17', '2028-02-21', '2028-04-14', '2028-05-29', '2028-06-19', '2028-07-04', '2028-09-04', '2028-11-23', '2028-12-25',
  ]);
  open('nyse', ['2026-04-06', '2026-12-24', '2026-12-31', '2027-07-02', '2027-12-31', '2028-07-03']);
  expect(noon('2026-12-25').holiday).toBe(true);
  expect(noon('2026-12-24').holiday).toBe(false);

  const nyse = iso => marketHours(new Date(iso)).nyse;
  for (const d of ['2026-11-27', '2026-12-24', '2027-11-26', '2028-11-24']) {
    expect(nyse(d + 'T17:59:00Z')).toBe(true);    // 12:59
    expect(nyse(d + 'T18:00:00Z')).toBe(false);   // 13:00
  }
  expect(nyse('2028-07-03T17:00:00Z')).toBe(false);
  expect(nyse('2027-07-02T19:00:00Z')).toBe(true);
});

test('Windows-1252 and UTF-16 files are read with their umlauts', () => {
  const text = 'Name;ISIN;Stück;Kurs\nMünchener Rück;DE0008430026;5;500,00';
  const latin = Uint8Array.from([...text].map(c => c.charCodeAt(0)));
  const utf16 = Buffer.concat([Buffer.from([0xFF, 0xFE]), Buffer.from(text, 'utf16le')]);
  for (const bytes of [latin, utf16, Buffer.from(text), Buffer.from('\uFEFF' + text)]) {
    const decoded = decodeText(new Uint8Array(bytes).buffer);
    expect(decoded).toBe(text);
    expect(parsePortfolioCSV(decoded)[0]).toMatchObject({ name: 'Münchener Rück', qty: 5, price: 500 });
  }
});

test('missing price columns are worked out from value, cost and quantity', () => {
  const [h] = parsePortfolioCSV('Name;ISIN;Anzahl;Einstandswert;Kurswert\nTest AG;DE0008430026;4;800,00;1000,00');
  expect(h).toMatchObject({ qty: 4, price: 250, value: 1000, buyPrice: 200, buyCost: 800, gainEur: 200 });
});

test('the CSV export keeps small quantities and prices and reads back the same', () => {
  const lines = portfolioCSVLines([
    { name: 'Bitcoin', isin: '', wkn: 'BTC-EUR', qty: 0.00004212, buyPrice: 50000, buyCost: 2.11, price: 61000.5, value: 2.57, gainEur: 0.46, gainPct: 21.8 },
    { name: 'Penny', isin: '', wkn: '', qty: 1000, buyPrice: 0.0012, buyCost: 1.2, price: 0.0034, value: 3.4, gainEur: 2.2, gainPct: 183.33 },
  ]);
  expect(lines[1]).toContain(',0.00004212,50000.00,');
  expect(lines[2]).toContain(',1000.0000,0.0012,1.20,0.0034,3.40,');
  const back = parsePortfolioCSV('\uFEFF' + lines.join('\n'));
  expect(back[0]).toMatchObject({ name: 'Bitcoin', qty: 0.00004212, price: 61000.5 });
  expect(back[1]).toMatchObject({ qty: 1000, price: 0.0034 });
});

test('a position entered by hand keeps the listing that was picked', () => {
  expect(manualHoldings([{ name: 'Nestlé', symbol: 'NESN.SW', isin: '', qty: 1, price: 90 }])[0]).toMatchObject({ wkn: 'NESN.SW', quoteSymbol: 'NESN.SW' });
  expect(manualHoldings([{ name: 'X', symbol: '<b>', isin: '', qty: 1, price: 90 }])[0].quoteSymbol).toBeUndefined();
});

test('PDF amounts with thousands keep their cents, a lone decimal point stays one', () => {
  expect(parseGermanNumber('185.50')).toBe(185.5);
  expect(parseGermanNumber('0.125')).toBe(0.125);
  expect(parseGermanNumber('1.234')).toBe(1234);
  const h = parseWertpapierabrechnung('Kauf am 12.03.2026\nBezeichnung: Rheinmetall AG\nISIN: DE0007030009\nAusgeführt: 1.200,5 Stk.\nAusführungskurs: 1.234,56 EUR');
  expect(h).toMatchObject({ qty: 1200.5, buyPrice: 1234.56 });
});

test('compressed PDF data that ends in a line-break or space byte is unpacked', async () => {
  // Look for content whose compressed form ends in such a byte.
  let data;
  for (let i = 0; i < 20000 && !data; i++) {
    const z = deflateSync(Buffer.from(`BT (Text ${i}) Tj ET`));
    if (z.at(-1) === 0x20 || z.at(-1) === 0x0A) data = { i, z };
  }
  for (const eol of ['\n', '\r\n']) {
    const pdf = Buffer.concat([Buffer.from('<< /Filter /FlateDecode >>\nstream\n'), data.z, Buffer.from(eol + 'endstream')]);
    expect(await extractPdfText(new Uint8Array(pdf).buffer)).toContain(`Text ${data.i}`);
  }
});

test('quantities, foreign quotes and a zero change are written right', () => {
  setNumberLocale('de');
  expect(fmtQty(0.0042)).toBe('0,0042');
  expect(fmtQty(42)).toBe('42,00');
  expect(formatQuote(450, 'GBp')).toBe('450,00 GBp');
  expect(formatQuote(1234.5, 'CHF')).toBe('1.234,50 CHF');
  expect(fmtPct(0)).not.toContain('+');
  setNumberLocale('en');
});

test('addresses with a trailing slash open the same screen', () => {
  expect(screenFromPath('/positionen/')).toBe('positions');
  expect(screenFromPath('/demo/positionen/')).toBe('positions');
  expect(screenFromPath('/demo/')).toBe('overview');
  expect(legalFromPath('/impressum/')).toBe('imprint');
});
