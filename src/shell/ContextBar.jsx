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
export default function ContextBar({ screen, isDemo, onExitDemo, onOpenGuide, onOpenCommand, onNavigate }) {
  const t = useLang();
  const isMobile = useIsMobile();

  return (
    <div className="contextbar">
      <span className="contextbar__title">{t(TITLE_KEY[screen] || 'nav_overview')}</span>
      <div className="contextbar__actions">
        {!isMobile && onOpenCommand && (
          <button className="cx-btn cx-btn--ghost" onClick={onOpenCommand} title="Cmd+K / Ctrl+K">
            <Search size={12} strokeWidth={2} /> ⌘K
          </button>
        )}
        {isDemo && (
          <>
            <span className="cx-tag cx-tag--warn"><Play size={9} strokeWidth={2.5} /> DEMO</span>
            {screen !== 'overview' && onNavigate && (
              <button
                className="cx-btn cx-btn--ghost"
                onClick={() => onNavigate('overview')}
                title="Zurück zum 3D Demo Universum"
              >
                <span style={{ color: 'var(--signal)', marginRight: '3px' }}>✦</span> {t('demo_view_3d')}
              </button>
            )}
            <button className="cx-btn cx-btn--ghost" onClick={onExitDemo}>{t('demo_exit')}</button>
          </>
        )}
        {!isMobile && (
          <button className="cx-btn cx-btn--ghost" onClick={onOpenGuide}>
            {t('nav_guide')} <ArrowRight size={12} strokeWidth={2} />
          </button>
        )}
      </div>
    </div>
  );
}
