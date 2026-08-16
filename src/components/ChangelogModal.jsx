import { useState, useMemo, useContext } from 'react';
import { Dialog } from '../ui/Overlay';
import { useLang, LangCtx } from '../context/LangCtx';
import { CHANGELOG, APP_VERSION } from '../lib/changelog';
import { Sparkles, ChevronDown, ChevronUp } from 'lucide-react';

export default function ChangelogModal({ open, onClose }) {
  const t = useLang();
  const lang = useContext(LangCtx);
  const [search, setSearch] = useState('');
  const [showAll, setShowAll] = useState(false);

  const activeLang = CHANGELOG.some(e => e.changes[lang]) ? lang : 'de';
  const q = search.trim().toLowerCase();

  const filtered = useMemo(() => {
    return CHANGELOG.map(entry => {
      const lines = entry.changes[activeLang] || entry.changes.de || entry.changes.en || [];
      if (!q) return { ...entry, lines };
      const matchingLines = lines.filter(l => l.toLowerCase().includes(q));
      const matchVersion = entry.version.toLowerCase().includes(q) || entry.date.includes(q);
      if (matchVersion || matchingLines.length) {
        return { ...entry, lines: matchVersion ? lines : matchingLines };
      }
      return null;
    }).filter(Boolean);
  }, [activeLang, q]);

  const visibleEntries = useMemo(() => {
    if (showAll || q) return filtered;
    return filtered.slice(0, 6);
  }, [filtered, showAll, q]);

  const hasMore = filtered.length > 6 && !showAll && !q;

  return (
    <Dialog open={open} onClose={onClose} title={t('changelog')}>
      <div className="cl-wrap">
        <div className="cl-hero">
          <div className="cl-hero__badge">
            <span className="cl-hero__pulse" />
            <span>CELEX v{APP_VERSION}</span>
          </div>
          <span className="u-ink-3" style={{ fontSize: 'var(--text-micro)' }}>
            {filtered.length} Release-Updates
          </span>
        </div>

        <div className="u-row cl-search" style={{ gap: '8px' }}>
          <input
            className="cx-input"
            style={{ width: '100%' }}
            type="search"
            placeholder={activeLang === 'de' ? 'Changelog durchsuchen…' : 'Search changelog…'}
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <div className="cl-timeline">
          {visibleEntries.map((entry, idx) => {
            const isLatest = idx === 0 && !q;
            return (
              <div key={entry.version} className={`cl-item${isLatest ? ' cl-item--latest' : ''}`}>
                <span className="cl-item__node" />
                <div className="cl-card">
                  <header className="cl-card__head">
                    <div className="cl-card__version">
                      <span className={`cx-tag${isLatest ? ' cx-tag--primary' : ''}`}>
                        {entry.version}
                      </span>
                      {isLatest && (
                        <span className="cx-tag" style={{ background: 'var(--signal)', color: 'var(--ink-4)', fontWeight: 'bold' }}>
                          Neueste
                        </span>
                      )}
                    </div>
                    <span className="cl-card__date">{entry.date}</span>
                  </header>
                  <ul className="cl-card__list">
                    {entry.lines.map((line, j) => (
                      <li key={j} className="cl-card__li">
                        <Sparkles size={13} className="cl-card__bullet" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>

        {hasMore && (
          <button
            className="cx-btn cl-archive-btn"
            onClick={() => setShowAll(true)}
          >
            <ChevronDown size={14} />
            {activeLang === 'de'
              ? `Ältere Versionen anzeigen (${filtered.length - 6} weitere)`
              : `Show older releases (${filtered.length - 6} more)`}
          </button>
        )}

        {showAll && !q && (
          <button
            className="cx-btn cl-archive-btn"
            onClick={() => setShowAll(false)}
          >
            <ChevronUp size={14} />
            {activeLang === 'de' ? 'Weniger anzeigen' : 'Show less'}
          </button>
        )}
      </div>
    </Dialog>
  );
}
