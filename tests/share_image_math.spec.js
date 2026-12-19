import { test, expect } from '@playwright/test';
import { roundedPercents, buildShareData, formatPct, shareFileName } from '../src/lib/shareImage.js';

const H = (name, value, over = {}) => ({ name, isin: 'DE000' + name, value, ...over });

test.describe('share image data', () => {
  test('rounded percents always add up to 100.0', () => {
    for (const vals of [[1, 1, 1], [2, 1], [33, 33, 34], [0.1, 0.2, 99.7], [5, 7, 11, 13, 17, 19, 23]]) {
      const pct = roundedPercents(vals);
      expect(Math.round(pct.reduce((s, v) => s + v, 0) * 10)).toBe(1000);
      pct.forEach(p => expect(Math.round(p * 10)).toBe(p * 10));
    }
    expect(roundedPercents([0, 0])).toEqual([0, 0]);
    expect(roundedPercents([])).toEqual([]);
  });

  test('only percentages and names leave the data step, no amounts', () => {
    const d = buildShareData([
      H('iShares Core MSCI World', 6000), H('Apple', 2500), H('Bitcoin', 1500), H('Leer', 0), H('Kaputt', NaN),
    ]);
    expect(d.count).toBe(3);
    expect(d.classes.map(c => c.key)).toEqual(['asset_etf', 'asset_stock', 'asset_crypto']);
    expect(d.classes.map(c => c.pct)).toEqual([60, 25, 15]);
    const json = JSON.stringify(d);
    for (const amount of ['6000', '2500', '1500']) expect(json).not.toContain(amount);
    expect(d.restPct).toBe(0);
  });

  test('largest positions plus an "others" row that sums to 100', () => {
    const list = Array.from({ length: 8 }, (_, i) => H(`Aktie ${i}`, 100 * (i + 1)));
    const d = buildShareData(list, { topN: 5 });
    expect(d.positions.map(p => p.name)).toEqual(['Aktie 7', 'Aktie 6', 'Aktie 5', 'Aktie 4', 'Aktie 3']);
    expect(d.restCount).toBe(3);
    const sum = d.positions.reduce((s, p) => s + p.pct, 0) + d.restPct;
    expect(Math.round(sum * 10)).toBe(1000);
  });

  test('empty portfolio gives an empty picture, not an error', () => {
    const d = buildShareData([]);
    expect(d).toMatchObject({ count: 0, classes: [], positions: [], restPct: 0 });
  });

  test('number format per language', () => {
    expect(formatPct(12.5, 'de')).toBe('12,5 %');
    expect(formatPct(12.5, 'en')).toBe('12.5%');
    expect(formatPct(12.5, 'zh')).toBe('12.5%');
    expect(shareFileName(new Date('2026-12-19T10:00:00Z'))).toBe('celex-aufteilung-2026-12-19.png');
  });
});
