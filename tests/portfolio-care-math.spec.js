import { test, expect } from '@playwright/test';
import * as imports from '../src/lib/portfolioImport.js';
import { validatePersonal } from '../src/lib/fullBackup.js';

const old = { isin: 'US0378331005', name: 'Apple', qty: 12, price: 100, value: 1200, buyCost: 960, buyPrice: 80 };
const buy = { ...old, qty: 3, price: 110, value: 330, buyCost: 300, buyPrice: 100 };

test('adding purchases preserves other holdings and sums quantity and cost', () => {
  expect(typeof imports.combineHoldings).toBe('function');
  const rows = imports.combineHoldings([old, { ...old, isin: 'OTHER', name: 'Other' }], [buy], 'add');
  expect(rows).toHaveLength(2);
  expect(rows[0]).toMatchObject({ qty: 15, buyCost: 1260, buyPrice: 84, price: 110, value: 1650, gainEur: 390 });
  expect(rows[1]).toMatchObject({ isin: 'OTHER', qty: 12 });
  expect(imports.combineHoldings([old], [buy], 'replace')).toEqual([buy]);
});

test('comparison includes zero after removal and exact quantity differences', () => {
  expect(typeof imports.compareHoldings).toBe('function');
  const diff = imports.compareHoldings([old], []);
  expect(diff[0]).toMatchObject({ beforeQty: 12, afterQty: 0, deltaQty: -12, beforeValue: 1200, afterValue: 0 });
  expect(imports.compareHoldings([old], [{ ...old, qty: 15, value: 1500 }])[0]).toMatchObject({ beforeQty: 12, afterQty: 15, deltaQty: 3 });
});

test('identifier corrections reuse original keys and stay within an import format', () => {
  expect(typeof imports.correctedRows).toBe('function');
  const profiles = { broker: { [old.isin]: { isin: 'US5949181045', quoteSymbol: 'MSFT' } } };
  expect(imports.correctedRows([old], profiles, 'broker')[0]).toMatchObject({ isin: 'US5949181045', quoteSymbol: 'MSFT' });
  expect(imports.correctedRows([old], profiles, 'other')[0]).toEqual(old);
  expect(imports.validCorrections({ broker: { A: { isin: 'bad', quoteSymbol: '<script>' } } })).toBe(false);
  expect(() => validatePersonal({ 'celex_workspace_v1:personal:import.corrections': JSON.stringify(profiles) })).not.toThrow();
  expect(() => validatePersonal({ 'celex_workspace_v1:personal:import.corrections': '{"broker":{"A":{"isin":"bad","quoteSymbol":"MSFT"}}}' })).toThrow();
});
