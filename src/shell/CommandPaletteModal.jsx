import { useState, useMemo, useEffect, useRef } from 'react';
import { Search, Compass, PieChart, Eye, RefreshCw, Rows3, Download } from 'lucide-react';
import { Dialog } from '../ui/Overlay';
import { useLang } from '../context/LangCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { SCREENS } from '../lib/useRoute';

const LABEL_KEY = {
  overview: 'nav_overview', positions: 'nav_positions', history: 'nav_history',
  allocation: 'nav_allocation', dividends: 'nav_dividends', simulation: 'nav_simulation', news: 'nav_news',
};

export default function CommandPaletteModal({ open, onClose, onNavigate, onAction }) {
  const t = useLang();
  const { holdings } = usePortfolio();
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current && inputRef.current.focus(), 50);
    }
  }, [open]);

  const q = query.trim().toLowerCase();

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

          {screens.length === 0 && actions.length === 0 && positionMatches.length === 0 && (
            <div className="s-cmd__empty">{t('cmd_no_results')}</div>
          )}
        </div>
      </div>
    </Dialog>
  );
}
