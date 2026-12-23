import { test, expect } from '@playwright/test';
import { axisTicks, moneyMarks, percentMarks, spreadIndexes } from '../src/lib/chartAxis';
import { setNumberLocale } from '../src/lib/numfmt';
import { getDemoHistoryData } from '../src/data/demoData';

test.afterEach(() => setNumberLocale('en'));

test('axis values are round, inside the range and never too many', () => {
  expect(axisTicks(25655.63, 28193)).toEqual({ values: [26000, 27000, 28000], digits: 0 });
  expect(axisTicks(-3.2, 4.1).values).toContain(0);
  for (const [min, max] of [[0, 1], [0.001, 0.0034], [99.9, 100.1], [-12, -3], [0, 1105397.49], [28190, 28193]]) {
    const { values, digits } = axisTicks(min, max);
    expect(values.length, `${min}–${max}`).toBeGreaterThanOrEqual(2);
    expect(values.length, `${min}–${max}`).toBeLessThanOrEqual(5);
    for (const v of values) { expect(v).toBeGreaterThanOrEqual(min); expect(v).toBeLessThanOrEqual(max); }
    expect(new Set(values.map(v => v.toFixed(digits))).size, 'every label differs').toBe(values.length);
  }
  expect(axisTicks(5, 5).values).toEqual([5]);
  expect(axisTicks(NaN, 5).values).toEqual([]);
});

test('labels follow language and currency, and dollars are round in dollars', () => {
  setNumberLocale('de');
  expect(moneyMarks(25655, 28193).map(m => m.label)).toEqual(['26.000 €', '27.000 €', '28.000 €']);
  expect(percentMarks(-1, 4).at(-1).label).toMatch(/^4\s%$/);
  setNumberLocale('en');
  expect(moneyMarks(-150, 40)[0].label).toBe('-€150');
  const usd = moneyMarks(25655, 28193, { currency: 'USD', rate: 1.1 });
  expect(usd.map(m => m.label)).toEqual(['$29,000', '$30,000', '$31,000']);
  expect(usd[0].value * 1.1).toBeCloseTo(29000, 6);
});

test('dates cover first and last point without repeats', () => {
  expect(spreadIndexes(91)).toEqual([0, 23, 45, 68, 90]);
  expect(spreadIndexes(2)).toEqual([0, 1]);
  expect(spreadIndexes(1)).toEqual([0]);
  expect(spreadIndexes(0)).toEqual([]);
});

test('the sample history keeps its results, and every range shows the same days', () => {
  const share = { '5d': 0.985, '1mo': 0.96, '3mo': 0.91, '1y': 0.81, max: 0.65 };
  const all = getDemoHistoryData('max', 10000, 1);
  for (const [range, start] of Object.entries(share)) {
    const pts = getDemoHistoryData(range, 10000, 1);
    expect(pts[0].val, range).toBeCloseTo(10000 * start, 1);
    expect(pts.at(-1).val, range).toBe(10000);
    expect(pts.map(p => p.val), range).toEqual(all.slice(-pts.length).map(p => p.val));
  }
  const falls = getDemoHistoryData('3mo', 10000, 1).filter((p, i, a) => i && p.val < a[i - 1].val).length;
  expect(falls).toBeGreaterThan(20);
});
