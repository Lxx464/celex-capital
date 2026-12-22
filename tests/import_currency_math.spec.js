import { test, expect } from '@playwright/test';
import { parsePortfolioCSV, templateCSVLines, TEMPLATE_EXAMPLE_NAME } from '../src/lib/csv.js';
import { convertHolding } from '../src/lib/importCurrency.js';
import { loadRateToEur } from '../src/lib/market.js';
import { BROKER_GUIDES } from '../src/data/brokerGuides.js';

const currency = text => { const info = {}; const rows = parsePortfolioCSV(text, info); return { ...info.currency, count: rows.length, holding: rows[0] }; };
const FLEX = 'Symbol,Description,CurrencyPrimary,Quantity,MarkPrice,PositionValue,CostBasisPrice,CostBasisMoney\n';

test('US broker files are in dollars, with or without a dollar sign', () => {
  const plain = currency('Symbol,Description,Quantity,Last Price,Current Value,Average Cost Basis\nAAPL,APPLE INC,10,340,3400,150');
  expect(plain).toMatchObject({ suggestion: 'USD', codes: ['USD'], rows: ['USD'] });
  expect(plain.holding).toMatchObject({ buyPrice: 150, buyCost: 1500, price: 340 }); // as in the file, converted in the preview
  expect(plain.holding).not.toHaveProperty('currency');
  expect(currency('Symbol,Description,Quantity,Last Price,Current Value,Average Cost Basis\nAAPL,APPLE INC,10,$340.00,"$3,400.00",$150.00').suggestion).toBe('USD');
  expect(currency('Symbol,Name,Quantity,Price,Buy Price\nAAPL,Apple,10,$340.00,$150.00').suggestion).toBe('USD');
});

test('euro files stay in euros', () => {
  expect(currency('Name;ISIN;Anzahl;Kurs;Kaufkurs\nSAP;DE0007164600;5;175,50;120,00').suggestion).toBe('EUR');
  expect(currency('Name;ISIN;Anzahl;Kurs;Kaufkurs\nSAP;DE0007164600;5;175,50 €;120,00 €').suggestion).toBe('EUR');
  // The headers say euros; the currency column only names the listing.
  expect(currency('Produkt;ISIN;Anzahl;Kurs;Wert in EUR;Währung\nApple;US0378331005;10;340;3172;USD').suggestion).toBe('EUR');
});

test('a currency column counts per row', () => {
  expect(currency(FLEX + 'AAPL,APPLE INC,USD,10,340,3400,150,1500\nSAP,SAP SE,EUR,5,175,875,120,600')).toMatchObject({ suggestion: 'file', codes: ['USD', 'EUR'], rows: ['USD', 'EUR'] });
  expect(currency(FLEX + 'AAPL,APPLE INC,USD,10,340,3400,150,1500').suggestion).toBe('USD');
  expect(currency('Open Positions,Header,DataDiscriminator,Asset Category,Currency,Symbol,Description,Quantity,Mark Price,Mark Value,Cost Price,Cost Basis\nOpen Positions,Data,Summary,Stocks,USD,AAPL,APPLE INC,10,340,3400,150,1500').suggestion).toBe('USD');
  // Rows that were not read as a holding must not shift the currencies.
  expect(currency(FLEX + ',,USD,,,,,\nTotal,,USD,,,,,\nSAP,SAP SE,EUR,5,175,875,120,600')).toMatchObject({ count: 1, rows: ['EUR'], suggestion: 'EUR' });
});

test('an unclear currency is asked for instead of guessed', () => {
  expect(currency('Symbol,Description,Quantity,Mark Price,Position Value,Cost Basis Price,Cost Basis Money\nAAPL,APPLE INC,10,340,3400,150,1500').suggestion).toBe('');
  expect(currency('Symbol,Name,Holding Shares,Cost Price,Current Price,Market Value\n00700,Tencent,100,300,400,40000').suggestion).toBe('');
  // Price in dollars, value in euros: the column cannot mean both.
  expect(currency('Bezeichnung;ISIN;Bestand;Kurs;Währung;Kurswert\nApple;US0378331005;10;340,00;USD;3172,00').suggestion).toBe('');
});

test('every broker template that names euros is read as euros', () => {
  const ask = ['futu'], usd = ['fidelity', 'schwab', 'merrill'];
  for (const b of BROKER_GUIDES.filter(g => g.csvTemplate)) {
    const text = templateCSVLines(b.csvTemplate).join('\n').replaceAll(TEMPLATE_EXAMPLE_NAME, 'Test ETF');
    expect(currency(text).suggestion, b.id).toBe(ask.includes(b.id) ? '' : usd.includes(b.id) ? 'USD' : 'EUR');
  }
});

test('conversion changes every amount and no percentage or quantity', () => {
  expect(convertHolding({ name: 'A', qty: 10, price: 340, buyPrice: 150, buyCost: 1500, value: 3400, gainEur: 1900, gainPct: 126.67 }, 0.5))
    .toEqual({ name: 'A', qty: 10, price: 170, buyPrice: 75, buyCost: 750, value: 1700, gainEur: 950, gainPct: 126.67 });
});

test('the rate for a stored amount is a loaded one, never a fallback', async () => {
  const before = globalThis.fetch, rates = { 'EURUSD=X': 1.25, 'EURGBP=X': 0.8 };
  globalThis.fetch = async url => {
    const s = decodeURIComponent(String(url).split('/chart/')[1].split('?')[0]);
    return rates[s] ? Response.json({ chart: { result: [{ meta: { symbol: s, regularMarketPrice: rates[s], currency: 'USD' } }] } }) : new Response('{}', { status: 404 });
  };
  try {
    expect(await loadRateToEur('EUR')).toBe(1);
    expect(await loadRateToEur('USD')).toBeCloseTo(0.8, 10);
    expect(await loadRateToEur('GBp')).toBeCloseTo(0.0125, 10);
    expect(await loadRateToEur('CHF')).toBeNull();
  } finally { globalThis.fetch = before; }
});
