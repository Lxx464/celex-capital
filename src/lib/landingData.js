import { classifyAsset } from './assetClass';

/**
 * Figures the start page draws from a holdings list (the demo portfolio):
 * pure functions, so the anatomy section and tests share one calculation.
 */
const PAYMENTS = { freq_annual: 1, freq_semi: 2, freq_quarterly: 4, freq_monthly: 12 };
const CLASSES = ['asset_etf', 'asset_stock', 'asset_crypto'];

/** Expected payouts per calendar month: each holding's last payment month,
 *  repeated at its frequency. Returns { months: number[12], year, peak }. */
export function dividendMonths(dividends) {
  const months = Array(12).fill(0);
  for (const d of dividends || []) {
    const count = PAYMENTS[d.freq] || 1;
    const first = new Date((d.lastDivs?.[0]?.date || 0) * 1000).getUTCMonth();
    for (let k = 0; k < count; k++) months[(first + k * (12 / count)) % 12] += (Number(d.annualTotal) || 0) / count;
  }
  return { months, year: months.reduce((s, v) => s + v, 0), peak: Math.max(0, ...months) };
}

/** Value per asset class in a fixed order, with shares in percent. */
export function allocationByClass(holdings) {
  const total = (holdings || []).reduce((s, h) => s + (Number(h.value) || 0), 0);
  const sums = new Map(CLASSES.map(key => [key, 0]));
  for (const h of holdings || []) {
    const key = classifyAsset(h);
    sums.set(key, (sums.get(key) || 0) + (Number(h.value) || 0));
  }
  return [...sums]
    .filter(([, val]) => val > 0)
    .map(([key, val]) => ({ key, val, pct: total > 0 ? (val / total) * 100 : 0 }));
}
