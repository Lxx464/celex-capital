import { ArrowRight, Languages, Play, Search } from 'lucide-react';
import { useLang } from '../context/LangCtx';
import { useIsMobile } from '../context/BreakpointCtx';
import LangLink from './LangLink';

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
 * so this row never changes height. `onSwitchLang` is only passed on pages
 * whose address picks the language (start page, demo): a visitor with another
 * language finds the switch at the top.
 */
export default function ContextBar({ screen, isDemo, lang, onSwitchLang, onExitDemo, onOpenGuide, onOpenCommand }) {
  const t = useLang();
  const isMobile = useIsMobile();
  // On a phone the demo's own two items need the row: icon and "EN" instead of words.
  const tight = isMobile && isDemo;

  return (
    <header className="contextbar">
      <span className="contextbar__title">{t(TITLE_KEY[screen] || 'nav_overview')}</span>
      <div className="contextbar__actions">
        {onOpenCommand && (
          <button className="cx-btn cx-btn--ghost" onClick={onOpenCommand} title="Cmd+K / Ctrl+K" aria-label={t('global_search')}>
            <Search size={12} strokeWidth={2} aria-hidden="true" />{!tight && <> {t('ux_search')}</>}
          </button>
        )}
        {onSwitchLang && (
          <LangLink lang={lang} onSwitchLang={onSwitchLang} short={tight} className="cx-btn cx-btn--ghost">
            {!tight && <Languages size={12} strokeWidth={2} aria-hidden="true" />}
          </LangLink>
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
