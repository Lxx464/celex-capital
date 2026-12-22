import { classifyAsset } from './assetClass';
import { payoutCalendar } from './dividends';

/**
 * Figures the start page draws from a holdings list (the demo portfolio):
 * pure functions, so the anatomy section and tests share one calculation.
 */
const CLASSES = ['asset_etf', 'asset_stock', 'asset_crypto'];

/** Expected payouts per calendar month, as on the dividends screen. Returns { months: number[12], year, peak }. */
export function dividendMonths(dividends) {
  const { monthly: months } = payoutCalendar(dividends || []);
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
