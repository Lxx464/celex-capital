import { useMemo, useRef, useEffect } from 'react';
import { ArrowUp, BookOpen, Eye, EyeOff, HardDrive, Play } from 'lucide-react';
import { useLang } from '../context/LangCtx';
import { usePrivacy } from '../context/PrivacyCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { useWorkspaceState } from '../hooks/useWorkspaceState';
import { CelexMark } from './Sidebar';
import { APP_VERSION } from '../data/version';
import { scrollToTarget } from '../lib/smoothScroll';
import { csvHelpFor, guideLink, pageLink } from '../lib/langPath';
import LangLink from './LangLink';
import GuideLink from './GuideLink';
import BrandLine from '../ui/BrandLine';
import { REPO_URL } from '../components/landing/githubMark';

export default function Footer({
  currentScreen,
  hasData,
  onNavigate,
  onOpenLegal,
  onOpenGuide,
  onOpenSettings,
  onOpenChangelog,
  onOpenFeedback,
  onOpenShortcuts,
  onOpenCommand,
  onLoadDemo,
  lang,
  onSwitchLang,
}) {
  const t = useLang();
  const { isPrivacyMode, setPrivacyMode } = usePrivacy();
  const { metrics, syncedAt, isDemo } = usePortfolio();
  const [resourcesOpen, setResourcesOpen] = useWorkspaceState('footer.resources', false, value => typeof value === 'boolean');

  // What the browser holds for this app, in bytes. Recomputed when the
  // portfolio changes; localStorage is the only store the app writes.
  const storageKb = useMemo(() => {
    try {
      let bytes = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        bytes += new Blob([k, localStorage.getItem(k) || '']).size;
      }
      return Math.max(1, Math.round(bytes / 1024));
    } catch { return 0; }
  }, [metrics.count, syncedAt]);

  const footerRef = useRef(null);
  const heroRef = useRef(null);

  useEffect(() => {
    const updateTeaserHeight = () => {
      if (!footerRef.current || !heroRef.current) return;
      const fRect = footerRef.current.getBoundingClientRect();
      const hRect = heroRef.current.getBoundingClientRect();
      const teaserH = Math.round(hRect.bottom - fRect.top);
      if (teaserH > 50) {
        document.documentElement.style.setProperty('--footer-teaser-h', `${teaserH}px`);
      }
    };

    updateTeaserHeight();

    let ro;
    if (typeof ResizeObserver !== 'undefined' && heroRef.current) {
      ro = new ResizeObserver(updateTeaserHeight);
      ro.observe(heroRef.current);
    }
    window.addEventListener('resize', updateTeaserHeight);

    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', updateTeaserHeight);
    };
  }, []);

  const scrollToTop = () => {
    scrollToTarget(0);
  };

  const handleProductNav = (screenId) => {
    if (!hasData) {
      onLoadDemo?.(screenId);
    } else {
      onNavigate?.(screenId);
    }
    scrollToTop();
  };

  const handleDemoClick = () => {
    onLoadDemo?.('overview');
    scrollToTop();
  };

  const productScreens = useMemo(() => [
    { id: 'overview', label: t('nav_overview') },
    { id: 'positions', label: t('nav_positions') },
    { id: 'history', label: t('nav_history') },
    { id: 'allocation', label: t('nav_allocation') },
    { id: 'dividends', label: t('nav_dividends') },
    { id: 'simulation', label: t('nav_simulation') },
    { id: 'news', label: t('nav_news') },
  ], [t]);

  const brokerList = useMemo(() => [
    { id: 'tr', name: 'Trade Republic' },
    { id: 'scalable', name: 'Scalable Capital' },
    { id: 'smartbroker', name: 'SMARTBROKER+' },
    { id: 'ing', name: 'ING DiBa' },
    { id: 'comdirect', name: 'Comdirect' },
    { id: 'consorsbank', name: 'Consorsbank' },
    { id: 'flatex', name: 'Flatex' },
    { id: 'ibkr', name: 'Interactive Brokers' },
    { id: 'robinhood', name: 'Robinhood & Schwab' },
  ], []);

  const currentYear = new Date().getFullYear();

  return (
    <footer ref={footerRef} className={`cx-footer${hasData ? ' cx-footer--terminal' : ''}`} role="contentinfo" aria-label="Footer">
      <div className="cx-footer__inner">

        {/* Closing statement: headline left, next step right (start page).
            With a portfolio only the guide button stays (terminal.css). */}
        <div ref={heroRef} className="cx-footer__hero">
          <h2 className="cx-footer__hero-title">
            {t('footer_tagline_title')} <em>{t('footer_tagline_title_em')}</em>
          </h2>
          <div className="cx-footer__hero-side">
            <p className="cx-footer__hero-desc">{t('footer_tagline_desc')}</p>
            <div className="cx-footer__hero-actions">
              <button type="button" className="cx-btn cx-btn--primary cx-footer__cta-btn" onClick={handleDemoClick}>
                <Play size={14} strokeWidth={2} />
                <span>{t('demo_load')}</span>
              </button>
              <button type="button" className="cx-btn cx-footer__guide-btn" onClick={() => onOpenGuide?.()}>
                <BookOpen size={14} strokeWidth={2} />
                <span>{t('footer_cta_guide')}</span>
              </button>
            </div>
            <p className="cx-footer__facts">
              <span>{t('footer_badge_quotes')}</span>
              <button type="button" onClick={() => onOpenLegal?.('privacy')}>{t('footer_badge_gdpr')}</button>
            </p>
          </div>
        </div>

        <details className="cx-footer__resources" open={!hasData || resourcesOpen} onToggle={e => { if (hasData) setResourcesOpen(e.currentTarget.open); }}>
          {/* Always render a summary: without one the browser injects its own
              "Details" label above the columns on the landing page. */}
          {hasData ? <summary>{t('workspace_resources')}</summary> : <summary hidden />}
          {hasData && <p className="workspace-note">{t('workspace_saved')}</p>}
          <div className="cx-footer__grid">
            <div className="cx-footer__col">
              <h3 className="cx-footer__col-title">{t('footer_col_product')}</h3>
              <ul className="cx-footer__list">
                {productScreens.map(screen => (
                  <li key={screen.id}>
                    <button
                      type="button"
                      className={`cx-footer__link ${currentScreen === screen.id ? 'cx-footer__link--active' : ''}`}
                      onClick={() => handleProductNav(screen.id)}
                    >
                      {screen.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="cx-footer__col">
              <h3 className="cx-footer__col-title">{t('footer_col_resources')}</h3>
              <ul className="cx-footer__list">
                {/* On the start page both are the buttons right above. */}
                {hasData && (
                  <>
                    <li>
                      <button type="button" className="cx-footer__link" onClick={handleDemoClick}>
                        {t('demo_load')}
                      </button>
                    </li>
                    <li>
                      <button type="button" className="cx-footer__link" onClick={() => onOpenGuide?.()}>
                        {t('guide_title')}
                      </button>
                    </li>
                  </>
                )}
                <li>
                  <a className="cx-footer__link" {...csvHelpFor(lang)}>{t('csv_help_link')}</a>
                </li>
                <li>
                  <a className="cx-footer__link" {...pageLink('calculators', lang)}>{t('footer_calculators')}</a>
                </li>
                <li>
                  <a className="cx-footer__link" {...pageLink('depots', lang)}>{t('footer_sample_depots')}</a>
                </li>
                <li>
                  <button type="button" className="cx-footer__link" onClick={() => onOpenSettings?.()}>
                    {t('settings')}
                  </button>
                </li>
                <li>
                  <button type="button" className="cx-footer__link" onClick={() => onOpenCommand?.()}>
                    {t('footer_open_command')}
                  </button>
                </li>
                <li>
                  <button type="button" className="cx-footer__link" onClick={() => onOpenShortcuts?.()}>
                    {t('shortcuts')}
                  </button>
                </li>
                <li>
                  <button type="button" className="cx-footer__link" onClick={() => onOpenChangelog?.()}>
                    Changelog
                  </button>
                </li>
                <li>
                  <a className="cx-footer__link" href={REPO_URL} target="_blank" rel="noopener noreferrer">
                    {t('proof_oss')} {t('proof_oss_where')}
                    <span className="sr-only"> {t('opens_new_tab')}</span>
                  </a>
                </li>
                <li>
                  <button type="button" className="cx-footer__link" onClick={() => onOpenFeedback?.()}>
                    {t('feedback')}
                  </button>
                </li>
              </ul>
            </div>

            <div className="cx-footer__col cx-footer__col--wide">
              <h3 className="cx-footer__col-title">{t('footer_col_brokers')}</h3>
              <ul className="cx-footer__list cx-footer__list--split">
                {brokerList.map(b => (
                  <li key={b.id}>
                    <GuideLink id={b.id} lang={lang} onOpenGuide={onOpenGuide} className="cx-footer__link">{b.name}</GuideLink>
                  </li>
                ))}
                <li>
                  <a className="cx-footer__link cx-footer__link--all" {...guideLink('all', lang)}>{t('guides_all_link')}</a>
                </li>
              </ul>
            </div>

            {/* The legal pages are linked once, in the bottom row. */}
            <div className="cx-footer__col cx-footer__col--wide">
              <h3 className="cx-footer__col-title">{t('footer_col_legal')}</h3>
              <ul className="cx-footer__list">
                <li>
                  <button
                    type="button"
                    className="cx-footer__link cx-footer__link--toggle"
                    aria-pressed={isPrivacyMode}
                    onClick={() => setPrivacyMode(!isPrivacyMode)}
                  >
                    <span className="cx-footer__link-flex">
                      {isPrivacyMode ? <EyeOff size={14} strokeWidth={2} /> : <Eye size={14} strokeWidth={2} />}
                      {t('privacy_mode')}
                    </span>
                    <span className={`cx-footer__state${isPrivacyMode ? ' cx-footer__state--on' : ''}`}>
                      {isPrivacyMode ? 'ON' : 'OFF'}
                    </span>
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className="cx-footer__link cx-footer__link--toggle"
                    onClick={() => onOpenSettings?.('data')}
                    title={t('footer_local_storage_hint')}
                  >
                    <span className="cx-footer__link-flex">
                      <HardDrive size={14} strokeWidth={2} />
                      {t('footer_local_storage')}
                    </span>
                    <span className="cx-footer__state num" data-private>
                      {isDemo ? 'DEMO · ' : metrics.count > 0 && `${metrics.count} ${t('positions_lbl')} · `}{storageKb} KB
                    </span>
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </details>

        <div>
          {!hasData && <BrandLine />}
          <div className="cx-footer__bottom">
            <button
              type="button"
              className="cx-footer__brand-area"
              onClick={() => { onNavigate?.('overview'); scrollToTop(); }}
            >
              <CelexMark size={18} />
              <span>© {currentYear} Celex Strategy</span>
            </button>

            <div className="cx-footer__bottom-nav">
              <LangLink lang={lang} className="cx-footer__meta-btn" onSwitchLang={onSwitchLang && (to => { onSwitchLang(to); scrollToTop(); })} />
              <a
                href="/datenschutz"
                className="cx-footer__meta-btn"
                onClick={e => { e.preventDefault(); onOpenLegal?.('privacy'); }}
              >
                {t('privacy_policy')}
              </a>
              <a
                href="/terms"
                className="cx-footer__meta-btn"
                onClick={e => { e.preventDefault(); onOpenLegal?.('terms'); }}
              >
                {t('terms_of_service')}
              </a>
              <a
                href="/impressum"
                className="cx-footer__meta-btn"
                onClick={e => { e.preventDefault(); onOpenLegal?.('imprint'); }}
              >
                {t('imprint')}
              </a>
              <button type="button" className="cx-footer__meta-btn cx-footer__version-tag num" onClick={() => onOpenChangelog?.()}>
                v{APP_VERSION}
              </button>
              <button type="button" className="cx-footer__meta-btn cx-footer__back-to-top" onClick={scrollToTop}>
                <span>{t('footer_back_to_top')}</span>
                <ArrowUp size={14} strokeWidth={2} />
              </button>
            </div>
          </div>
        </div>

      </div>
    </footer>
  );
}
