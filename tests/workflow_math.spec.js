import { test, expect } from '@playwright/test';
import { readBrokerCSV, defaultMapping, mappedTransactions } from '../src/lib/brokerMapping.js';
import { makeFullBackup, validateFullBackup, restoreFullBackup, ACCOUNTS_KEY } from '../src/lib/fullBackup.js';
import { activateAccount, cashBalance, feeAnalysis, dataIssues } from '../src/lib/accounts.js';
import { reconcileJournal } from '../src/lib/journal.js';
import { transactionFlows } from '../src/lib/analysis.js';

const holding = { name: 'A', isin: 'A', qty: 1, price: 100, value: 100, buyCost: 80 };
const tx = (id, type, amount, fee = 0, extra = {}) => ({ id, type, amount, fee, date: '2026-01-02', isin: 'A', quantity: 1, currency: 'EUR', ...extra });
const storage = initial => Object.assign({ getItem(k) { return this[k] ?? null; }, setItem(k, v) { this[k] = v; }, removeItem(k) { delete this[k]; } }, initial);
test('German broker mapping handles locale, signed trades and net dividends', () => {
  const csv = readBrokerCSV('Referenz;Datum;Art;ISIN;Stückzahl;Betrag;Gebühren;Währung\na;02.01.2026;Kauf;A;2;-1.234,56;1,00;EUR\nb;03.01.2026;Dividende;A;0;10,00;2,00;EUR');
  const profile = { ...defaultMapping(csv), numberFormat: 'de', dateFormat: 'de', dividendAmount: 'net' };
  const rows = mappedTransactions(csv, profile);
  expect(rows[0].amount).toBe(1234.56); expect(rows[0].type).toBe('buy'); expect(rows[1].amount).toBe(12);
  expect(transactionFlows(rows)[0].amount).toBe(10);
});
test('mapping fails rather than dropping unknown types or multiplying reused columns', () => {
  const csv = readBrokerCSV('Referenz;Datum;Art;Betrag\na;2026-01-02;Unknown;10');
  expect(() => mappedTransactions(csv, defaultMapping(csv))).toThrow();
  const profile = defaultMapping(csv); profile.types.Unknown = 'deposit'; profile.columns.id = 'Datum';
  expect(() => mappedTransactions(csv, profile)).toThrow();
});
test('cash reconciliation excludes opening-day records and includes gross dividends net of deductions', () => {
  const rows = [tx('old', 'deposit', 100, 0, { date: '2026-01-01' }), tx('b', 'buy', 100, 1), tx('s', 'sell', 60, 1), tx('d', 'dividend', 10, 2), tx('f', 'fee', 3), tx('i', 'deposit', 50), tx('o', 'withdrawal', 20)];
  expect(cashBalance({ date: '2026-01-01', amount: 200 }, rows)).toBe(193);
  expect(cashBalance(null, rows)).toBeNull();
});
test('cash-retained dividends do not double-count performance', () => {
  const opening = { date: '2026-01-01', amount: 100 };
  const events = transactionFlows([tx('d', 'dividend', 10, 2)], opening);
  expect(events[0].type).toBe('dividend_retained');
  const result = reconcileJournal({ snapshots: [{ date: '2026-01-01', value: 100, cashIncluded: true }, { date: '2026-01-03', value: 108, cashIncluded: true }], events, flowsConfirmed: true });
  expect(result.totalGain).toBe(8); expect(result.returnPct).toBe(8);
});
test('mixing cash-inclusive and securities-only snapshots suppresses estimated return', () => {
  const result = reconcileJournal({ snapshots: [{ date: '2026-01-01', value: 100 }, { date: '2026-01-03', value: 200, cashIncluded: true }], events: [], flowsConfirmed: true });
  expect(result.matchingBasis).toBe(false); expect(result.returnPct).toBeNull();
});
test('fee analysis filters dates and positions and counts standalone fees once', () => {
  const rows = [tx('b', 'buy', 100, 1), tx('f', 'fee', 2), tx('x', 'buy', 50, 9, { isin: 'B' })];
  const result = feeAnalysis(rows, '2026-01-01', '2026-01-03', 'A');
  expect(result.total).toBe(3); expect(result.tradingVolume).toBe(100); expect(result.feePct).toBe(3);
});
test('quality checks flag potential duplicate refs, manual cash-flow overlap and inconsistent quantities', () => {
  const journal = { events: [{ id: 'manual', date: '2026-01-02', type: 'deposit', amount: 10 }, { id: 'tx-x', date: '2026-01-02', type: 'deposit', amount: 10 }], snapshots: [{ date: '2026-01-01', holdings: [holding] }, { date: '2026-01-03', holdings: [holding] }], flowsConfirmed: false };
  const types = dataIssues([holding], [tx('a', 'buy', 100), tx('b', 'buy', 100)], journal, -1).map(i => i.type);
  expect(types).toEqual(expect.arrayContaining(['possible_duplicate', 'flow_duplicate', 'negative_cash', 'quantity_mismatch']));
});
test('complete backup round-trips settings, targets, ledger and all portfolios, excluding unrelated browser data', () => {
  const store = storage({ port_v2: JSON.stringify([holding]), app_settings_v2: JSON.stringify({ lang: 'en' }), 'celex_workspace_v1:personal:transactions': JSON.stringify([tx('a', 'deposit', 100)]), unrelated: 'private' });
  const backup = makeFullBackup(store); validateFullBackup(backup);
  expect(backup.accounts[0].data.unrelated).toBeUndefined();
  store.port_v2 = 'null'; restoreFullBackup(backup, store);
  expect(JSON.parse(store.port_v2)[0].name).toBe('A'); expect(store.unrelated).toBe('private');
});
test('invalid complete backups reject injected keys and financial data before mutation', () => {
  const store = storage({ port_v2: JSON.stringify([holding]) });
  const backup = makeFullBackup(store); backup.accounts[0].data.evil = '1';
  expect(() => restoreFullBackup(backup, store)).toThrow(); expect(JSON.parse(store.port_v2)).toEqual([holding]);
  delete backup.accounts[0].data.evil; backup.accounts[0].data['celex_workspace_v1:personal:transactions'] = '[{}]';
  expect(() => validateFullBackup(backup)).toThrow();
  delete backup.accounts[0].data['celex_workspace_v1:personal:transactions'];
  backup.accounts[0].data['celex_workspace_v1:personal:constituents'] = '[null]';
  expect(() => validateFullBackup(backup)).toThrow();
});
test('account switches archive current ledger and restore target holdings without mixing flows', () => {
  const store = storage({ port_v2: JSON.stringify([holding]), 'celex_workspace_v1:personal:transactions': JSON.stringify([tx('a', 'deposit', 100)]) });
  const state = { active: 'a', accounts: [{ id: 'a', name: 'A', data: {} }, { id: 'b', name: 'B', data: { port_v2: 'null' } }] };
  const next = activateAccount(state, 'b', store);
  expect(store.port_v2).toBe('null'); expect(store.getItem('celex_workspace_v1:personal:transactions')).toBeNull();
  activateAccount(next, 'a', store); expect(JSON.parse(store.port_v2)).toEqual([holding]); expect(JSON.parse(store.getItem('celex_workspace_v1:personal:transactions'))).toHaveLength(1);
});
test('failed account persistence retains the previous active data', () => {
  const store = storage({ port_v2: JSON.stringify([holding]) }); const original = store.setItem;
  store.setItem = function(k, v) { if (k === ACCOUNTS_KEY) throw Error('quota'); original.call(this, k, v); };
  expect(() => activateAccount({ active: 'a', accounts: [{ id: 'a', name: 'A', data: {} }, { id: 'b', name: 'B', data: {} }] }, 'b', store)).toThrow();
  expect(JSON.parse(store.port_v2)).toEqual([holding]);
});
