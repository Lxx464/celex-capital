import { useState, useEffect, useRef, useCallback } from 'react';
import {
  parallelMap, isinToSymbol, fetchBulkQuotes,
  setLatestEurUsd, setLatestGbpUsd, convertToEur,
} from '../lib/market';

const KEY_PRICES = 'live_prices_v1';
const KEY_UPDATED = 'live_updated_at_v1';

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
 */
export function useLivePrices(rawHoldings, refreshInterval = 60) {
  const [prices, setPrices] = useState(() => read(KEY_PRICES, {}));
  const [status, setStatus] = useState('idle');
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

  const refresh = useCallback(async () => {
    if (!rawHoldings || !rawHoldings.length) return;
    setStatus('loading');
    try {
      const symbols = await parallelMap(rawHoldings, 10, async h => {
        let sym = await isinToSymbol(h.isin);
        if (!sym && h.wkn) sym = await isinToSymbol(h.wkn);
        if (!sym && h.name) sym = await isinToSymbol(h.name);
        return sym;
      });

      const valid = [...new Set(symbols.filter(Boolean))];
      for (const fx of ['EURUSD=X', 'GBPUSD=X']) if (!valid.includes(fx)) valid.push(fx);

      const quotes = await fetchBulkQuotes(valid);
      const bySymbol = {};
      quotes.forEach(q => { bySymbol[q.symbol] = q; });

      if (bySymbol['EURUSD=X']?.price > 0) setLatestEurUsd(bySymbol['EURUSD=X'].price);
      if (bySymbol['GBPUSD=X']?.price > 0) setLatestGbpUsd(bySymbol['GBPUSD=X'].price);

      const next = {};
      const changed = new Map();
      rawHoldings.forEach((h, i) => {
        const q = symbols[i] ? bySymbol[symbols[i]] : null;
        if (!q || !q.price) return;
        const key = h.isin || h.name;
        const eurPrice = convertToEur(q.price, q.currency);
        next[key] = { price: eurPrice, pct: q.pct, currency: q.currency, symbol: q.symbol };
        const prev = lastRef.current[key]?.price;
        if (prev != null && Math.abs(prev - eurPrice) > 0.0001) {
          changed.set(key, eurPrice > prev ? 'up' : 'down');
        }
      });

      if (changed.size) {
        setUpdatedKeys(changed);
        setTimeout(() => setUpdatedKeys(new Map()), 850);
      }

      lastRef.current = next;
      setPrices(next);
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
      setStatus(prev => (Object.keys(lastRef.current).length ? 'stale' : 'error'));
    }
  }, [rawHoldings]);

  useEffect(() => {
    if (!rawHoldings || !rawHoldings.length) return;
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
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [rawHoldings, refresh, refreshInterval]);

  const reset = useCallback(() => {
    lastRef.current = {};
    setPrices({});
    setStatus('idle');
    setUpdatedAt(null);
    setUpdatedTimestamp(null);
  }, []);

  return { prices, status, updatedAt, updatedTimestamp, updatedKeys, refresh, reset };
}
