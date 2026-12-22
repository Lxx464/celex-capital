import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  parallelMap, symbolOf, fetchBulkQuotes, convertToEur, dayChangeInEur,
} from '../lib/market';

const KEY_PRICES = 'live_prices_v1';
const KEY_UPDATED = 'live_updated_at_v1';
const EMPTY_PRICES = {};
const EMPTY_KEYS = new Map();
const NONE = [];
const keyOf = h => h.isin || h.name;

const read = (key, fallback) => {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch { return fallback; }
};

/**
 * Live quote polling, extracted from PortfolioTab. It lives outside the
 * view so every screen — and the persistent KPI bar — reads the same
 * prices from one poller instead of one tab owning them.
 *
 * `others` are the positions of the accounts that are not open. Their prices
 * come along in the same request, so the total over all accounts compares like
 * with like. `status` and `updatedAt` speak of the open account only.
 */
export function useLivePrices(rawHoldings, refreshInterval = 60, isDemo = false, others = NONE) {
  const [prices, setPrices] = useState(() => read(KEY_PRICES, {}));
  const [status, setStatus] = useState('idle');
  // How the last refresh ended. Messages follow this one: `status` turns to
  // 'loading' every minute, and a warning that leaves for that second and
  // comes back moves the whole page up and down.
  const [settledStatus, setSettledStatus] = useState(status);
  if (status !== 'loading' && status !== settledStatus) setSettledStatus(status);
  const [updatedAt, setUpdatedAt] = useState(() => {
    try { return localStorage.getItem(KEY_UPDATED) || null; } catch { return null; }
  });
  const [updatedTimestamp, setUpdatedTimestamp] = useState(() => {
    try { const ts = localStorage.getItem('live_updated_ts_v1'); return ts ? Number(ts) : null; } catch { return null; }
  });
  // key → 'up' | 'down'. A Map keeps `.has()` / `.size` for existing
  // callers and adds the direction the flash needs.
  const [updatedKeys, setUpdatedKeys] = useState(() => new Map());
  const lastRef = useRef(prices);
  const generation = useRef(0);

  // A failed or impossible request keeps every known price (no gaps) but
  // marks it stale, so each badge says the quote could not be checked
  // instead of passing an old price off as current.
  const keepAsStale = useCallback((fallback, holdings) => {
    const known = Object.keys(lastRef.current);
    if (!holdings.some(h => lastRef.current[keyOf(h)])) { setStatus(fallback); return; }
    if (known.some(k => !lastRef.current[k].stale)) {
      const next = Object.fromEntries(known.map(k => [k, { ...lastRef.current[k], stale: true }]));
      lastRef.current = next;
      setPrices(next);
      try { localStorage.setItem(KEY_PRICES, JSON.stringify(next)); } catch {}
    }
    setStatus('stale');
  }, []);

  const refresh = useCallback(async () => {
    if (isDemo || !rawHoldings || !rawHoldings.length) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      keepAsStale('offline', rawHoldings);
      return;
    }
    const request = ++generation.current;
    setStatus('loading');
    try {
      const open = new Set(rawHoldings.map(keyOf));
      const list = [...rawHoldings, ...others.filter(h => !open.has(keyOf(h)))];
      const symbols = await parallelMap(list, 10, symbolOf);

      const valid = [...new Set(symbols.filter(Boolean))];
      for (const fx of ['EURUSD=X', 'GBPUSD=X']) if (!valid.includes(fx)) valid.push(fx);

      const quotes = await fetchBulkQuotes(valid);
      if (request !== generation.current) return;
      const bySymbol = {};
      quotes.forEach(q => { bySymbol[q.symbol] = q; });

      const next = {};
      let received = 0;
      list.forEach((h, i) => {
        const key = keyOf(h), last = lastRef.current[key];
        // A price from another symbol than today's belonged to another
        // security. Without it the holding falls back to its imported price.
        if (last && symbols[i] && (!last.symbol || last.symbol === symbols[i])) next[key] = { ...last, stale: true };
      });
      const changed = new Map();
      list.forEach((h, i) => {
        const q = symbols[i] ? bySymbol[symbols[i]] : null;
        if (!q || !Number.isFinite(q.price) || q.price <= 0) return;
        // A fresh foreign quote without fresh conversion rates is not a
        // reliable EUR valuation. Preserve the prior price or CSV snapshot.
        const eurFx = bySymbol['EURUSD=X']?.price;
        const gbpFx = bySymbol['GBPUSD=X']?.price;
        if (['USD', 'GBP', 'GBp', 'GBX'].includes(q.currency) && !(Number.isFinite(eurFx) && eurFx > 0)) return;
        if (['GBP', 'GBp', 'GBX'].includes(q.currency) && !(Number.isFinite(gbpFx) && gbpFx > 0)) return;
        const key = keyOf(h);
        const eurPrice = convertToEur(q.price, q.currency);
        if (!Number.isFinite(eurPrice) || eurPrice <= 0) return;
        if (i < rawHoldings.length) received++;
        next[key] = { price: eurPrice, nativePrice: q.price, fxRate: eurPrice / q.price, pct: dayChangeInEur(q), currency: q.currency, symbol: q.symbol, kind: q.kind, fetchedAt: Date.now(), marketAt: q.marketAt, stale: false };
        const prev = lastRef.current[key]?.price;
        if (prev != null && Math.abs(prev - eurPrice) > 0.0001) {
          changed.set(key, eurPrice > prev ? 'up' : 'down');
        }
      });

      if (!received) {
        lastRef.current = next;
        setPrices(next);
        try { localStorage.setItem(KEY_PRICES, JSON.stringify(next)); } catch {}
        setStatus(rawHoldings.some(h => next[keyOf(h)]) ? 'stale' : 'error');
        return;
      }

      if (changed.size) {
        setUpdatedKeys(changed);
        setTimeout(() => setUpdatedKeys(new Map()), 850);
      }

      lastRef.current = next;
      setPrices(next);
      try { localStorage.setItem(KEY_PRICES, JSON.stringify(next)); } catch {}
      if (received < rawHoldings.length) {
        setStatus('stale');
        return;
      }
      const now = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
      const nowTs = Date.now();
      setUpdatedAt(now);
      setUpdatedTimestamp(nowTs);
      setStatus('ok');
      try {
        localStorage.setItem(KEY_PRICES, JSON.stringify(next));
        localStorage.setItem(KEY_UPDATED, now);
        localStorage.setItem('live_updated_ts_v1', String(nowTs));
      } catch {}
    } catch {
      if (request === generation.current) keepAsStale('error', rawHoldings);
    }
  }, [rawHoldings, others, isDemo, keepAsStale]);

  useEffect(() => {
    if (isDemo || !rawHoldings || !rawHoldings.length) return;
    refresh();

    let id;
    const start = () => {
      const sec = refreshInterval === undefined ? 60 : refreshInterval;
      if (sec > 0) id = setInterval(refresh, sec * 1000);
    };
    const stop = () => { if (id) clearInterval(id); };
    const onVisibility = () => {
      if (document.hidden) stop();
      else { refresh(); start(); }
    };

    start();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      generation.current++;
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [rawHoldings, refresh, refreshInterval, isDemo]);

  // Another account keeps the prices already known: they belong to the security, not to the account.
  const reset = useCallback((keepPrices = false) => {
    generation.current++;
    if (keepPrices !== true) { lastRef.current = {}; setPrices({}); }
    setStatus('idle');
    setUpdatedAt(null);
    setUpdatedTimestamp(null);
  }, []);

  // One object until something in it changes, so readers of the context keep still.
  return useMemo(() => (isDemo
    ? { prices: EMPTY_PRICES, status: 'idle', settledStatus: 'idle', updatedAt: null, updatedTimestamp: null, updatedKeys: EMPTY_KEYS, refresh, reset }
    : { prices, status, settledStatus, updatedAt, updatedTimestamp, updatedKeys, refresh, reset }
  ), [isDemo, prices, status, settledStatus, updatedAt, updatedTimestamp, updatedKeys, refresh, reset]);
}
