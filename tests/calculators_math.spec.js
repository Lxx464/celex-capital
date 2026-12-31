import { test, expect } from '@playwright/test';
import { advanceLumpSum, averagePrice, capitalForIncome, dividendIncome, moneyWithoutSelling, rebalance, sharesForAverage } from '../src/calculators/math';

const buys = [{ qty: 10, price: 120, fee: 1 }, { qty: 15, price: 98.5, fee: 1 }];

test('average price with and without fees', () => {
  const r = averagePrice(buys);
  expect(r).toMatchObject({ qty: 25, invested: 2679.5 });
  expect(r.average).toBeCloseTo(107.18, 10);
  expect(r.averageNet).toBeCloseTo(107.1, 10);
  expect(averagePrice([])).toEqual({ qty: 0, invested: 0, average: 0, averageNet: 0 });
});

test('buying the computed number of shares really gives the wanted average', () => {
  for (const [price, target] of [[92, 100], [50, 107], [130, 120]]) {
    const { qty, average } = averagePrice(buys);
    const shares = sharesForAverage({ qty, average, price, target });
    expect(shares).toBeGreaterThan(0);
    expect(averagePrice([...buys, { qty: shares, price, fee: 0 }]).average).toBeCloseTo(target, 8);
  }
});

test('an average on the far side of the price, or at it, cannot be reached', () => {
  const { qty, average } = averagePrice(buys);
  for (const [price, target] of [[92, 92], [92, 80], [92, 110], [130, 100], [130, 140], [average, 100]]) {
    expect(sharesForAverage({ qty, average, price, target }), `${price} → ${target}`).toBeNull();
  }
});

test('dividend tax: allowance first, then the rate, equity funds partly exempt', () => {
  const stock = { capital: 50000, yieldPct: 3.5, taxPct: 26.375, allowance: 1000 };
  expect(dividendIncome(stock).tax).toBeCloseTo(197.8125, 10);
  expect(dividendIncome(stock).net).toBeCloseTo(1552.1875, 10);
  // 70 % of 1,750 € is taxable: 225 € above the allowance.
  expect(dividendIncome({ ...stock, exemptPct: 30 }).tax).toBeCloseTo(225 * 0.26375, 10);
  expect(dividendIncome({ ...stock, capital: 20000 })).toEqual({ gross: 700, tax: 0, net: 700 });
});

test('the capital for a wanted income pays exactly that income', () => {
  for (const net of [600, 1000, 1428, 6000, 24000]) for (const exemptPct of [0, 30]) for (const allowance of [0, 1000, 2000]) {
    const rest = { yieldPct: 3.5, taxPct: 27.9951, allowance, exemptPct };
    expect(dividendIncome({ capital: capitalForIncome({ net, ...rest }), ...rest }).net).toBeCloseTo(net, 6);
  }
  expect(capitalForIncome({ net: 600, yieldPct: 0, taxPct: 0, allowance: 0 })).toBeNull();
});

test('the church tax rates on the page follow from the law', () => {
  // 25 % is reduced by the deductible church tax: 1 / (4 + k), plus 5.5 % solidarity surcharge and k church tax.
  const rate = k => 100 / (4 + k) * (1 + 0.055 + k);
  expect(rate(0)).toBeCloseTo(26.375, 4);
  expect(rate(0.08)).toBeCloseTo(27.8186, 4);
  expect(rate(0.09)).toBeCloseTo(27.9951, 4);
});

test('advance lump sum follows § 18 InvStG', () => {
  const fund = { qty: 100, start: 100, end: 120, payout: 0, ratePct: 3.2, exemptPct: 30 };
  // 10,000 × 3.2 % × 0.7 = 224, of which 70 % is taxable.
  expect(advanceLumpSum(fund).total).toBeCloseTo(224, 8);
  expect(advanceLumpSum(fund).taxable).toBeCloseTo(156.8, 8);
  // Payouts of the year come off; from the base return upwards nothing is left.
  expect(advanceLumpSum({ ...fund, payout: 1 }).total).toBeCloseTo(124, 8);
  expect(advanceLumpSum({ ...fund, payout: 2.24 })).toMatchObject({ total: 0, reason: 'paidOut' });
  // The base return is capped at the gain plus payouts, so a small gain counts in full.
  expect(advanceLumpSum({ ...fund, end: 101 })).toMatchObject({ reason: 'capped' });
  expect(advanceLumpSum({ ...fund, end: 101 }).total).toBeCloseTo(100, 8);
  expect(advanceLumpSum({ ...fund, end: 99.5, payout: 1 }).total).toBe(0);
  expect(advanceLumpSum({ ...fund, end: 90 })).toMatchObject({ total: 0, reason: 'noGain' });
  // One twelfth less for every full month before the purchase.
  expect(advanceLumpSum({ ...fund, twelfths: 7 }).total).toBeCloseTo(224 * 7 / 12, 8);
  // A savings plan is the average of twelve monthly purchases.
  const monthly = Array.from({ length: 12 }, (_, i) => advanceLumpSum({ ...fund, qty: 100 / 12, twelfths: 12 - i }).total);
  expect(monthly.reduce((a, b) => a + b, 0)).toBeCloseTo(advanceLumpSum({ ...fund, twelfths: 6.5 }).total, 8);
});

test('new money goes to what lags furthest behind, and nothing is sold', () => {
  const values = [14200, 4100, 6900], targets = [60, 20, 20];
  const trades = rebalance({ values, targets, money: 2000, sell: false });
  expect(trades[0]).toBeCloseTo(1025, 8);
  expect(trades[1]).toBeCloseTo(975, 8);
  expect(trades[2]).toBe(0);
  // Both buys end at the same distance from their target.
  expect((14200 + trades[0]) / 60).toBeCloseTo((4100 + trades[1]) / 20, 8);
});

test('rebalancing keeps the money together in every case', () => {
  const cases = [
    { values: [14200, 4100, 6900], targets: [60, 20, 20] },
    { values: [0, 0], targets: [50, 50] },
    { values: [100, 0, 0], targets: [0, 30, 70] },
    { values: [5000, 1, 900, 12], targets: [10, 20, 30, 40] },
  ];
  for (const c of cases) for (const money of [0, 0.01, 250, 1e6]) {
    const buys = rebalance({ ...c, money, sell: false });
    expect(buys.every(b => b >= 0)).toBe(true);
    expect(buys.reduce((a, b) => a + b, 0)).toBeCloseTo(money, 6);
    const trades = rebalance({ ...c, money, sell: true });
    expect(trades.reduce((a, b) => a + b, 0)).toBeCloseTo(money, 6);
    const total = c.values.reduce((a, b) => a + b, 0) + money;
    if (total) trades.forEach((t, i) => expect((c.values[i] + t) / total * 100).toBeCloseTo(c.targets[i], 8));
  }
});

test('the money that avoids selling is just enough', () => {
  const c = { values: [14200, 4100, 6900], targets: [60, 20, 20] };
  const money = moneyWithoutSelling(c);
  expect(money).toBeCloseTo(9300, 8);
  const only = rebalance({ ...c, money, sell: false }), both = rebalance({ ...c, money, sell: true });
  only.forEach((t, i) => expect(t).toBeCloseTo(both[i], 6));
  expect(moneyWithoutSelling({ values: [60, 40], targets: [60, 40] })).toBeCloseTo(0, 10);
  expect(moneyWithoutSelling({ values: [100, 5], targets: [100, 0] })).toBe(Infinity);
});
