import { test, expect } from '@playwright/test';
import { portfolioSeries, rateAt, fxCode, fxSymbol, lastAtOrBefore, tradesByIsin, qtyAt } from '../src/lib/historyValue.js';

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
  expect(points).toEqual([{ ts: D, val: 20, growth: 1 }]);
});

test('lines start where every holding has data', () => {
  const { points } = portfolioSeries([
    { qty: 1, ts: [D, 2 * D, 3 * D], cl: [1, 2, 3], cur: 'EUR' },
    { qty: 1, ts: [2 * D, 3 * D], cl: [10, 10], cur: 'EUR' },
  ]);
  expect(points).toEqual([{ ts: 2 * D, val: 12, growth: 1 }, { ts: 3 * D, val: 13, growth: 13 / 12 }]);
  expect(lastAtOrBefore([1, 3, 5], 4)).toBe(1);
  expect(lastAtOrBefore([1, 3, 5], 0)).toBe(-1);
});

test('recorded trades give the quantity per day; sold-out positions count while held', () => {
  const day = d => Date.UTC(2026, 0, d) / 1000 + 9 * 3600;            // 09:00 UTC bars
  const ts = [day(5), day(6), day(7), day(8)];
  const trades = tradesByIsin([
    { type: 'buy', isin: 'A', quantity: 5, date: '2026-01-07' },       // 5 → 10 on the 7th
    { type: 'sell', isin: 'B', quantity: 2, date: '2026-01-06' },      // sold out on the 6th
    { type: 'deposit', isin: '', quantity: 0, date: '2026-01-05' },
  ]);
  expect(qtyAt({ qty: 10, trades: trades.get('A') }, '2026-01-06')).toBe(5);
  expect(qtyAt({ qty: 10, trades: trades.get('A') }, '2026-01-07')).toBe(10);
  expect(qtyAt({ qty: 1, trades: [{ day: '2026-01-07', delta: 5 }] }, '2026-01-06')).toBe(0); // never short
  const { points } = portfolioSeries([
    { qty: 10, ts, cl: [1, 1, 1, 1], cur: 'EUR', trades: trades.get('A') },
    { qty: 0, ts, cl: [100, 100, 100, 100], cur: 'EUR', trades: trades.get('B') },
  ]);
  expect(points.map(p => p.val)).toEqual([205, 5, 10, 10]);
});

test('a position bought inside the range does not cut the line to its first close', () => {
  const D2 = 86400;
  const { points } = portfolioSeries([
    { qty: 1, ts: [D2, 2 * D2, 3 * D2], cl: [10, 10, 10], cur: 'EUR' },
    { qty: 1, ts: [3 * D2], cl: [5], cur: 'EUR', trades: [{ day: '1970-01-04', delta: 1 }] },
  ]);
  expect(points.map(p => p.val)).toEqual([10, 10, 15]);
});
