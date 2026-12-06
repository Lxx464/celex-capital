import { test, expect } from '@playwright/test';
import { dividendProfile } from '../src/lib/dividends.js';
import { convertToEur } from '../src/lib/market.js';

const DAY = 86400;
const at = days => 1_765_000_000 - days * DAY; // payments `days` before a fixed "now"
const pay = (days, amount) => ({ date: at(days), amount });

test('a quarterly payer with five payments in the window still counts four', () => {
  // paid a few days earlier this year: 5 events within ~365 days
  const p = dividendProfile([pay(2, 0.25), pay(93, 0.25), pay(184, 0.24), pay(275, 0.24), pay(363, 0.24)]);
  expect(p.freq).toBe('freq_quarterly');
  expect(p.annual).toBeCloseTo(0.98, 10); // latest four, not all five (1.22)
});

test('a monthly payer with eleven events is monthly, not quarterly', () => {
  const p = dividendProfile(Array.from({ length: 11 }, (_, i) => pay(5 + i * 30, 0.1)));
  expect(p.freq).toBe('freq_monthly');
  expect(p.annual).toBeCloseTo(1.1, 10); // eleven known payments, no invented twelfth
});

test('semi-annual, annual and none', () => {
  expect(dividendProfile([pay(10, 1), pay(190, 0.9), pay(372, 0.9)])).toMatchObject({ freq: 'freq_semi', annual: 1.9 });
  expect(dividendProfile([pay(40, 3.12)])).toMatchObject({ freq: 'freq_annual', annual: 3.12 });
  expect(dividendProfile([])).toMatchObject({ freq: null, annual: 0 });
  expect(dividendProfile([{ date: at(3), amount: 0 }, { date: NaN, amount: 1 }]).annual).toBe(0);
});

test('order of events does not matter; payments are returned newest first', () => {
  const p = dividendProfile([pay(275, 0.2), pay(2, 0.3), pay(184, 0.2), pay(93, 0.25)]);
  expect(p.payments.map(e => e.amount)).toEqual([0.3, 0.25, 0.2, 0.2]);
  expect(p.annual).toBeCloseTo(0.95, 10);
});

test('dividends in pence or dollars become euros, unknown currencies give no figure', () => {
  expect(convertToEur(2, 'EUR')).toBe(2);
  expect(convertToEur(108, 'USD')).toBeCloseTo(100, 6);            // fallback EUR/USD 1.08
  expect(convertToEur(100, 'GBp')).toBeCloseTo(1.26 / 1.08, 6);    // 100 pence = 1 GBP
  expect(convertToEur(5, 'CHF')).toBeNull();
});

test('a special dividend is paid but not expected again', () => {
  // quarterly 0.50, plus a one-off 5.00 special three weeks after the latest
  const p = dividendProfile([pay(2, 5), pay(23, 0.5), pay(114, 0.5), pay(205, 0.5), pay(296, 0.5)]);
  expect(p.freq).toBe('freq_quarterly');
  expect(p.annual).toBeCloseTo(2, 10);            // not 5 + 0.5·3 = 6.5
  expect(p.specials.map(e => e.amount)).toEqual([5]);
  expect(p.payments).toHaveLength(5);
});

test('ordinary raises and cuts are not specials', () => {
  const raised = dividendProfile([pay(2, 1.1), pay(93, 1), pay(184, 0.5), pay(275, 0.5)]);
  expect(raised.specials).toEqual([]);
  expect(raised.annual).toBeCloseTo(3.1, 10);
  // two payments cannot tell a special from a raise: both count
  expect(dividendProfile([pay(10, 9), pay(190, 1)]).annual).toBe(10);
});

test('APP_VERSION matches the newest changelog entry', async () => {
  const { CHANGELOG, APP_VERSION } = await import('../src/data/changelog.js');
  expect(CHANGELOG[0].version).toBe('v' + APP_VERSION);
});
