import { test, expect } from '@playwright/test';
import { fmtInput, parseInput, setNumberLocale } from '../src/lib/numfmt.js';
import { persistPortfolioImport, readSnapshot } from '../src/lib/importState.js';
import { applyLivePrices, portfolioMetrics, settleCost } from '../src/lib/portfolio.js';
import { combineHoldings } from '../src/lib/portfolioImport.js';
import { parsePortfolioCSV } from '../src/lib/csv.js';
import { extractTokensFromContent, parseWertpapierabrechnung } from '../src/lib/pdf.js';
import { TICKER_SYMBOLS } from '../src/lib/market.js';

test.afterEach(() => setNumberLocale('en'));

function memory(entries = {}) {
  const map = new Map(Object.entries(entries));
  return { map, getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)), removeItem: k => map.delete(k) };
}

test('typed numbers follow the separators of the language', () => {
  setNumberLocale('de');
  for (const [text, n] of [['1.200', 1200], ['1.200,50', 1200.5], ['20.000', 20000], ['1.234.567', 1234567], ['98,5', 98.5], ['98.5', 98.5], ['0.125', 0.125], ['1234.5', 1234.5], ['1,200.50', 1200.5], ['-5', -5], ['1 200 €', 1200], ['12,', 12]]) {
    expect(parseInput(text), text).toBe(n);
  }
  setNumberLocale('en');
  for (const [text, n] of [['1,200', 1200], ['1,200.50', 1200.5], ['1.200', 1.2], ['98.5', 98.5], ['98,5', 98.5], ['1.234.567,8', 1234567.8]]) {
    expect(parseInput(text), text).toBe(n);
  }
  for (const text of ['', 'abc', '1.2.3', '1,2,3', '12abc', '-', '1e5']) expect(parseInput(text), text).toBeNaN();
});

test('a number written into a field reads back as the same number', () => {
  for (const lang of ['de', 'en', 'zh']) {
    setNumberLocale(lang);
    for (const n of [0, 1.2, 1200, 1200.5, 0.00000001, 123456.789, 1.234, -5.5]) expect(parseInput(fmtInput(n)), `${lang} ${n}`).toBe(n);
  }
  setNumberLocale('de');
  expect(fmtInput(1200.5)).toBe('1200,5');
  expect(fmtInput('')).toBe('');
});

test('a first import leaves nothing to restore, a second one keeps the portfolio before it', () => {
  const storage = memory();
  persistPortfolioImport([{ name: 'A' }], 'first', storage);
  expect(readSnapshot(storage)).toBeNull();
  persistPortfolioImport([{ name: 'B' }, { name: 'C' }], 'second', storage);
  expect(readSnapshot(storage)).toEqual({ json: '[{"name":"A"}]', count: 1, stamp: 'first' });
  // What older versions stored after a first import.
  for (const json of ['null', '[]', 'broken']) expect(readSnapshot(memory({ port_snapshot_backup: json }))).toBeNull();
});

test('a position without a buy price has no gain and stays out of the total', () => {
  const known = { name: 'A', isin: 'A', qty: 10, price: 12, value: 120, buyPrice: 10, buyCost: 100, gainEur: 20, gainPct: 20 };
  const unknown = { name: 'B', isin: 'B', qty: 5, price: 100, value: 500, buyPrice: 0, buyCost: 0, gainEur: 500, gainPct: 0 };
  expect(settleCost(unknown)).toMatchObject({ buyCost: 0, gainEur: 0, gainPct: 0 });
  // A file that states the gain tells the cost.
  expect(settleCost({ ...unknown, gainEur: 100 })).toMatchObject({ buyCost: 400, buyPrice: 80, gainEur: 100, gainPct: 25 });
  const metrics = portfolioMetrics(applyLivePrices([known, settleCost(unknown)], {}));
  expect(metrics).toMatchObject({ totalValue: 620, totalGainEur: 20, totalGainPct: 20, missingCost: 1 });
  expect(combineHoldings([known], [{ ...unknown, isin: 'A' }], 'add')[0]).toMatchObject({ qty: 15, buyCost: 0, gainEur: 0 });
});

test('a CSV without a buy price column imports without a made-up gain', () => {
  const rows = parsePortfolioCSV('Name;ISIN;Stück;Kurs;Wert\nSAP SE;DE0007164600;10;200,00;2.000,00');
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ qty: 10, value: 2000, buyCost: 0, gainEur: 0, gainPct: 0 });
});

