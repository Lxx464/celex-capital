import { test, expect } from '@playwright/test';
import { savingsSchedule, validPlans, rebalancePreview, visitChanges, visitSnapshot } from '../src/lib/workbench.js';
import { combineBenchmark } from '../src/lib/customBenchmark.js';

const plan = (id, type, amount, extra = {}) => ({ id, name: id, type, amount, fee: 0, day: 31, start: '2026-01-01', isin: '', ...extra });
const holding = { name: 'A', isin: 'A', qty: 10, price: 10, value: 100, type: 'Stock' };
test('monthly plans clamp short months and fund same-day buys with deposits first', () => {
  const result = savingsSchedule([plan('buy', 'buy', 60, { fee: 1 }), plan('deposit', 'deposit', 50)], '2026-02-01', '2026-02-28', 20);
  expect(result.events.map(e => e.date)).toEqual(['2026-02-28', '2026-02-28']);
  expect(result.events[0].type).toBe('deposit'); expect(result.cash).toBe(9); expect(result.shortfall).toBe(0);
});
test('forecast includes intermediate months, honors plan start dates and keeps unknown cash unknown', () => {
  const plans = [plan('a', 'buy', 10, { day: 1, start: '2026-02-01' })];
  expect(validPlans(plans)).toBe(true);
  const result = savingsSchedule(plans, '2026-01-01', '2026-03-31', 15);
  expect(result.events).toHaveLength(2); expect(result.shortfall).toBe(5);
  expect(savingsSchedule(plans, '2026-01-01', '2026-03-31', null).cash).toBeNull();
});
test('rebalancing conserves securities plus cash minus fees and leaves real holdings untouched', () => {
  const result = rebalancePreview([holding], { A: -2 }, 10, 1);
  expect(result.holdings[0].qty).toBe(8); expect(result.cash).toBe(29); expect(result.fees).toBe(1);
  expect(result.value + result.cash).toBe(109); expect(holding.qty).toBe(10);
});
test('rebalancing detects insufficient funds and overselling', () => {
  expect(rebalancePreview([holding], { A: 2 }, 10, 1).affordable).toBe(false);
  expect(rebalancePreview([holding], { A: -11 }, 0, 0).valid).toBe(false);
});
test('visit diff distinguishes quote changes, corrections, removals and new notices', () => {
  const previous = visitSnapshot([holding, { ...holding, isin: 'B' }], [{ id: 'a', amount: 1 }], [{ type: 'old', detail: '' }]);
  const current = visitSnapshot([{ ...holding, value: 120 }], [{ id: 'a', amount: 2 }], [{ type: 'new', detail: '' }]);
  const diff = visitChanges(previous, current);
  expect(diff.positions).toHaveLength(1); expect(diff.removed).toHaveLength(1); expect(diff.transactions).toHaveLength(1); expect(diff.issues).toHaveLength(1);
});
const hist = (dates, closes, currency = 'EUR') => ({ timestamps: dates.map(d => Date.parse(d + 'T16:00:00Z') / 1000), closes, currency });
test('custom benchmark normalizes fixed starting weights on common days, not raw nominal prices', () => {
  const result = combineBenchmark({ 'EUNL.DE': 50, 'CSPX.AS': 50, 'EUNK.DE': 0 }, { 'EUNL.DE': hist(['2026-01-01', '2026-01-02', '2026-01-03'], [10, 20, 30]), 'CSPX.AS': hist(['2026-01-02', '2026-01-03'], [100, 100]) });
  expect(result.closes).toEqual([100, 125]); expect(result.timestamps).toHaveLength(2);
});
test('custom benchmark uses historical FX and rejects incomplete series instead of silently reweighting', () => {
  const dates = ['2026-01-01', '2026-01-02'];
  const weights = { 'EUNL.DE': 100, 'CSPX.AS': 0, 'EUNK.DE': 0 };
  const histories = { 'EUNL.DE': hist(dates, [100, 100], 'USD') };
  expect(combineBenchmark(weights, histories, hist(dates, [1, 2])).closes).toEqual([100, 50]);
  expect(() => combineBenchmark(weights, histories)).toThrow();
  expect(() => combineBenchmark({ ...weights, 'CSPX.AS': 20 }, histories)).toThrow();
});
