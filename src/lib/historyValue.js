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

/**
 * @param series [{ qty, ts:[sec], cl:[close], cur }] one per holding
 * @param fxBy   { [code]: { ts, cl } } rate series per currency code
 * @returns { points: [{ ts, val }], missing } — `missing` counts holdings
 *          left out because no rate for their currency was available.
 */
export function portfolioSeries(series, fxBy = {}) {
  const withData = series.filter(r => r && r.ts?.length > 0);
  const valid = withData.filter(r => fxCode(r.cur).code === 'EUR' || fxBy[fxCode(r.cur).code]?.ts?.length);
  const missing = withData.length - valid.length;
  if (!valid.length) return { points: [], missing };
  // Clip to the period where every holding has data, so holdings with a
  // shorter history do not make the line ramp up at the start.
  const startTs = Math.max(...valid.map(r => r.ts[0]));
  const sorted = [...new Set(valid.flatMap(r => r.ts.filter(t => t >= startTs)))].sort((a, b) => a - b);
  const points = sorted.map(ts => {
    let val = 0;
    for (const r of valid) {
      const idx = lastAtOrBefore(r.ts, ts);
      if (idx < 0 || r.cl[idx] == null) return null;
      const { code, scale } = fxCode(r.cur);
      const rate = code === 'EUR' ? 1 : rateAt(fxBy[code], ts);
      if (!rate) return null;
      val += r.qty * r.cl[idx] * scale / rate;
    }
    return { ts, val };
  }).filter(Boolean);
  return { points, missing };
}
