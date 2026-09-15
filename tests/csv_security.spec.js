import { test, expect } from '@playwright/test';
import { parsePortfolioCSV, validateImportFile, MAX_ROWS, MAX_FILE_BYTES } from '../src/lib/csv.js';

const HEADER = 'Bezeichnung;ISIN;WKN;Bestand;Kurs;Wert;Einstandskurs;Einstandswert';

test.describe('CSV import hardening', () => {
  test('caps the number of imported rows', () => {
    const rows = Array.from({ length: MAX_ROWS + 500 }, (_, i) =>
      `Position ${i};US0378331005;865985;1;10,00;10,00;9,00;9,00`);
    const result = parsePortfolioCSV([HEADER, ...rows].join('\n'));
    expect(result).toHaveLength(MAX_ROWS);
  });

  test('strips control characters and truncates long fields', () => {
    const longName = 'A'.repeat(500);
    const csv = `${HEADER}\n${longName}\u0007\u0000evil;us03\u001f78331005;8659\t85;1;10,00;10,00;9,00;9,00`;
    const [h] = parsePortfolioCSV(csv);
    expect(h.name.length).toBeLessThanOrEqual(200);
    expect(h.name).not.toMatch(/[\u0000-\u001f]/);
    expect(h.isin).toBe('US0378331005');
    expect(h.wkn).not.toMatch(/\t/);
  });

  test('never stores NaN or Infinity', () => {
    const csv = `${HEADER}\nApple;US0378331005;865985;abc;1e999;--;;`;
    const [h] = parsePortfolioCSV(csv);
    for (const k of ['qty', 'price', 'value', 'buyPrice', 'buyCost', 'gainEur', 'gainPct']) {
      expect(Number.isFinite(h[k])).toBe(true);
    }
  });

  test('rejects oversized and non-text files before reading', () => {
    expect(validateImportFile(null)).toBe('import_err_file');
    expect(validateImportFile({ name: 'p.csv', size: MAX_FILE_BYTES + 1, type: 'text/csv' })).toBe('import_err_size');
    expect(validateImportFile({ name: 'p.exe', size: 10, type: 'application/x-msdownload' })).toBe('import_err_type');
    expect(validateImportFile({ name: 'p.csv', size: 10, type: '' })).toBeNull();
    expect(validateImportFile({ name: 'export', size: 10, type: 'text/plain' })).toBeNull();
  });

  test('ignores non-string input', () => {
    expect(parsePortfolioCSV(null)).toEqual([]);
    expect(parsePortfolioCSV(undefined)).toEqual([]);
    expect(parsePortfolioCSV(42)).toEqual([]);
  });
});
