import { safe } from './utils';
import { fmtNum, fmtPercent } from './numfmt';
import { isFresh } from './displayData';

/**
 * Pure portfolio maths. No React, no DOM, no network — so it can be
 * tested directly. Previously these lived inside PortfolioTab's render,
 * which is why no other screen could show the same numbers.
 */

/** Is it known what the position cost? Without a buy price there is no gain to state. */
export const hasCost = h => safe(h?.buyCost) > 0;

/**
 * A position without a buy price has no gain. Taking its cost as 0 would count
 * the whole value as profit. A file that names the gain but not the price
 * still tells the cost: value minus gain.
 */
export function settleCost(h) {
  if (!h || hasCost(h)) return h;
  const value = safe(h.value), gainEur = safe(h.gainEur), buyCost = value - gainEur;
  if (gainEur && value > 0 && buyCost > value * 1e-6) {
    return { ...h, buyCost, buyPrice: safe(h.qty) > 0 ? buyCost / h.qty : 0, gainPct: (gainEur / buyCost) * 100 };
  }
  return { ...h, buyCost: 0, gainEur: 0, gainPct: 0 };
}

/** Merge live quotes into raw holdings, recomputing value and gain. */
export function applyLivePrices(rawHoldings, livePrices) {
  if (!rawHoldings) return rawHoldings;
  return rawHoldings.map(raw => {
    const h = settleCost(raw);
    const live = livePrices[h.isin || h.name];
    if (!live || !live.price) return h;
    const price = live.price;
    const value = safe(h.qty) * price;
    const gainEur = hasCost(h) ? value - h.buyCost : 0;
    return {
      ...h,
      price,
      value,
      gainEur,
      gainPct: hasCost(h) ? (gainEur / h.buyCost) * 100 : 0,
      liveSymbol: live.symbol,
      liveCurrency: live.currency,
      quoteKind: live.kind || '',
      nativePrice: live.nativePrice,
      fxRate: live.fxRate,
      livePct: live.pct,
      isLive: true,
      quoteQuality: live.stale ? 'stale' : isFresh(live.fetchedAt) ? 'fresh' : 'cached',
      quoteFetchedAt: live.fetchedAt || null,
      quoteMarketAt: live.marketAt || null,
    };
  });
}

/** Headline metrics rendered by the persistent KPI bar. */
export function portfolioMetrics(holdings) {
  const empty = {
    totalValue: 0, totalCost: 0, totalGainEur: 0,
    totalGainPct: 0, dayChangeEur: 0, dayChangePct: 0, count: 0, missingCost: 0,
  };
  if (!holdings || !holdings.length) return empty;

  const totalValue = holdings.reduce((s, h) => s + safe(h.value), 0);
  const totalCost = holdings.reduce((s, h) => s + safe(h.buyCost), 0);
  const totalGainEur = holdings.reduce((s, h) => s + (hasCost(h) ? safe(h.gainEur) : 0), 0);
  // livePct is the change in euros since yesterday's close, so today's value is
  // prev · (1 + p/100) and the change is value · p / (100 + p), not
  // value · p / 100 (that overstates a +10 % day by a tenth).
  const dayChangeEur = holdings.reduce((s, h) => {
    const p = safe(h.livePct);
    return s + (h.isLive && p && p > -100 ? (safe(h.value) * p) / (100 + p) : 0);
  }, 0);
  const previousValue = totalValue - dayChangeEur;

  return {
    totalValue,
    totalCost,
    totalGainEur,
    totalGainPct: totalCost > 0 ? (totalGainEur / totalCost) * 100 : 0,
    dayChangeEur,
    dayChangePct: previousValue > 0 ? (dayChangeEur / previousValue) * 100 : 0,
    count: holdings.length,
    missingCost: holdings.filter(h => !hasCost(h)).length,
  };
}

/** Share of total value per holding, as a percentage. */
export function weightOf(holding, totalValue) {
  return totalValue > 0 ? (safe(holding.value) / totalValue) * 100 : 0;
}

/**
 * Direction of a number for colouring. An exact zero is `flat`, never
 * `up` — the old `>= 0` test painted unchanged positions green.
 */
export function direction(n) {
  const v = safe(n);
  if (v > 0) return 'up';
  if (v < 0) return 'down';
  return 'flat';
}

export const dirClass = n => `is-${direction(n)}`;

/** Signed number for display: `+`, `−` (true minus), or nothing at zero. */
export function signed(n, format) {
  const v = safe(n);
  const body = format ? format(Math.abs(v)) : fmtNum(Math.abs(v), 2);
  if (v > 0) return `+${body}`;
  if (v < 0) return `−${body}`;
  return body;
}

export function signedPct(n, digits = 2) {
  const v = safe(n);
  const body = fmtPercent(Math.abs(v), digits);
  if (v > 0) return `+${body}`;
  if (v < 0) return `−${body}`;
  return body;
}

/** Sort comparator factory used by the Positions table. */
export function sortHoldings(holdings, key, dir = 'desc') {
  const get = {
    name: h => (h.name || '').toLowerCase(),
    symbol: h => (h.liveSymbol || h.symbol || h.wkn || '').toLowerCase(),
    qty: h => safe(h.qty),
    price: h => safe(h.price),
    value: h => safe(h.value),
    gainEur: h => safe(h.gainEur),
    gainPct: h => safe(h.gainPct),
    day: h => safe(h.livePct),
  }[key] || (h => safe(h.value));

  const sign = dir === 'asc' ? 1 : -1;
  return [...(holdings || [])].sort((a, b) => {
    const x = get(a), y = get(b);
    if (typeof x === 'string') return sign * x.localeCompare(y);
    return sign * (x - y);
  });
}
