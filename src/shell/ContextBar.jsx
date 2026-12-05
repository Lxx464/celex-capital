import { ArrowRight, Play, Search } from 'lucide-react';
import { useLang } from '../context/LangCtx';
import { useIsMobile } from '../context/BreakpointCtx';

const TITLE_KEY = {
  import: 'import_csv',
  overview: 'nav_overview',
  positions: 'nav_positions',
  history: 'nav_history',
  allocation: 'nav_allocation',
  dividends: 'nav_dividends',
  simulation: 'nav_simulation',
  news: 'nav_news',
};

/**
 * Screen title plus global, screen-independent actions. Screen-specific
 * controls (sort, range, filter) live inside each screen's own panel head,
 * so this row never changes height.
 */
export default function ContextBar({ screen, isDemo, onExitDemo, onOpenGuide, onOpenCommand }) {
  const t = useLang();
  const isMobile = useIsMobile();

  return (
    <header className="contextbar">
      <span className="contextbar__title">{t(TITLE_KEY[screen] || 'nav_overview')}</span>
      <div className="contextbar__actions">
        {onOpenCommand && (
          <button className="cx-btn cx-btn--ghost" onClick={onOpenCommand} title="Cmd+K / Ctrl+K" aria-label={t('global_search')}>
            <Search size={12} strokeWidth={2} aria-hidden="true" /> {t('ux_search')}
          </button>
        )}
        {isDemo && (
          <>
            <span className="cx-tag cx-tag--warn"><Play size={9} strokeWidth={2.5} /> DEMO</span>
            <button className="cx-btn cx-btn--ghost" onClick={onExitDemo}>{t('demo_exit')}</button>
          </>
        )}
        {!isMobile && (
          <button className="cx-btn cx-btn--ghost" onClick={onOpenGuide}>
            {t('nav_guide')} <ArrowRight size={12} strokeWidth={2} />
          </button>
        )}
      </div>
    </header>
  );
}
