import { test, expect } from '@playwright/test';
import {
  portfolioMetrics, applyLivePrices, direction, dirClass,
  signed, signedPct, weightOf, sortHoldings,
} from '../src/lib/portfolio.js';

const H = (over = {}) => ({ isin: 'X', name: 'X', qty: 1, buyCost: 100, value: 100, gainEur: 0, gainPct: 0, ...over });

test.describe('portfolio metrics', () => {
  test('empty and null portfolios return zeroed metrics', () => {
    for (const input of [null, undefined, []]) {
      const m = portfolioMetrics(input);
      expect(m.totalValue).toBe(0);
      expect(m.totalGainPct).toBe(0);
      expect(m.count).toBe(0);
    }
  });

  test('sums value, cost and gain across holdings', () => {
    const m = portfolioMetrics([
      H({ value: 200, buyCost: 100, gainEur: 100 }),
      H({ value: 50, buyCost: 100, gainEur: -50 }),
    ]);
    expect(m.totalValue).toBe(250);
    expect(m.totalCost).toBe(200);
    expect(m.totalGainEur).toBe(50);
    expect(m.totalGainPct).toBeCloseTo(25);
    expect(m.count).toBe(2);
  });

  test('zero cost basis does not produce Infinity or NaN', () => {
    const m = portfolioMetrics([H({ value: 100, buyCost: 0, gainEur: 100 })]);
    expect(Number.isFinite(m.totalGainPct)).toBe(true);
    expect(m.totalGainPct).toBe(0);
  });

  test('missing numeric fields are treated as zero, not NaN', () => {
    const m = portfolioMetrics([{ name: 'broken' }]);
    expect(Number.isNaN(m.totalValue)).toBe(false);
    expect(m.totalValue).toBe(0);
  });

  test('day change only counts holdings with live quotes', () => {
    const m = portfolioMetrics([
      H({ value: 1000, isLive: true, livePct: 2 }),
      H({ value: 1000 }),
    ]);
    // 1000 today after +2 % → 980.39 yesterday, so +19.61 € on a 1980.39 € base
    expect(m.dayChangeEur).toBeCloseTo(1000 - 1000 / 1.02, 6);
    expect(m.dayChangePct).toBeCloseTo((1000 - 1000 / 1.02) / (2000 - (1000 - 1000 / 1.02)) * 100, 6);
  });

  test('day change is measured against yesterday: +10 % then −10 % are not symmetric in euros', () => {
    const up = portfolioMetrics([H({ value: 1100, isLive: true, livePct: 10 })]);
    expect(up.dayChangeEur).toBeCloseTo(100, 6);
    expect(up.dayChangePct).toBeCloseTo(10, 6);
    const down = portfolioMetrics([H({ value: 900, isLive: true, livePct: -10 })]);
    expect(down.dayChangeEur).toBeCloseTo(-100, 6);
    expect(down.dayChangePct).toBeCloseTo(-10, 6);
  });
});

test.describe('direction', () => {
  test('an exact zero is flat, never up', () => {
    expect(direction(0)).toBe('flat');
    expect(dirClass(0)).toBe('is-flat');
    expect(direction(0.01)).toBe('up');
    expect(direction(-0.01)).toBe('down');
  });

  test('null and NaN fall back to flat', () => {
    expect(direction(null)).toBe('flat');
    expect(direction(NaN)).toBe('flat');
  });
});

test.describe('formatting', () => {
  test('signed uses a real minus sign and omits the sign at zero', () => {
    expect(signedPct(1.5)).toBe('+1.50%');
    expect(signedPct(-1.5)).toBe('−1.50%');
    expect(signedPct(0)).toBe('0.00%');
    expect(signed(-2, n => n.toFixed(0))).toBe('−2');
  });
});

test.describe('applyLivePrices', () => {
  test('recomputes value and gain from the live price', () => {
    const [h] = applyLivePrices(
      [H({ isin: 'DE1', qty: 10, buyCost: 100, value: 100 })],
      { DE1: { price: 20, pct: 5, symbol: 'AAA', currency: 'EUR' } }
    );
    expect(h.value).toBe(200);
    expect(h.gainEur).toBe(100);
    expect(h.gainPct).toBeCloseTo(100);
    expect(h.isLive).toBe(true);
  });

  test('leaves holdings untouched when no quote exists', () => {
    const [h] = applyLivePrices([H({ isin: 'DE1', value: 100 })], {});
    expect(h.isLive).toBeUndefined();
    expect(h.value).toBe(100);
  });

  test('null holdings pass through', () => {
    expect(applyLivePrices(null, {})).toBeNull();
  });
});

test.describe('sorting and weights', () => {
  test('sorts numerically in both directions', () => {
    const rows = [H({ name: 'a', value: 1 }), H({ name: 'b', value: 3 }), H({ name: 'c', value: 2 })];
    expect(sortHoldings(rows, 'value', 'desc').map(r => r.name)).toEqual(['b', 'c', 'a']);
    expect(sortHoldings(rows, 'value', 'asc').map(r => r.name)).toEqual(['a', 'c', 'b']);
  });

  test('sorts strings case-insensitively', () => {
    const rows = [H({ name: 'Beta' }), H({ name: 'alpha' })];
    expect(sortHoldings(rows, 'name', 'asc').map(r => r.name)).toEqual(['alpha', 'Beta']);
  });

  test('weight is zero when the portfolio is empty', () => {
    expect(weightOf(H({ value: 10 }), 0)).toBe(0);
    expect(weightOf(H({ value: 25 }), 100)).toBe(25);
  });
});
