import { test, expect } from '@playwright/test';
import { parsePortfolioCSV, classifyNumber } from '../src/lib/csv.js';

test.describe('CSV Parser - Smartbroker+', () => {
  test('parses user-friendly Smartbroker+ format', () => {
    const csvText = `Bezeichnung;ISIN;WKN;Bestand;Kurs;Wert;Einstandskurs;Einstandswert
Apple Inc.;US0378331005;865985;10;175,50;1755,00;150,00;1500,00`;
    const result = parsePortfolioCSV(csvText);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      name: 'Apple Inc.',
      isin: 'US0378331005',
      wkn: '865985',
      type: 'Asset',
      qty: 10,
      buyPrice: 150.00,
      buyCost: 1500.00,
      price: 175.50,
      priceDate: '',
      value: 1755.00,
      gainEur: 255.00,
      gainPct: 17
    });
  });

  test('parses technical Baader Bank format', () => {
    const csvText = `XXX-BEZ1;XXX-WPNR;XXX-WPNRID-D;XXX-NW;XXX-WPKURS;XXX-KWWW;XXX-BUDAT;XXX-WPGART
Microsoft Corp.;US5949181045;870747;5;420,00;2100,00;2026-06-18;Kauf`;
    const result = parsePortfolioCSV(csvText);
    expect(result).toHaveLength(1);
    // The format names no buy price, so none is made up.
    expect(result[0]).toEqual({
      name: 'Microsoft Corp.',
      isin: 'US5949181045',
      wkn: '870747',
      type: 'Asset',
      qty: 5,
      buyPrice: 0.00,
      buyCost: 0.00,
      price: 420.00,
      priceDate: '',
      value: 2100.00,
      gainEur: 0,
      gainPct: 0
    });
  });
  test('parses Smartbroker+ CSV with prepended metadata lines', () => {
    const csvText = `"Depotaufstellung";"Depot: 1234567"
"Datum: 18.06.2026"
Bezeichnung;ISIN;WKN;Bestand;Kurs;Wert;Einstandskurs;Einstandswert
Apple Inc.;US0378331005;865985;10;175,50;1755,00;150,00;1500,00`;
    const result = parsePortfolioCSV(csvText);
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Apple Inc.');
    expect(result[0].qty).toBe(10);
    expect(result[0].price).toBe(175.50);
  });

  test('Einstandskurs before Kurs does not corrupt current price', () => {
    const csvText = `Bezeichnung;ISIN;WKN;Bestand;Einstandskurs;Einstandswert;Kurs;Wert
Apple Inc.;US0378331005;865985;10;150,00;1500,00;175,50;1755,00`;
    const result = parsePortfolioCSV(csvText);
    expect(result).toHaveLength(1);
    expect(result[0].price).toBe(175.50);
    expect(result[0].buyPrice).toBe(150.00);
    expect(result[0].value).toBe(1755.00);
    expect(result[0].buyCost).toBe(1500.00);
  });
});

test.describe('CSV Parser - IBKR Flex Query', () => {
  for (const [label, header] of [
    ['display names', '"Symbol","Description","Quantity","Mark Price","Mark Value","Cost Price","Cost Basis"'],
    ['field names', '"Symbol","Description","Quantity","MarkPrice","PositionValue","CostBasisPrice","CostBasisMoney"'],
  ]) {
    test(`reads open positions with ${label}`, () => {
      const result = parsePortfolioCSV(`${header}\n"AAPL","APPLE INC","3","230.1","690.3","150","450"\n${header}\n"MSFT","MICROSOFT CORP","2","420","840","300","600"`);
      expect(result).toHaveLength(2);
      expect(result[0]).toMatchObject({ name: 'APPLE INC', wkn: 'AAPL', qty: 3, price: 230.1, value: 690.3, buyPrice: 150, buyCost: 450 });
      expect(result[0].gainEur).toBeCloseTo(240.3);
      expect(result[1]).toMatchObject({ wkn: 'MSFT', qty: 2, price: 420 });
    });
  }
});

test.describe('CSV Parser - number format detection', () => {
  const head = 'Name;ISIN;Anzahl;Kurs;Wert;Kaufkurs;Kaufwert;Erfolg [%];Erfolg [EUR];WKN;Art;Kursdatum';
  test('a German file reads "1.234" as one thousand two hundred thirty-four', () => {
    const info = {};
    const rows = parsePortfolioCSV(`${head}\nETF;IE00B4L5Y983;1.234;80,50;99.337,00;70,00;86.380,00;15;12.957,00;A0RPWH;ETF;`, info);
    expect(rows[0].qty).toBe(1234);
    expect(rows[0].value).toBe(99337);
    expect(info.numberFormat).toEqual({ format: 'de', ambiguous: false });
  });
  test('an English file reads "1,234" as one thousand two hundred thirty-four', () => {
    const csv = 'Symbol,Name,Quantity,Average Buy Price,Equity,Type\nAAPL,Apple,"1,234",150.25,"185,000.00",Stock';
    const rows = parsePortfolioCSV(csv);
    expect(rows[0].qty).toBe(1234);
    expect(rows[0].buyPrice).toBe(150.25);
    expect(rows[0].value).toBe(185000);
  });
  test('without any unambiguous cell the delimiter decides and the guess is reported', () => {
    const info = {};
    const rows = parsePortfolioCSV(`${head}\nETF;IE00B4L5Y983;1.234;80;1;70;2;0;3;A0RPWH;ETF;`, info);
    expect(rows[0].qty).toBe(1234);
    expect(info.numberFormat).toEqual({ format: 'de', ambiguous: true, example: '1.234', reading: 1234 });
  });
  test('true minus, grouping spaces and Swiss apostrophes', async () => {
    expect(classifyNumber('0,125')).toBe('de');
    expect(classifyNumber('1.234.567')).toBe('de');
    expect(classifyNumber('1,234,567')).toBe('en');
    expect(classifyNumber('1234,567')).toBe('de');
    expect(classifyNumber('06.12.2026')).toBe(null);
    expect(classifyNumber('1.234')).toBe('ambiguous');
    const rows = parsePortfolioCSV(`${head}\nETF;IE00B4L5Y983;10;−1 234,50;1'000,00;70,00;700,00;0;0;A0RPWH;ETF;`);
    expect(rows[0].price).toBe(-1234.5);
    expect(rows[0].value).toBe(1000);
  });
});

test('IBKR activity statement: a quoted name with a comma keeps the columns in place', () => {
  const csv = [
    'Statement,Header,Field Name,Field Value',
    'Open Positions,Header,DataDiscriminator,Asset Category,Currency,Symbol,Description,Quantity,Mark Price,Mark Value,Cost Price,Cost Basis',
    'Open Positions,Data,Summary,Stocks,USD,BRK B,"BERKSHIRE HATHAWAY INC, CL B","1,000",480.5,"480,500",400,"400,000"',
  ].join('\n');
  const [h] = parsePortfolioCSV(csv);
  expect(h).toMatchObject({ name: 'BERKSHIRE HATHAWAY INC, CL B', wkn: 'BRK B', qty: 1000, price: 480.5, value: 480500, buyCost: 400000 });
});
