/**
 * Dividend maths on Yahoo dividend events ({ amount, date } with date in
 * seconds, amount per share in the listing's currency). Pure, so it can be
 * tested without the network.
 */
const DAY = 86400;
export const FREQ_KEY = { 12: 'freq_monthly', 4: 'freq_quarterly', 2: 'freq_semi', 1: 'freq_annual' };

/**
 * Payment rhythm from the median gap between payments, and the annual
 * dividend as the sum of the latest payments of one such year.
 *
 * Counting the events inside a one-year window is wrong at the edges: a
 * quarterly payer often has five payments in 365 days (paid a few days
 * earlier this year), which made the annual dividend 25 % too high and the
 * rhythm "quarterly" for a monthly payer with eleven.
 */
export function dividendProfile(events) {
  const list = (events || [])
    .filter(e => e && Number.isFinite(e.amount) && e.amount > 0 && Number.isFinite(e.date))
    .sort((a, b) => b.date - a.date);
  if (!list.length) return { perYear: 0, freq: null, annual: 0, payments: [] };
  let perYear = 1;
  if (list.length >= 2) {
    const gaps = list.slice(1).map((e, i) => (list[i].date - e.date) / DAY).sort((a, b) => a - b);
    const median = gaps[Math.floor(gaps.length / 2)];
    perYear = median < 45 ? 12 : median < 135 ? 4 : median < 270 ? 2 : 1;
  }
  const annual = list.slice(0, perYear).reduce((s, e) => s + e.amount, 0);
  return { perYear, freq: FREQ_KEY[perYear], annual, payments: list };
}
