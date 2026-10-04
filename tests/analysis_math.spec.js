import { test, expect } from '@playwright/test';
import { importDiff, parseTransactions, transactionFlows, concentration, explainChange } from '../src/lib/analysis.js';
import { persistPortfolioImport } from '../src/lib/importState.js';

const h = (isin, qty, value, extras = {}) => ({ isin, name: isin, qty, value, type: 'Stock', ...extras });
const header = 'id,date,type,isin,quantity,amount,fee,currency\n';
test('import comparison distinguishes new, changed and removed identifiers', () => {
  expect(importDiff([h('A', 1, 10), h('B', 1, 20)], [h('A', 2, 20), h('C', 1, 30)]).map(r => r.change)).toEqual(['changed', 'new', 'removed']);
});
test('transaction cash flows exclude trades and fees, dividends are net of deductions', () => {
  const rows = parseTransactions(header + 'a,2026-01-01,buy,A,2,100,1,EUR\nb,2026-01-01,deposit,,0,100,0,EUR\nc,2026-01-01,dividend,A,0,20,5,EUR');
  expect(transactionFlows(rows).map(r => [r.type, r.amount])).toEqual([['deposit', 100], ['dividend', 15]]);
});
test('transaction parser rejects duplicate references, foreign currency and malformed amounts', () => {
  const line = 'a,2026-01-01,buy,A,2,100,1,EUR';
  for (const text of [line + '\n' + line, line.replace('EUR', 'USD'), line.replace(',100,', ',NaN,'), line.replace('2026-01-01', '2026-02-30')]) expect(() => parseTransactions(header + text)).toThrow();
});
test('look-through reports partial coverage and direct/fund overlap without inventing unknown constituents', () => {
  const risk = concentration([h('A', 1, 100), h('F', 1, 100, { type: 'ETF' })], [{ fund: 'F', isin: 'A', weight: 10 }]);
  expect(risk.coverage).toBeCloseTo(55); expect(risk.rows[0].value).toBe(110); expect(risk.rows[0].sources).toEqual(['A', 'F']);
});
test('price FX quantity attribution reconciles exactly including interaction', () => {
  const first = { value: 100, holdings: [h('A', 1, 100, { nativePrice: 100, fxRate: 1, currency: 'USD' })] };
  const last = { value: 264, holdings: [h('A', 2, 264, { nativePrice: 110, fxRate: 1.2, currency: 'USD' })] };
  const r = explainChange(first, last);
  expect(r.quantity).toBe(132); expect(r.price).toBe(10); expect(r.fx).toBeCloseTo(22); expect(r.residual).toBeCloseTo(0);
});
test('CSV-only attribution reports inseparable price/FX plus openings and closures', () => {
  const r = explainChange({ value: 150, holdings: [h('A', 1, 100), h('B', 1, 50)] }, { value: 150, holdings: [h('A', 1, 120), h('C', 1, 30)] });
  expect(r.quantity).toBe(-20); expect(r.combined).toBe(20); expect(r.price).toBe(0); expect(r.residual).toBe(0);
});
test('failed import persistence restores previous data and backup keys', () => {
  const data = new Map([['port_v2', 'old'], ['port_synced', 'stamp'], ['port_snapshot_backup', 'older']]);
  let failed = false;
  const storage = { getItem: k => data.get(k) ?? null, removeItem: k => data.delete(k), setItem: (k, v) => { if (k === 'port_synced' && !failed) { failed = true; throw Error('quota'); } data.set(k, v); } };
  expect(() => persistPortfolioImport([], 'new', storage)).toThrow();
  expect(Object.fromEntries(data)).toEqual({ port_v2: 'old', port_synced: 'stamp', port_snapshot_backup: 'older' });
});
