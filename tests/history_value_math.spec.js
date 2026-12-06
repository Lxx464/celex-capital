import { test, expect } from '@playwright/test';
import { portfolioSeries, rateAt, fxCode, fxSymbol, lastAtOrBefore } from '../src/lib/historyValue.js';

const D = 86400;

test('each day is converted at that day\'s rate, not today\'s', () => {
  const usd = { qty: 10, ts: [D, 2 * D, 3 * D], cl: [110, 110, 110], cur: 'USD' };
  const fx = { USD: { ts: [D, 2 * D, 3 * D], cl: [1.1, 1.0, 1.25] } };   // USD per EUR
  const { points, missing } = portfolioSeries([usd], fx);
  expect(missing).toBe(0);
  [1000, 1100, 880].forEach((v, i) => expect(points[i].val).toBeCloseTo(v, 9));
});

test('pence go through pounds; EUR needs no rate; a weekend uses the last close', () => {
  expect(fxCode('GBp')).toEqual({ code: 'GBP', scale: 0.01 });
  expect(fxCode('EUR')).toEqual({ code: 'EUR', scale: 1 });
  expect(fxSymbol('CHF')).toBe('EURCHF=X');
  const fx = { ts: [D, 4 * D], cl: [0.85, 0.9] };
  expect(rateAt(fx, 3 * D)).toBe(0.85);   // weekend → Friday
  expect(rateAt(fx, 0)).toBe(0.85);       // before the series → first close
  expect(rateAt({ ts: [D], cl: [null] }, D)).toBeNull();
  const { points } = portfolioSeries([
    { qty: 100, ts: [D], cl: [850], cur: 'GBp' },
    { qty: 1, ts: [D], cl: [50], cur: 'EUR' },
  ], { GBP: fx });
  expect(points[0].val).toBeCloseTo(100 * 8.5 / 0.85 + 50, 10);
});

test('a holding without a rate is left out and counted, never valued as euros', () => {
  const { points, missing } = portfolioSeries([
    { qty: 1, ts: [D], cl: [100], cur: 'CHF' },
    { qty: 2, ts: [D], cl: [10], cur: 'EUR' },
  ], {});
  expect(missing).toBe(1);
  expect(points).toEqual([{ ts: D, val: 20 }]);
});

test('lines start where every holding has data', () => {
  const { points } = portfolioSeries([
    { qty: 1, ts: [D, 2 * D, 3 * D], cl: [1, 2, 3], cur: 'EUR' },
    { qty: 1, ts: [2 * D, 3 * D], cl: [10, 10], cur: 'EUR' },
  ]);
  expect(points).toEqual([{ ts: 2 * D, val: 12 }, { ts: 3 * D, val: 13 }]);
  expect(lastAtOrBefore([1, 3, 5], 4)).toBe(1);
  expect(lastAtOrBefore([1, 3, 5], 0)).toBe(-1);
});
