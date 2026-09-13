import { useState, useMemo, useEffect, useRef } from 'react';
import { Search, Compass, PieChart, Eye, RefreshCw, Rows3, Download, TrendingUp } from 'lucide-react';
import { Dialog } from '../ui/Overlay';
import { useLang } from '../context/LangCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { SCREENS } from '../lib/useRoute';
import { searchTickers } from '../lib/market';

const LABEL_KEY = {
  overview: 'nav_overview', positions: 'nav_positions', history: 'nav_history',
  allocation: 'nav_allocation', dividends: 'nav_dividends', simulation: 'nav_simulation', news: 'nav_news',
};

export default function CommandPaletteModal({ open, onClose, onNavigate, onAction }) {
  const t = useLang();
  const { holdings } = usePortfolio();
  const [query, setQuery] = useState('');
  const [tickerResults, setTickerResults] = useState([]);
  const [tickerLoading, setTickerLoading] = useState(false);
  const inputRef = useRef(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTickerResults([]);
      setTimeout(() => inputRef.current && inputRef.current.focus(), 50);
    }
  }, [open]);

  const q = query.trim().toLowerCase();

  useEffect(() => {
    if (!open || query.trim().length < 2) {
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
      }
    }, 300);
    return () => clearTimeout(handle);
  }, [query, open]);

  const screens = useMemo(() => {
    return SCREENS.map(id => ({ id, title: t(LABEL_KEY[id]) })).filter(s =>
      !q || s.title.toLowerCase().includes(q) || s.id.includes(q)
    );
  }, [q, t]);

  const actions = useMemo(() => {
    const list = [
      { id: 'privacy', title: t('privacy_mode'), icon: Eye, action: () => onAction('privacy') },
      { id: 'refresh', title: t('refresh'), icon: RefreshCw, action: () => onAction('refresh') },
      { id: 'density', title: t('density'), icon: Rows3, action: () => onAction('density') },
      { id: 'export', title: t('export_csv_btn'), icon: Download, action: () => onAction('export') },
    ];
    return list.filter(a => !q || a.title.toLowerCase().includes(q) || a.id.includes(q));
  }, [q, t, onAction]);

  const positionMatches = useMemo(() => {
    if (!holdings || !holdings.length || !q) return [];
    return holdings.filter(h =>
      (h.name || '').toLowerCase().includes(q) ||
      (h.isin || '').toLowerCase().includes(q) ||
      (h.wkn || '').toLowerCase().includes(q) ||
      (h.symbol || '').toLowerCase().includes(q)
    ).slice(0, 5);
  }, [holdings, q]);

  const tickerMatches = useMemo(() => {
    const ownedSymbols = new Set(positionMatches.map(h => (h.symbol || '').toUpperCase()));
    return tickerResults.filter(r => !ownedSymbols.has(r.symbol.toUpperCase())).slice(0, 5);
  }, [tickerResults, positionMatches]);

  if (!open) return null;

  return (
    <Dialog open={open} onClose={onClose} title="Command Palette">
      <div className="s-cmd">
        <div className="s-cmd__input-wrap">
          <Search size={16} className="s-cmd__search-icon" />
          <input
            ref={inputRef}
            className="cx-input s-cmd__input"
            type="search"
            placeholder={t('cmd_placeholder')}
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
        </div>

        <div className="s-cmd__results">
          {screens.length > 0 && (
            <div className="s-cmd__group">
              <span className="s-cmd__group-title">{t('cmd_screens')}</span>
              {screens.map(s => (
                <button
                  key={s.id}
                  className="s-cmd__item"
                  onClick={() => { onNavigate(s.id); onClose(); }}
                >
                  <Compass size={14} />
                  <span>{s.title}</span>
                </button>
              ))}
            </div>
          )}

          {actions.length > 0 && (
            <div className="s-cmd__group">
              <span className="s-cmd__group-title">{t('cmd_actions')}</span>
              {actions.map(a => {
                const Icon = a.icon;
                return (
                  <button
                    key={a.id}
                    className="s-cmd__item"
                    onClick={() => { a.action(); onClose(); }}
                  >
                    <Icon size={14} />
                    <span>{a.title}</span>
                  </button>
                );
              })}
            </div>
          )}

          {positionMatches.length > 0 && (
            <div className="s-cmd__group">
              <span className="s-cmd__group-title">{t('cmd_positions')}</span>
              {positionMatches.map((h, i) => (
                <button
                  key={i}
                  className="s-cmd__item"
                  onClick={() => { onNavigate('positions'); onClose(); }}
                >
                  <PieChart size={14} />
                  <span>{h.name}</span>
                  <span className="cx-tag">{h.isin || h.symbol}</span>
                </button>
              ))}
            </div>
          )}

          {tickerMatches.length > 0 && (
            <div className="s-cmd__group">
              <span className="s-cmd__group-title">{t('cmd_tickers')}</span>
              {tickerMatches.map(r => (
                <button
                  key={r.symbol}
                  className="s-cmd__item"
                  onClick={() => { onAction('searchTicker', r.symbol); onNavigate('positions'); onClose(); }}
                >
                  <TrendingUp size={14} />
                  <span>{r.name}</span>
                  <span className="cx-tag">{r.symbol}</span>
                </button>
              ))}
            </div>
          )}

          {screens.length === 0 && actions.length === 0 && positionMatches.length === 0 && tickerMatches.length === 0 && !tickerLoading && (
            <div className="s-cmd__empty">{t('cmd_no_results')}</div>
          )}
        </div>
      </div>
    </Dialog>
  );
}
