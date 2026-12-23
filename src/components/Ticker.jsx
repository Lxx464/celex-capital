import { useState, useEffect, useRef, useCallback } from 'react';
import { Pause, Play } from 'lucide-react';
import { useLang } from '../context/LangCtx';
import { TICKER_SYMBOLS, fetchBulkQuotes } from '../lib/market';
import { fmtTkr, fmtPct } from '../lib/utils';
import { flashClass } from '../lib/motion';
import { Marquee } from '../ui/shadcn/marquee';

let stopped = false;   // kept while the page is open; the settings turn the tape off for good

export default function Ticker() {
  const t = useLang();
  const [quotes, setQuotes] = useState(() =>
    TICKER_SYMBOLS.map(([, label, kind]) => ({ label, kind, price: null, pct: null }))
  );
  const [status, setStatus] = useState('seed');
  const [updatedIndices, setUpdatedKeys] = useState(() => new Map());

  const [paused, setPaused] = useState(stopped);
  const toggle = () => { stopped = !paused; setPaused(stopped); };

  const quotesRef = useRef(quotes);
  quotesRef.current = quotes;

  const refresh = useCallback(async () => {
    const symbols = TICKER_SYMBOLS.map(([s]) => s);
    const results = await fetchBulkQuotes(symbols);
    
    if (!results || !results.length) {
      console.warn('[Ticker] Sync failed or returned empty results.');
      // If we already have live data, don't revert to OFFLINE immediately
      setStatus('stale');
      return;
    }

    const resultMap = {};
    results.forEach(r => { resultMap[r.symbol] = r; });

    const prev = quotesRef.current;
    const newUpdatedIndices = new Map();
    const next = TICKER_SYMBOLS.map(([sym, label, kind], i) => {
      const n = resultMap[sym];
      if (n && n.price) { 
        // The first price is no change, so nothing flashes for it.
        const before = prev[i].price;
        if (before !== null && Math.abs(before - n.price) > 0.00001) {
          newUpdatedIndices.set(i, n.price > before ? 'up' : 'down');
        }
        return { label, kind, price: n.price, pct: n.pct }; 
      } 
      return prev[i]; 
    });
    
    quotesRef.current = next;
    setQuotes(next);

    if (newUpdatedIndices.size > 0) {
      setUpdatedKeys(newUpdatedIndices);
      setTimeout(() => setUpdatedKeys(new Map()), 850);
    }

    setStatus(TICKER_SYMBOLS.every(([sym]) => resultMap[sym]?.price > 0) ? 'live' : 'stale');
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

  const statusLabel = (status === 'live' ? t('ticker_active') : status === 'stale' ? t('offline') : t('ticker_init')).toUpperCase();
  const row = quotes.map((q, i) => (
    <div className={`ticker__item${flashClass(updatedIndices.get(i))}`} key={i}>
      <span className="ticker__label">{q.label}</span>
      <span className="ticker__price">{q.price === null ? '—' : fmtTkr(q.price, q.kind)}</span>
      {q.price !== null && <span className={q.pct > 0 ? 'is-up' : q.pct < 0 ? 'is-down' : 'is-flat'}>
        {fmtPct(q.pct)}
      </span>}
    </div>
  ));

  return (
    <div className="ticker">
      {/* The whole head is the button: moving text needs a way to stop it by touch and keyboard too. */}
      <button type="button" className="ticker__head" aria-label={`${t('market_watch')} ${statusLabel}: ${t(paused ? 'tape_play' : 'tape_pause')}`} title={t(paused ? 'tape_play' : 'tape_pause')} onClick={toggle}>
        <span className={`ticker__pip ticker__pip--${status}`} />
        <span>{t('market_watch')}</span>
        <span className="ticker__status">{statusLabel}</span>
        <span className="ticker__toggle" aria-hidden="true">{paused ? <Play size={11} strokeWidth={2.4} /> : <Pause size={11} strokeWidth={2.4} />}</span>
      </button>
      <Marquee className={`ticker__track${paused ? ' is-paused' : ''}`} repeat={3} pauseOnHover>{row}</Marquee>
    </div>
  );
}
