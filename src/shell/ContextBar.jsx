import { useEffect, useRef } from 'react';
import { ArrowRight, Languages, Play, RefreshCw, Search } from 'lucide-react';
import { useLang } from '../context/LangCtx';
import { useIsMobile } from '../context/BreakpointCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import LangLink from './LangLink';
import { CelexMark } from './Sidebar';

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
/** Phones: the portfolio and its prices, always in reach while the full panels sit below the content. */
function QuickAccess() {
  const t = useLang();
  const { accountsState, switchAccount, refresh, status } = usePortfolio();
  const loading = status === 'loading';
  return <>
    {accountsState.accounts.length > 1 && (
      <select className="cx-input contextbar__account" aria-label={t('account_active')} value={accountsState.active} onChange={e => { try { switchAccount(e.target.value); } catch { /* the panel below names the reason */ } }}>
        {accountsState.accounts.map(a => <option key={a.id} value={a.id}>{a.name || t('account_default')}</option>)}
      </select>
    )}
    <button type="button" className={`cx-iconbtn contextbar__refresh${loading ? ' is-busy' : ''}`} aria-label={t('data_refresh')} aria-busy={loading} disabled={loading} onClick={refresh}><RefreshCw size={14} strokeWidth={2} aria-hidden="true" /></button>
  </>;
}

export default function ContextBar({ screen, isDemo, lang, onSwitchLang, onExitDemo, onOpenGuide, onOpenCommand }) {
  const t = useLang();
  const isMobile = useIsMobile();
  const bar = useRef(null);
  // The large title scrolls away with the page; from then on the bar names the
  // screen and turns to glass. Written to the DOM directly: no render per scroll.
  useEffect(() => {
    const scroller = bar.current?.closest('.app-shell__scroll');
    if (!scroller) return undefined;
    const sync = () => {
      const past = scroller.scrollTop > 44;
      if (scroller.hasAttribute('data-scrolled') !== past) scroller.toggleAttribute('data-scrolled', past);
    };
    sync();
    scroller.addEventListener('scroll', sync, { passive: true });
    return () => scroller.removeEventListener('scroll', sync);
  }, []);
  // On a phone the demo's own two items need the row: icon and "EN" instead of words.
  const tight = isMobile && isDemo;

  return (
    <header className="contextbar" ref={bar}>
      <span className="contextbar__title">{t(TITLE_KEY[screen] || 'nav_overview')}</span>
      {isMobile && !isDemo && screen !== 'import' && <QuickAccess />}
      {/* The sidebar carries the name on wide screens; phones have none. */}
      {isMobile && !isDemo && screen === 'import' && <span className="contextbar__brand"><CelexMark />Celex Tracker</span>}
      <div className="contextbar__actions">
        {/* Phones have the search beside the tab bar, in reach of the thumb. */}
        {onOpenCommand && !isMobile && (
          <button className="cx-btn cx-btn--ghost" onClick={onOpenCommand} title="Cmd+K / Ctrl+K" aria-label={t('global_search')}>
            <Search size={12} strokeWidth={2} aria-hidden="true" /> {t('ux_search')}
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
