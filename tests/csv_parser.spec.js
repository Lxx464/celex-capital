import { test, expect } from '@playwright/test';
import { parsePortfolioCSV } from '../src/lib/csv.js';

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
    expect(result[0]).toEqual({
      name: 'Microsoft Corp.',
      isin: 'US5949181045',
      wkn: '870747',
      type: 'Asset',
      qty: 5,
      buyPrice: 420.00,
      buyCost: 2100.00,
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
