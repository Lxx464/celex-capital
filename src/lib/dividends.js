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
const median = values => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};

/**
 * A special dividend is a one-off payment far above the regular ones. With
 * at least three payments, anything above SPECIAL_FACTOR × the median
 * amount counts as special: it stays in `payments` (it was paid) but is left
 * out of the rhythm and of the expected annual dividend, which would
 * otherwise assume it recurs. 2.5× leaves room for ordinary raises and cuts.
 */
const SPECIAL_FACTOR = 2.5;

export function dividendProfile(events) {
  const list = (events || [])
    .filter(e => e && Number.isFinite(e.amount) && e.amount > 0 && Number.isFinite(e.date))
    .sort((a, b) => b.date - a.date);
  if (!list.length) return { perYear: 0, freq: null, annual: 0, payments: [], specials: [] };
  const typical = list.length >= 3 ? median(list.map(e => e.amount)) : Infinity;
  const specials = list.filter(e => e.amount > SPECIAL_FACTOR * typical);
  const regular = list.filter(e => e.amount <= SPECIAL_FACTOR * typical);
  let perYear = 1;
  if (regular.length >= 2) {
    const gap = median(regular.slice(1).map((e, i) => (regular[i].date - e.date) / DAY));
    perYear = gap < 45 ? 12 : gap < 135 ? 4 : gap < 270 ? 2 : 1;
  }
  const annual = regular.slice(0, perYear).reduce((s, e) => s + e.amount, 0);
  return { perYear, freq: FREQ_KEY[perYear], annual, payments: list, specials };
}
