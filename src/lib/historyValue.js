/**
 * Estimated portfolio history: today's quantities priced at past closes and
 * converted to euros at the exchange rate of the same day. Pure, so it can be
 * tested without the network.
 *
 * Before v117 every past close was converted at today's rate and unknown
 * currencies counted as euros, so a USD holding's line moved with today's
 * EUR/USD rather than the one of the day, and a CHF or JPY holding was off by
 * the whole exchange rate.
 */

/** Yahoo quotes a few listings in minor units; they convert through the major one. */
const MINOR = { GBp: ['GBP', 0.01], GBX: ['GBP', 0.01], ZAc: ['ZAR', 0.01], ILA: ['ILS', 0.01] };

/** The currency whose EUR rate a listing needs, and the factor to it. */
export function fxCode(currency) {
  if (!currency || currency === 'EUR' || currency === 'EURc') return { code: 'EUR', scale: 1 };
  const [code, scale] = MINOR[currency] || [currency, 1];
  return { code, scale };
}

/** Yahoo symbol of the rate "units of `code` per euro". */
export const fxSymbol = code => `EUR${code}=X`;

/** Index of the last timestamp ≤ ts, or -1. `ts` is sorted ascending. */
export function lastAtOrBefore(list, ts) {
  let lo = 0, hi = list.length - 1, found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (list[mid] <= ts) { found = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return found;
}

/**
 * Rate (units per euro) valid at `ts`: the last close on or before it, else
 * the first close of the series (a weekend or the day before the series
 * starts). Null when the series has no usable close.
 */
export function rateAt(fx, ts) {
  if (!fx?.ts?.length) return null;
  for (let i = lastAtOrBefore(fx.ts, ts); i >= 0; i--) if (fx.cl[i] > 0) return fx.cl[i];
  const first = fx.cl.find(v => v > 0);
  return first > 0 ? first : null;
}

const dayOf = ts => new Date(ts * 1000).toISOString().slice(0, 10);

/**
 * Buys and sells per ISIN as quantity changes by day (UTC, like the journal).
 * `rows` are validated transactions ({ date, type, isin, quantity }).
 */
export function tradesByIsin(rows = []) {
  const out = new Map();
  for (const r of rows) {
    if (!r || !['buy', 'sell'].includes(r.type) || !r.isin || !(r.quantity > 0)) continue;
    const list = out.get(r.isin) || [];
    list.push({ day: String(r.date).slice(0, 10), delta: r.type === 'buy' ? r.quantity : -r.quantity });
    out.set(r.isin, list);
  }
  return out;
}

/**
 * Quantity held at the close of `day`: today's quantity minus every trade
 * after that day. A trade on the day itself counts (bought before the
 * close). Never below zero: missing older trades cannot create a short.
 */
export function qtyAt(r, day) {
  if (!r.trades?.length) return r.qty;
  let q = r.qty;
  for (const t of r.trades) if (t.day > day) q -= t.delta;
  return Math.max(0, q);
}

/**
 * Past closes are stated in today's shares: after a 10:1 split every older
 * close is a tenth. Quantities traded before a split have to follow.
 * @param splits [{ ts, ratio }] with the seconds of the first day in new shares
 */
export function tradesInTodaysShares(trades, splits = []) {
  if (!trades?.length || !splits.length) return trades;
  return trades.map(t => ({ ...t, delta: splits.reduce((d, s) => (dayOf(s.ts) > t.day ? d * s.ratio : d), t.delta) }));
}

/**
 * @param series [{ qty, ts:[sec], cl:[close], cur, trades?:[{ day, delta }] }]
 *               one per holding; with `trades` the quantity follows them back
 *               in time, without them today's quantity is used for every day
 * @param fxBy   { [code]: { ts, cl } } rate series per currency code
 * @returns { points: [{ ts, val, growth }], missing, traded }. `growth` is
 *          what one euro became by then through prices alone: a purchase
 *          raises `val`, not `growth`. `missing` counts holdings left out
 *          because no rate for their currency was available, `traded` says
 *          whether quantities changed on the way.
 */
export function portfolioSeries(series, fxBy = {}) {
  const withData = series.filter(r => r && r.ts?.length > 0);
  const valid = withData.filter(r => fxCode(r.cur).code === 'EUR' || fxBy[fxCode(r.cur).code]?.ts?.length);
  const missing = withData.length - valid.length;
  if (!valid.length) return { points: [], missing, traded: false };
  // Clip to the period where every holding has data, so holdings with a
  // shorter history do not make the line ramp up at the start. A holding
  // that was not yet held before its first close does not clip.
  const needsStart = valid.filter(r => qtyAt(r, dayOf(r.ts[0] - 86400)) > 0);
  const startTs = needsStart.length ? Math.max(...needsStart.map(r => r.ts[0])) : Math.min(...valid.map(r => r.ts[0]));
  const sorted = [...new Set(valid.flatMap(r => r.ts.filter(t => t >= startTs)))].sort((a, b) => a - b);
  /** Euro price of one share at `ts`, or null. */
  const priceAt = (r, ts) => {
    const idx = lastAtOrBefore(r.ts, ts);
    if (idx < 0 || r.cl[idx] == null) return null;
    const { code, scale } = fxCode(r.cur);
    const rate = code === 'EUR' ? 1 : rateAt(fxBy[code], ts);
    return rate ? r.cl[idx] * scale / rate : null;
  };

  const points = [];
  let growth = 1, before = null;   // the last point's quantities and prices
  for (const ts of sorted) {
    const day = dayOf(ts), qty = valid.map(r => qtyAt(r, day)), price = valid.map(r => priceAt(r, ts));
    if (qty.some((q, i) => q && price[i] === null)) continue;
    const val = qty.reduce((sum, q, i) => sum + (q ? q * price[i] : 0), 0);
    if (!val && !points.length) continue;   // the line starts with the first purchase
    // What the shares held until now are worth today; a share without a price today stands still.
    if (before?.val > 0) growth *= before.qty.reduce((sum, q, i) => sum + (q ? q * (price[i] ?? before.price[i]) : 0), 0) / before.val;
    points.push({ ts, val, growth });
    before = { qty, price, val };
  }
  const first = points.length && dayOf(points[0].ts), last = points.length && dayOf(points.at(-1).ts);
  const traded = valid.some(r => r.trades?.some(t => t.day > first && t.day <= last));
  return { points, missing, traded };
}
