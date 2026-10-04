import { test, expect } from '@playwright/test';
import { reconcileJournal, sanitizeJournal, validDate, importDate } from '../src/lib/journal.js';
import { projectScenario, buildScenarios } from '../src/lib/projection.js';
import { validTargets, targetAllocation } from '../src/lib/allocationTargets.js';
import { applyLivePrices } from '../src/lib/portfolio.js';

const snapshots = [{ id: 'a', date: '2026-01-01', value: 1000 }, { id: 'b', date: '2026-01-31', value: 1220 }];
const journal = events => ({ snapshots, events, flowsConfirmed: true });
const event = (type, amount, date = '2026-01-16') => ({ id: type, date, type, amount });
const options = { initial: 1000, monthly: 0, growth: 6, dividendYield: 0, years: 1, reinvest: true, fees: 0, inflation: 0 };

test('deposits are not profit and Modified Dietz weights their timing', () => {
  const result = reconcileJournal(journal([event('deposit', 200)]));
  expect(result.netFlows).toBe(200);
  expect(result.marketGain).toBe(20);
  expect(result.returnPct).toBeCloseTo(20 / 1100 * 100);
});
test('paid and reinvested dividends are not double-counted', () => {
  const result = reconcileJournal(journal([event('deposit', 200), event('dividend', 10), event('dividend_reinvested', 5)]));
  expect(result.marketGain).toBe(15);
  expect(result.dividends).toBe(15);
  expect(result.totalGain).toBe(30);
});
test('withdrawals have a negative cash-flow sign', () => {
  const result = reconcileJournal({ ...journal([event('withdrawal', 200)]), snapshots: [snapshots[0], { ...snapshots[1], value: 820 }] });
  expect(result.netFlows).toBe(-200);
  expect(result.totalGain).toBe(20);
});
test('missing flow confirmation, insufficient snapshots and zero denominators never invent a return', () => {
  expect(reconcileJournal({ ...journal([]), flowsConfirmed: false }).returnPct).toBeNull();
  expect(reconcileJournal({ ...journal([]), snapshots: [snapshots[0]] })).toBeNull();
  expect(reconcileJournal({ ...journal([]), snapshots: [{ ...snapshots[0], value: 0 }, snapshots[1]] }).returnPct).toBeNull();
});
test('flows outside the observed interval are excluded', () => {
  const result = reconcileJournal(journal([event('deposit', 200, '2026-01-01'), event('withdrawal', 100, '2026-02-01')]));
  expect(result.netFlows).toBe(0);
  expect(result.totalGain).toBe(220);
});
test('journal rejects invalid dates and non-finite values and deduplicates states', () => {
  expect(validDate('2026-02-30')).toBe(false);
  expect(validDate('2099-01-01')).toBe(false);
  const clean = sanitizeJournal({ snapshots: [...snapshots, { ...snapshots[1], value: 1300 }, { id: 'bad', date: '2026-01-02', value: Infinity }], events: [event('deposit', 0), event('unknown', 3), event('withdrawal', 5)], flowsConfirmed: 'yes' });
  expect(clean.snapshots).toHaveLength(2);
  expect(clean.snapshots[1].value).toBe(1300);
  expect(clean.events).toHaveLength(1);
  expect(clean.flowsConfirmed).toBe(false);
});
test('CSV import dates are parsed without inventing a current quote timestamp', () => {
  expect(importDate('01.02.2026, 14:30')).toBe('2026-02-01');
  expect(importDate('31.02.2026, 14:30')).toBeNull();
  expect(importDate(null)).toBeNull();
});
test('sanitization preserves existing financial records rather than silently trimming history', () => {
  const events = Array.from({ length: 5001 }, (_, i) => ({ ...event('deposit', 1), id: 'old-' + i }));
  expect(sanitizeJournal({ snapshots: [], events }).events).toHaveLength(5001);
});
test('annual growth is effective, not silently compounded above the assumption', () => {
  expect(projectScenario(options).finalWealth).toBeCloseTo(1060);
});
test('fees reduce wealth and inflation reduces purchasing power', () => {
  const result = projectScenario({ ...options, fees: 1, inflation: 2 });
  expect(result.finalWealth).toBeCloseTo(1060 * 0.99);
  expect(result.realWealth).toBeCloseTo(result.finalWealth / 1.02);
  expect(result.feesPaid).toBeGreaterThan(0);
});
test('contributions are in EUR and paid-out dividends stay outside wealth', () => {
  const result = projectScenario({ ...options, growth: 0, dividendYield: 12, reinvest: false });
  expect(result.finalWealth).toBeCloseTo(1000);
  expect(result.finalDividends).toBeCloseTo(120);
  expect(projectScenario({ ...options, growth: 0, monthly: 100 }).finalContributions).toBe(2200);
});
test('negative growth, zero starting value and scenario ordering remain finite', () => {
  const cases = buildScenarios({ ...options, initial: 0, monthly: 100, growth: -5, years: 10 });
  expect(cases[0].finalWealth).toBeLessThan(cases[1].finalWealth);
  expect(cases[1].finalWealth).toBeLessThan(cases[2].finalWealth);
  expect(cases.every(s => Number.isFinite(s.finalWealth))).toBe(true);
});
test('targets must sum to exactly 100% and rebalancing adjustments balance', () => {
  const targets = { asset_stock: 40, asset_etf: 60, asset_crypto: 0 };
  expect(validTargets(targets)).toBe(true);
  expect(validTargets({ ...targets, asset_crypto: 1 })).toBe(false);
  expect(validTargets({ ...targets, asset_stock: -1 })).toBe(false);
  expect(validTargets({ ...targets, asset_stock: '40' })).toBe(false);
  const rows = targetAllocation([{ type: 'asset_stock', value: 800 }, { type: 'asset_etf', value: 200 }], targets, h => h.type);
  expect(rows[0].delta).toBe(40);
  expect(rows[0].adjustment).toBe(-400);
  expect(rows[1].adjustment).toBe(400);
  expect(rows.reduce((sum, row) => sum + row.adjustment, 0)).toBeCloseTo(0);
});
test('empty allocations do not divide by zero', () => {
  const rows = targetAllocation([], { asset_stock: 50, asset_etf: 40, asset_crypto: 10 }, h => h.type);
  expect(rows.every(r => r.actual === 0 && r.adjustment === 0)).toBe(true);
});
test('price quality distinguishes fresh, cached and failed quotes without changing prices', () => {
  const raw = [{ isin: 'X', name: 'X', qty: 1, buyCost: 100 }];
  expect(applyLivePrices(raw, { X: { price: 120, fetchedAt: Date.now() } })[0].quoteQuality).toBe('fresh');
  expect(applyLivePrices(raw, { X: { price: 120 } })[0].quoteQuality).toBe('cached');
  const failed = applyLivePrices(raw, { X: { price: 120, fetchedAt: Date.now(), stale: true } })[0];
  expect(failed.quoteQuality).toBe('stale');
  expect(failed.value).toBe(120);
});
