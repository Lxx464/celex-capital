import { useState, useEffect, useRef, useCallback } from 'react';
import { useLang } from '../context/LangCtx';
import { TICKER_SYMBOLS, fetchBulkQuotes, setLatestEurUsd, setLatestGbpUsd } from '../lib/market';
import { fmtTkr, fmtPct } from '../lib/utils';

export default function Ticker() {
  const t = useLang();
  const [quotes, setQuotes] = useState(() =>
    TICKER_SYMBOLS.map(([, label, kind, p, pct]) => ({ label, kind, price: p, pct }))
  );
  const [status, setStatus] = useState('seed');
  const [updatedIndices, setUpdatedKeys] = useState(new Set());

  const refresh = useCallback(async () => {
    const symbols = TICKER_SYMBOLS.map(([s]) => s);
    const results = await fetchBulkQuotes(symbols);
    
    if (!results || !results.length) {
      console.warn('[Ticker] Sync failed or returned empty results.');
      // If we already have live data, don't revert to OFFLINE immediately
      setStatus(s => s === 'live' ? 'live' : 'stale');
      return;
    }

    const resultMap = {};
    results.forEach(r => { resultMap[r.symbol] = r; });

    const newUpdatedIndices = new Set();
    
    setQuotes(prev => {
      const next = TICKER_SYMBOLS.map(([sym, label, kind], i) => {
        const n = resultMap[sym];
        if (n && n.price) { 
          if (Math.abs((prev[i]?.price || 0) - n.price) > 0.00001) {
            newUpdatedIndices.add(i);
          }
          return { label, kind, price: n.price, pct: n.pct }; 
        } 
        return prev[i]; 
      });
      
      if (newUpdatedIndices.size > 0) {
        setUpdatedKeys(newUpdatedIndices);
        setTimeout(() => setUpdatedKeys(new Set()), 850);
      }
      return next;
    });

    setStatus('live');
  }, []);

  useEffect(() => {
    refresh();
    
    let intervalId;
    const startPolling = () => {
      intervalId = setInterval(refresh, 60000);
    };
    const stopPolling = () => {
      if (intervalId) clearInterval(intervalId);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) stopPolling();
      else {
        refresh();
        startPolling();
      }
    };

    startPolling();
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      stopPolling();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [refresh]);

  const statusLabel = status === 'live' ? 'ACTIVE' : status === 'stale' ? t('offline').toUpperCase() : 'INIT';
  const row = k => quotes.map((q, i) => (
    <div className={`ticker__item ${updatedIndices.has(i) ? 'data-flash' : ''}`} key={k + i}>
      <span className="ticker__label">{q.label}</span>
      <span style={{ fontWeight: 700 }}>{fmtTkr(q.price, q.kind)}</span>
      <span className={q.pct >= 0 ? 'up' : 'dn'}>
        {q.pct >= 0 ? '+' : ''}{fmtPct(q.pct)}
      </span>
    </div>
  ));

  return (
    <div className="ticker">
      <div className="ticker__head">
        <div className={`ticker__pip ticker__pip--${status}`} />
        <span>{t('market_watch')}</span>
        <span style={{ opacity: 0.5, marginLeft: 8 }}>[{statusLabel}]</span>
      </div>
      <div className="ticker__track">{row('a')}{row('b')}</div>
    </div>
  );
}