// Layout of the statements, with made-up data.
const german = row => `TRADE REPUBLIC BANK GMBH
WERTPAPIERABRECHNUNG
ÜBERSICHT
Market-Order Kauf am 02.02.2026, um 12:14 Uhr an der Lang & Schwarz Exchange.
POSITION ANZAHL PREIS BETRAG
${row}
Inhaber-Aktien o.N.
ISIN: DE0007164600
GESAMT 100,00 EUR
Fremdkostenzuschlag -1,00 EUR`;

for (const [title, text, expected] of [
  ['a whole number of shares', german('Muster AG 4 Stk. 121,20 EUR 484,80 EUR'), { qty: 4, buyPrice: 121.2, name: 'Muster AG' }],
  ['a fraction of a share', german('Muster AG 0,4534 Stk. 55,13 EUR 25,00 EUR'), { qty: 0.4534, buyPrice: 55.13 }],
  ['a thousand shares', german('Muster AG 1.000 Stk. 0,94 EUR 940,00 EUR'), { qty: 1000, buyPrice: 0.94 }],
  ['an amount grouped with a space', german('Muster AG 336,134453 Stk. 5,95 EUR 2 000,00 EUR'), { qty: 336.134453, buyPrice: 5.95 }],
  ['English figures on a German statement', german('Muster AG 3.226355 Stk. 123.9789 EUR 400.00 EUR'), { qty: 3.226355, buyPrice: 123.9789 }],
  ['a name that ends in a number', german('Muster S&P 500 100 Stk. 10,00 EUR 1.000,00 EUR'), { qty: 100, buyPrice: 10, name: 'Muster S&P 500' }],
  ['cells on their own lines', german('Muster AG\n4\nStk.\n121,20 EUR\n484,80 EUR'), { qty: 4, buyPrice: 121.2, name: 'Muster AG' }],
  ['an order filled in two parts', german('Muster AG 4 Stk. 10,00 EUR 40,00 EUR\nMuster AG 6 Stk. 20,00 EUR 120,00 EUR').replace('GESAMT 100,00', 'GESAMT 160,00'), { qty: 10, buyPrice: 16 }],
  ['a round-up', german('Muster AG 0,1 Stk. 25,00 EUR 2,50 EUR').replace('Market-Order Kauf', 'Ausführung von Round up'), { qty: 0.1, buyPrice: 25 }],
  ['an English savings plan', `SECURITIES SETTLEMENT SAVINGS PLAN
Savings plan execution on 02.02.2026 on the Lang & Schwarz Exchange.
POSITION QUANTITY AVERAGE RATE AMOUNT
Sample Corp. 0.081967 Pcs. 305.00 EUR 25.00 EUR
ISIN: US0378331005`, { qty: 0.081967, buyPrice: 305, name: 'Sample Corp.' }],
  ['a Scalable Capital statement', `Scalable Capital Bank GmbH
Wertpapierabrechnung
Typ Wertpapier Anzahl Kurs Betrag
Kauf Muster World ETF 163,00 Stk. 47,895 EUR 7.806,89 EUR
IE00B4L5Y983`, { qty: 163, buyPrice: 47.895, name: 'Muster World ETF', type: 'ETF' }],
  ['an English Scalable Capital statement', `Scalable Capital GmbH
Contract note
Type Security Quantity Price Amount
Buy Sample World 21.00 pc. 230.75 EUR 4,845.75 EUR
IE00B4L5Y983`, { qty: 21, buyPrice: 230.75, name: 'Sample World' }],
]) {
  test(`PDF statement: ${title}`, () => {
    expect(parseWertpapierabrechnung(text)).toMatchObject(expected);
  });
}

test('PDF statement: a sale in either language is not imported', () => {
  expect(parseWertpapierabrechnung(german('Muster AG 4 Stk. 10,00 EUR 40,00 EUR').replace('Order Kauf', 'Order Verkauf'))).toBeNull();
  expect(parseWertpapierabrechnung('Contract note\nSell Sample World 21.00 pc. 230.75 EUR 4,845.75 EUR\nIE00B4L5Y983')).toBeNull();
});

test('PDF text keeps the order of the page when both text operators are mixed', () => {
  expect(extractTokensFromContent('BT [(Muster ) -20 (AG)] TJ (4 Stk.) Tj [(121,20 EUR)] TJ (484,80 EUR) Tj ET')).toEqual(['Muster AG', '4 Stk.', '121,20 EUR', '484,80 EUR']);
});

test('the ticker carries no prices of its own', () => {
  for (const entry of TICKER_SYMBOLS) expect(Object.values(entry).filter(v => typeof v === 'number'), JSON.stringify(entry)).toEqual([]);
});
