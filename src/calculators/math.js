/**
 * The arithmetic of the public calculators (rechner/, en/calculators/).
 * Pure functions; the pages read the fields and write the text (main.js).
 * The savings plan uses the app's own projection (lib/projection.js).
 */

/** Average price of several buys. `average` includes the fees, `averageNet` leaves them out. */
export function averagePrice(buys) {
  const qty = buys.reduce((sum, b) => sum + b.qty, 0);
  const net = buys.reduce((sum, b) => sum + b.qty * b.price, 0);
  const invested = net + buys.reduce((sum, b) => sum + b.fee, 0);
  return { qty, invested, average: qty > 0 ? invested / qty : 0, averageNet: qty > 0 ? net / qty : 0 };
}

/**
 * Shares to buy at `price` so that the average becomes `target`; null when no
 * number of shares gets there. A buy only pulls the average towards its own
 * price, never up to it or past it.
 */
export function sharesForAverage({ qty, average, price, target }) {
  const between = (price < target && target < average) || (average < target && target < price);
  return between ? qty * (average - target) / (target - price) : null;
}

/** Income after tax: the allowance is used up first, and `exemptPct` of the payout is never taxed (equity funds in Germany: 30). */
export function dividendIncome({ capital, yieldPct, taxPct, allowance, exemptPct = 0 }) {
  const gross = capital * yieldPct / 100;
  const tax = Math.max(0, gross * (1 - exemptPct / 100) - allowance) * taxPct / 100;
  return { gross, tax, net: gross - tax };
}

/** The other way round: capital that pays `net` per year after tax; null without a yield. */
export function capitalForIncome({ net, yieldPct, taxPct, allowance, exemptPct = 0 }) {
  if (!(yieldPct > 0)) return null;
  const taxable = 1 - exemptPct / 100, tax = taxPct / 100;
  const gross = net * taxable <= allowance ? net : (net - allowance * tax) / (1 - taxable * tax);
  return gross / (yieldPct / 100);
}

/**
 * Advance lump sum (Vorabpauschale) of one fund, § 18 InvStG, worked out per
 * share. `twelfths` is 12 for a whole year; every full month before the month
 * of purchase takes one off. `reason` says why nothing is due, or that the
 * year's gain capped the amount.
 */
export function advanceLumpSum({ qty, start, end, payout, ratePct, twelfths = 12, exemptPct = 0 }) {
  const base = start * ratePct / 100 * 0.7, growth = Math.max(0, end - start + payout);
  const total = qty * Math.max(0, Math.min(base, growth) - payout) * twelfths / 12;
  const reason = growth <= 0 ? 'noGain' : payout >= Math.min(base, growth) ? 'paidOut' : growth < base ? 'capped' : '';
  return { total, taxable: total * (1 - exemptPct / 100), reason };
}

/**
 * Buys (and sells) that bring a portfolio closest to its target weights.
 * `targets` are percentages that add up to 100, `money` is new cash.
 * Without `sell`, the cash fills up whatever lags furthest behind its target.
 */
export function rebalance({ values, targets, money, sell }) {
  const total = values.reduce((sum, v) => sum + v, 0) + money;
  const share = targets.map(t => t / 100);
  if (sell) return values.map((v, i) => total * share[i] - v);
  // Raise a common level so that every position below level × share is filled
  // up to it; positions leave the group once they are above their level.
  let open = values.map((_, i) => i).filter(i => share[i] > 0);
  for (;;) {
    const level = (money + open.reduce((sum, i) => sum + values[i], 0)) / open.reduce((sum, i) => sum + share[i], 0);
    const behind = open.filter(i => level * share[i] > values[i]);
    if (behind.length === open.length || !behind.length) return values.map((v, i) => (behind.includes(i) ? level * share[i] - v : 0));
    open = behind;
  }
}

/** New cash that reaches the target weights without selling anything; Infinity when a position has the target 0. */
export function moneyWithoutSelling({ values, targets }) {
  const total = values.reduce((sum, v) => sum + v, 0);
  return Math.max(0, ...values.map((v, i) => (v > 0 ? v / (targets[i] / 100) - total : 0)));
}
