import { useState, useMemo, useEffect, useRef } from 'react';
import {
  Search, Compass, PieChart, Eye, RefreshCw, Rows3, Download,
  TrendingUp, ExternalLink, Settings, Keyboard, History,
  MessageSquare, HelpCircle, Coins, Newspaper, Loader2,
  Sliders, ArrowUpRight, Plus
} from 'lucide-react';
import { Dialog } from '../ui/Overlay';
import { useLang } from '../context/LangCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { SCREENS } from '../hooks/useRoute';
import { searchTickers, fetchBulkQuotes } from '../lib/market';
import { formatCurrency, formatQuote, fmtPct, safeUrl } from '../lib/utils';
import { useWorkspaceState } from '../hooks/useWorkspaceState';
import { validTransactions } from '../lib/analysis';
import { writeWorkspace } from '../lib/workspace';
import { Switch } from '@heroui/react';

const LABEL_KEY = {
  overview: 'nav_overview', positions: 'nav_positions', history: 'nav_history',
  allocation: 'nav_allocation', dividends: 'nav_dividends', simulation: 'nav_simulation', news: 'nav_news',
};

function readCachedNews() {
  try {
    const list = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith('news_v1:')) {
        const parsed = JSON.parse(sessionStorage.getItem(k) || '{}');
        if (Array.isArray(parsed.portfolioNews)) list.push(...parsed.portfolioNews);
        if (Array.isArray(parsed.trendingNews)) list.push(...parsed.trendingNews);
      }
    }
    const seen = new Set();
    return list.filter(item => {
      const id = item.url || item.title;
      if (!id || seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  } catch {
    return [];
  }
}

export default function CommandPaletteModal({ open, onClose, onNavigate, onAction }) {
  const t = useLang();
  const { holdings, isDemo } = usePortfolio();
  const [transactions] = useWorkspaceState('transactions', [], validTransactions);
  const [marketSearch, setMarketSearch] = useState(false);
  const [query, setQuery] = useState('');
  const [tickerResults, setTickerResults] = useState([]);
  const [tickerLoading, setTickerLoading] = useState(false);
  const [liveQuotes, setLiveQuotes] = useState({});
  const [activeIndex, setActiveIndex] = useState(0);

  const inputRef = useRef(null);
  const requestIdRef = useRef(0);
  const itemRefs = useRef({});

  useEffect(() => {
    if (open) {
      setQuery('');
      setTickerResults([]);
      setLiveQuotes({});
      setActiveIndex(0);
      setTimeout(() => inputRef.current && inputRef.current.focus(), 50);
    }
  }, [open]);

  const q = query.trim().toLowerCase();

  // Asynchronous global ticker search via Yahoo Finance proxy
  useEffect(() => {
    if (!open || !marketSearch || isDemo || query.trim().length < 2) {
      setTickerResults([]);
      setTickerLoading(false);
      return;
    }
    const requestId = ++requestIdRef.current;
    setTickerLoading(true);

    const handle = setTimeout(async () => {
      const results = await searchTickers(query);
      if (requestIdRef.current === requestId) {
        setTickerResults(results);
        setTickerLoading(false);

        // Fetch live quotes for the top search results in background
        const syms = (results || []).slice(0, 8).map(r => r.symbol).filter(Boolean);
        if (syms.length > 0) {
          fetchBulkQuotes(syms).then(quotes => {
            if (requestIdRef.current === requestId && quotes?.length) {
              const qMap = {};
              quotes.forEach(quote => {
                if (quote && quote.symbol) qMap[quote.symbol] = quote;
              });
              setLiveQuotes(prev => ({ ...prev, ...qMap }));
            }
          }).catch(() => {});
        }
      }
    }, 280);

    return () => { clearTimeout(handle); requestIdRef.current++; };
  }, [query, open, marketSearch, isDemo]);

  // Screens / Views
  const screens = useMemo(() => {
    return SCREENS.map(id => ({ id, title: t(LABEL_KEY[id]) })).filter(s =>
      !q || s.title.toLowerCase().includes(q) || s.id.includes(q)
    );
  }, [q, t]);

  // Actions & Settings
  const actions = useMemo(() => {
    const list = [
      { id: 'add', title: t('next_import'), icon: Plus, action: () => onAction('add') },
      { id: 'privacy', title: t('privacy_mode'), icon: Eye, action: () => onAction('privacy') },
      { id: 'refresh', title: t('refresh'), icon: RefreshCw, action: () => onAction('refresh') },
      { id: 'density', title: t('density'), icon: Rows3, action: () => onAction('density') },
      { id: 'export', title: t('export_csv_btn'), icon: Download, action: () => onAction('export') },
      { id: 'currency', title: t('currency_label'), icon: Coins, action: () => onAction('currency') },
      { id: 'settings', title: t('settings'), icon: Settings, action: () => onAction('settings') },
      { id: 'shortcuts', title: t('shortcuts_nav'), icon: Keyboard, action: () => onAction('shortcuts') },
      { id: 'changelog', title: t('changelog'), icon: History, action: () => onAction('changelog') },
      { id: 'feedback', title: t('feedback'), icon: MessageSquare, action: () => onAction('feedback') },
      { id: 'guide', title: t('guide_title'), icon: HelpCircle, action: () => onAction('guide') },
    ];
    return list.filter(a => !q || a.title.toLowerCase().includes(q) || a.id.includes(q));
  }, [q, t, onAction]);

  // Holdings in Portfolio
  const positionMatches = useMemo(() => {
    if (!holdings || !holdings.length || !q) return [];
    return holdings.filter(h =>
      (h.name || '').toLowerCase().includes(q) ||
      (h.isin || '').toLowerCase().includes(q) ||
      (h.wkn || '').toLowerCase().includes(q) ||
      (h.liveSymbol || h.symbol || '').toLowerCase().includes(q)
    ).slice(0, 6);
  }, [holdings, q]);

  // Global Tickers (from Yahoo Finance search, excluding portfolio positions)
  const tickerMatches = useMemo(() => {
    const ownedSymbols = new Set((holdings || []).map(h => (h.liveSymbol || h.symbol || '').toUpperCase()).filter(Boolean));
    const ownedIsins = new Set((holdings || []).map(h => (h.isin || '').toUpperCase()).filter(Boolean));
    return tickerResults.filter(r => {
      const sym = (r.symbol || '').toUpperCase();
      return !ownedSymbols.has(sym) && !ownedIsins.has(sym);
    }).slice(0, 8);
  }, [tickerResults, holdings]);

  // News matches
  const newsMatches = useMemo(() => {
    if (!q || q.length < 2) return [];
    const cached = readCachedNews();
    return cached.filter(n =>
      (n.title || '').toLowerCase().includes(q) ||
      (n.source || '').toLowerCase().includes(q)
    ).slice(0, 4);
  }, [q]);

  // Unified flat list for keyboard navigation
  const flatItems = useMemo(() => {
    const list = [];

    screens.forEach(s => {
      list.push({
        id: `screen-${s.id}`,
        type: 'screen',
        title: s.title,
        select: () => { onNavigate(s.id); onClose(); }
      });
    });

    actions.forEach(a => {
      list.push({
        id: `action-${a.id}`,
        type: 'action',
        title: a.title,
        select: () => { onClose(); a.action(); }
      });
    });

    positionMatches.forEach((h, idx) => {
      list.push({
        id: `pos-${h.isin || h.symbol || idx}`,
        type: 'position',
        title: h.name,
        select: () => {
          onAction('searchTicker', h.isin || h.name || h.symbol);
          onNavigate('positions');
          onClose();
        }
      });
    });

    tickerMatches.forEach(r => {
      list.push({
        id: `ticker-${r.symbol}`,
        type: 'ticker',
        title: r.name,
        select: () => {
          window.open(`https://finance.yahoo.com/quote/${encodeURIComponent(r.symbol)}`, '_blank', 'noopener,noreferrer');
          onClose();
        }
      });
    });

    newsMatches.forEach(n => {
      list.push({
        id: `news-${n.url || n.title}`,
        type: 'news',
        title: n.title,
        select: () => {
          if (safeUrl(n.url)) window.open(n.url, '_blank', 'noopener,noreferrer');
          onClose();
        }
      });
    });

    const local = [];
    if (q) {
      ['journal', 'transactions', 'analysis', 'planning', 'backup'].forEach(view => {
        const title = t('workspace_' + view);
        if (title.toLowerCase().includes(q) || view.includes(q)) local.push({ id: 'view-' + view, title, select: () => { writeWorkspace(isDemo ? 'demo' : 'personal', 'history.view', view); onNavigate('history'); onClose(); } });
      });
      transactions.filter(row => [row.id, row.date, row.isin, t('tx_' + row.type)].some(value => String(value).toLowerCase().includes(q))).slice(0, 12).forEach(row => {
        local.push({ id: 'tx-' + row.id, title: row.date + ' · ' + t('tx_' + row.type) + ' · ' + (row.isin || row.id), select: () => { writeWorkspace(isDemo ? 'demo' : 'personal', 'history.view', 'transactions'); writeWorkspace(isDemo ? 'demo' : 'personal', 'transactions.search', row.id); onNavigate('history'); onClose(); } });
      });
      ['lang_label', 'auto_refresh', 'data_cache', 'ticker_bar', 'default_sort'].forEach(key => {
        const title = t(key);
        if (title.toLowerCase().includes(q)) local.push({ id: 'setting-' + key, title: t('settings') + ' · ' + title, select: () => { onClose(); onAction('settings'); } });
      });
    }
    return [...local.map(item => ({ ...item, type: 'local' })), ...list];
  }, [screens, actions, positionMatches, tickerMatches, newsMatches, onNavigate, onAction, onClose, q, transactions, isDemo, t]);

  // Keep active index in bounds and reset when result set changes
  useEffect(() => {
    setActiveIndex(0);
  }, [query, screens.length, actions.length, positionMatches.length, tickerMatches.length, newsMatches.length]);

  // Scroll active item into view
  useEffect(() => {
    const activeItem = flatItems[activeIndex];
    if (activeItem && itemRefs.current[activeItem.id]) {
      itemRefs.current[activeItem.id].scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, flatItems]);

  const handleKeyDown = e => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex(i => (flatItems.length ? (i + 1) % flatItems.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(i => (flatItems.length ? (i - 1 + flatItems.length) % flatItems.length : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (flatItems[activeIndex]) {
        flatItems[activeIndex].select();
      }
    }
  };

  // Closed: no list to build, but the dialog stays to play its exit.
  if (!open) return <Dialog open={false} onClose={onClose} title={t('global_search')} />;

  return (
    <Dialog open={open} onClose={onClose} title={t('global_search')}>
      <div className="s-cmd">
        <div className="s-cmd__input-wrap">
          <Search size={16} className="s-cmd__search-icon" />
          <input
            ref={inputRef}
            className="cx-input s-cmd__input"
            type="search"
            aria-label={t('global_search')}
            aria-describedby="search-help"
            placeholder={t('cmd_placeholder')}
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
          />
        </div>
        <p id="search-help" className="workspace-note">{t('search_help')}</p>
        <span className="sr-only" role="status" aria-live="polite">{flatItems[activeIndex]?.title || t('cmd_no_results')}</span>
        {!isDemo && <div className="workspace-toolbar"><span>{t('search_market')}</span><Switch aria-label={t('search_market')} isSelected={marketSearch} onChange={setMarketSearch}><Switch.Content><Switch.Control><Switch.Thumb /></Switch.Control></Switch.Content></Switch></div>}

        <div className="s-cmd__results" data-lenis-prevent>
          {flatItems.filter(item => item.type === 'local').map(item => <button key={item.id} ref={el => { itemRefs.current[item.id] = el; }} className={`s-cmd__item${flatItems[activeIndex]?.id === item.id ? ' s-cmd__item--active' : ''}`} onClick={item.select} onMouseEnter={() => setActiveIndex(flatItems.findIndex(x => x.id === item.id))}>{item.title}</button>)}
          {screens.length > 0 && (
            <div className="s-cmd__group">
              <div className="s-cmd__group-header">
                <span className="s-cmd__group-title">{t('cmd_screens')}</span>
                <span className="s-cmd__group-count">{screens.length}</span>
              </div>
              {screens.map(s => {
                const itemId = `screen-${s.id}`;
                const isActive = flatItems[activeIndex]?.id === itemId;
                return (
                  <button
                    key={s.id}
                    ref={el => { itemRefs.current[itemId] = el; }}
                    className={`s-cmd__item ${isActive ? 's-cmd__item--active' : ''}`}
                    onClick={() => { onNavigate(s.id); onClose(); }}
                    onMouseEnter={() => {
                      const idx = flatItems.findIndex(x => x.id === itemId);
                      if (idx >= 0) setActiveIndex(idx);
                    }}
                  >
                    <div className="s-cmd__item-main">
                      <div className="s-cmd__item-icon"><Compass size={15} /></div>
                      <div className="s-cmd__item-texts">
                        <span className="s-cmd__item-title">{s.title}</span>
                      </div>
                    </div>
                    <div className="s-cmd__item-right">
                      <span className="cx-tag" aria-hidden="true">↵</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {actions.length > 0 && (
            <div className="s-cmd__group">
              <div className="s-cmd__group-header">
                <span className="s-cmd__group-title">{t('cmd_actions')}</span>
                <span className="s-cmd__group-count">{actions.length}</span>
              </div>
              {actions.map(a => {
                const Icon = a.icon;
                const itemId = `action-${a.id}`;
                const isActive = flatItems[activeIndex]?.id === itemId;
                return (
                  <button
                    key={a.id}
                    ref={el => { itemRefs.current[itemId] = el; }}
                    className={`s-cmd__item ${isActive ? 's-cmd__item--active' : ''}`}
                    onClick={() => { onClose(); a.action(); }}
                    onMouseEnter={() => {
                      const idx = flatItems.findIndex(x => x.id === itemId);
                      if (idx >= 0) setActiveIndex(idx);
                    }}
                  >
                    <div className="s-cmd__item-main">
                      <div className="s-cmd__item-icon"><Icon size={15} /></div>
                      <div className="s-cmd__item-texts">
                        <span className="s-cmd__item-title">{a.title}</span>
                      </div>
                    </div>
                    <div className="s-cmd__item-right">
                      <span className="cx-tag" aria-hidden="true">↵</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {positionMatches.length > 0 && (
            <div className="s-cmd__group">
              <div className="s-cmd__group-header">
                <span className="s-cmd__group-title">{t('cmd_positions')}</span>
                <span className="s-cmd__group-count">{positionMatches.length}</span>
              </div>
              {positionMatches.map((h, i) => {
                const itemId = `pos-${h.isin || h.symbol || i}`;
                const isActive = flatItems[activeIndex]?.id === itemId;
                return (
                  <button
                    key={itemId}
                    ref={el => { itemRefs.current[itemId] = el; }}
                    className={`s-cmd__item ${isActive ? 's-cmd__item--active' : ''}`}
                    onClick={() => {
                      onAction('searchTicker', h.isin || h.name || h.symbol);
                      onNavigate('positions');
                      onClose();
                    }}
                    onMouseEnter={() => {
                      const idx = flatItems.findIndex(x => x.id === itemId);
                      if (idx >= 0) setActiveIndex(idx);
                    }}
                  >
                    <div className="s-cmd__item-main">
                      <div className="s-cmd__item-icon"><PieChart size={15} /></div>
                      <div className="s-cmd__item-texts">
                        <span className="s-cmd__item-title">{h.name}</span>
                        <span className="s-cmd__item-sub">{h.isin || h.symbol || h.wkn}</span>
                      </div>
                    </div>
                    <div className="s-cmd__item-right">
                      {h.value != null && (
                        <span className="s-cmd__quote-val">
                          <span><span data-private>{formatCurrency(h.value)}</span></span>
                        </span>
                      )}
                      <span className="cx-tag cx-tag--tint">{t('cmd_in_portfolio')}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {tickerMatches.length > 0 && (
            <div className="s-cmd__group">
              <div className="s-cmd__group-header">
                <span className="s-cmd__group-title">{t('cmd_tickers')}</span>
                <span className="s-cmd__group-count">{tickerMatches.length}</span>
              </div>
              {tickerMatches.map(r => {
                const itemId = `ticker-${r.symbol}`;
                const isActive = flatItems[activeIndex]?.id === itemId;
                const quote = liveQuotes[r.symbol];
                return (
                  <button
                    key={r.symbol}
                    ref={el => { itemRefs.current[itemId] = el; }}
                    className={`s-cmd__item ${isActive ? 's-cmd__item--active' : ''}`}
                    onClick={() => {
                      window.open(`https://finance.yahoo.com/quote/${encodeURIComponent(r.symbol)}`, '_blank', 'noopener,noreferrer');
                      onClose();
                    }}
                    onMouseEnter={() => {
                      const idx = flatItems.findIndex(x => x.id === itemId);
                      if (idx >= 0) setActiveIndex(idx);
                    }}
                  >
                    <div className="s-cmd__item-main">
                      <div className="s-cmd__item-icon"><TrendingUp size={15} /></div>
                      <div className="s-cmd__item-texts">
                        <span className="s-cmd__item-title">{r.name}</span>
                        <span className="s-cmd__item-sub">
                          {r.exchange ? `${r.exchange} · ` : ''}{r.typeDisp || r.quoteType || 'Market'}
                        </span>
                      </div>
                    </div>
                    <div className="s-cmd__item-right">
                      {quote && quote.price != null && (
                        <div className="s-cmd__quote-val">
                          <span><span data-private>{formatQuote(quote.price, quote.currency)}</span></span>
                        </div>
                      )}
                      {quote && quote.pct != null && (
                        <span className={`s-cmd__quote-pct ${quote.pct >= 0 ? 's-cmd__quote-pct--up' : 's-cmd__quote-pct--down'}`}>
                          <span><span data-private>{fmtPct(quote.pct)}</span></span>
                        </span>
                      )}
                      <span className="cx-tag">{r.symbol}</span>
                      <span className="s-cmd__ext-badge">
                        <ExternalLink size={12} />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {tickerLoading && (
            <div className="s-cmd__loading">
              <Loader2 size={14} className="s-cmd__spinner" />
              <span>{t('cmd_loading')}</span>
            </div>
          )}

          {newsMatches.length > 0 && (
            <div className="s-cmd__group">
              <div className="s-cmd__group-header">
                <span className="s-cmd__group-title">{t('cmd_news')}</span>
                <span className="s-cmd__group-count">{newsMatches.length}</span>
              </div>
              {newsMatches.map(n => {
                const itemId = `news-${n.url || n.title}`;
                const isActive = flatItems[activeIndex]?.id === itemId;
                return (
                  <button
                    key={itemId}
                    ref={el => { itemRefs.current[itemId] = el; }}
                    className={`s-cmd__item ${isActive ? 's-cmd__item--active' : ''}`}
                    onClick={() => {
                      if (safeUrl(n.url)) window.open(n.url, '_blank', 'noopener,noreferrer');
                      onClose();
                    }}
                    onMouseEnter={() => {
                      const idx = flatItems.findIndex(x => x.id === itemId);
                      if (idx >= 0) setActiveIndex(idx);
                    }}
                  >
                    <div className="s-cmd__item-main">
                      <div className="s-cmd__item-icon"><Newspaper size={15} /></div>
                      <div className="s-cmd__item-texts">
                        <span className="s-cmd__item-title">{n.title}</span>
                        {n.source && <span className="s-cmd__item-sub">{n.source}</span>}
                      </div>
                    </div>
                    <div className="s-cmd__item-right">
                      <ExternalLink size={12} />
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {flatItems.length === 0 && !tickerLoading && (
            <div className="s-cmd__empty">{t('cmd_no_results')}</div>
          )}
        </div>

        <div className="s-cmd__footer">
          <span>{t('cmd_footer_hints')}</span>
        </div>
      </div>
    </Dialog>
  );
}
