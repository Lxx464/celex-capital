import { useMemo, useRef, useEffect, lazy, Suspense } from 'react';
import {
  Sparkles, BookOpen, ArrowUp, ShieldCheck, Lock,
  Eye, EyeOff,
  HardDrive,
} from 'lucide-react';
import { useLang } from '../context/LangCtx';
import { usePrivacy } from '../context/PrivacyCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { useWorkspaceState } from '../hooks/useWorkspaceState';
import { CelexMark } from './Sidebar';
import { APP_VERSION } from '../data/changelog';
import { useInView } from '../hooks/useInView';
import { gsap, useGSAP } from '../lib/gsap';
import { REDUCED_MOTION } from '../lib/motion';

const MarketTerrain = lazy(() => import('../ui/MarketTerrain'));
const WATERMARK = 'CELEX STRATEGY';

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
}) {
  const t = useLang();
  const { isPrivacyMode, setPrivacyMode } = usePrivacy();
  const { status, refresh, metrics, syncedAt, isDemo } = usePortfolio();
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
  const { inView, seen } = useInView(footerRef);

  // Scroll reveal: each footer band rises into place the moment it
  // scrolls into view (not on load — the hero teaser already peeks above
  // the fold, so a footer-wide trigger fired too early). Bands that are
  // on screen at mount stay as they are. IntersectionObserver instead of
  // ScrollTrigger: the scroller is .app-shell__scroll and its height
  // changes with every screen, which IO handles without refreshes.
  useGSAP(() => {
    if (REDUCED_MOTION || typeof IntersectionObserver === 'undefined') return;
    const root = footerRef.current;
    const bands = [
      ['.cx-footer__hero', '.cx-footer__hero-content > *, .cx-footer__hero-actions > *', { y: 10 }],
      ['.cx-footer__trust-strip', '.cx-footer__trust-badge', { y: 8 }],
      ['.cx-footer__grid', '.cx-footer__col', { y: 14 }],
      ['.cx-footer__watermark-wrap', '.cx-footer__wm-char', { yPercent: 60 }, { stagger: 0.03, duration: 0.5 }],
      ['.cx-footer__bottom', '.cx-footer__bottom > *', { y: 8 }],
    ];
    const observers = [];
    bands.forEach(([band, items, offset, timing = {}]) => {
      const el = root.querySelector(band);
      const targets = root.querySelectorAll(items);
      if (!el || !targets.length || el.getBoundingClientRect().top < window.innerHeight) return;
      gsap.set(targets, { opacity: 0, ...offset });
      const io = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        gsap.to(targets, {
          opacity: 1, y: 0, yPercent: 0,
          duration: timing.duration ?? 0.4, stagger: timing.stagger ?? 0.06,
          ease: 'power2.out', clearProps: 'all',
        });
      }, { threshold: 0.25 });
      io.observe(el);
      observers.push(io);
    });
    return () => observers.forEach(io => io.disconnect());
  }, { scope: footerRef });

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
    const scrollContainer = document.querySelector('.app-shell__scroll');
    if (scrollContainer) {
      scrollContainer.scrollTo({ top: 0, behavior: 'smooth' });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
    { id: 'flatex', name: 'Flatex' },
    { id: 'ibkr', name: 'Interactive Brokers' },
    { id: 'robinhood', name: 'Robinhood & Schwab' },
  ], []);

  const currentYear = new Date().getFullYear();

  return (
    <footer ref={footerRef} className={`cx-footer${hasData ? ' cx-footer--terminal' : ''}`} role="contentinfo" aria-label="Footer">
      <div className="cx-footer__inner">
        
        {/* Taito Inspired: Top Hero CTA Teaser Strip */}
        <div ref={heroRef} className="cx-footer__hero">
          <div className="cx-footer__hero-content">
            <span className="cx-footer__eyebrow">
              {t('footer_tagline_eyebrow')}
            </span>
            <h2 className="cx-footer__hero-title">
              {t('footer_tagline_title')}
            </h2>
            <p className="cx-footer__hero-desc">
              {t('footer_tagline_desc')}
            </p>
          </div>

          <div className="cx-footer__hero-actions">
            <button
              type="button"
              className="cx-btn cx-btn--primary cx-footer__cta-btn"
              onClick={handleDemoClick}
            >
              <Sparkles size={14} strokeWidth={2} />
              <span>{t('footer_cta_demo')}</span>
            </button>
            <button
              type="button"
              className="cx-btn cx-footer__guide-btn"
              onClick={() => onOpenGuide?.()}
            >
              <BookOpen size={14} strokeWidth={2} />
              <span>{t('footer_cta_guide')}</span>
            </button>
          </div>
        </div>

        {/* Agiloft Inspired: Trust & Live Status Strip */}
        <div className="cx-footer__trust-strip">
          <button
            type="button"
            className="cx-footer__trust-badge"
            onClick={() => refresh?.()}
            title={t('refresh')}
          >
            <span className={`cx-footer__dot-pulse ${status === 'error' ? 'cx-footer__dot-pulse--error' : ''}`} />
            <span>{t('footer_badge_quotes')}</span>
          </button>
          <button
            type="button"
            className="cx-footer__trust-badge"
            onClick={() => onOpenLegal?.('privacy')}
            title={t('privacy_policy')}
          >
            <ShieldCheck size={14} strokeWidth={2} className="cx-footer__trust-icon" />
            <span>{t('footer_badge_privacy')}</span>
          </button>
          <button
            type="button"
            className="cx-footer__trust-badge"
            onClick={() => onOpenLegal?.('privacy')}
            title={t('privacy_policy')}
          >
            <Lock size={13} strokeWidth={2} className="cx-footer__trust-icon" />
            <span>{t('footer_badge_gdpr')}</span>
          </button>
        </div>

        {/* Taito Inspired: 4-Column Structured Link Grid */}
        <details className="cx-footer__resources" open={!hasData || resourcesOpen} onToggle={e => { if (hasData) setResourcesOpen(e.currentTarget.open); }}>
        {/* Always render a summary: without one the browser injects its own
            "Details" label above the columns on the landing page. */}
        {hasData ? <summary>{t('workspace_resources')}</summary> : <summary hidden />}
        {hasData && <p className="workspace-note">{t('workspace_saved')}</p>}
        <div className="cx-footer__grid">
          {/* Column 1: Produkt */}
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

          {/* Column 2: Broker Import */}
          <div className="cx-footer__col">
            <h3 className="cx-footer__col-title">{t('footer_col_brokers')}</h3>
            <ul className="cx-footer__list">
              {brokerList.map(b => (
                <li key={b.id}>
                  <button
                    type="button"
                    className="cx-footer__link"
                    onClick={() => onOpenGuide?.(b.id)}
                  >
                    {b.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Ressourcen */}
          <div className="cx-footer__col">
            <h3 className="cx-footer__col-title">{t('footer_col_resources')}</h3>
            <ul className="cx-footer__list">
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
              <li>
                <a className="cx-footer__link" href="/hilfe/portfolio-csv-import/" hrefLang="de">{t('csv_help_link')}</a>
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
                  Changelog (v{APP_VERSION})
                </button>
              </li>
              <li>
                <button type="button" className="cx-footer__link" onClick={() => onOpenFeedback?.()}>
                  {t('feedback')}
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: Sicherheit & Recht */}
          <div className="cx-footer__col">
            <h3 className="cx-footer__col-title">{t('footer_col_legal')}</h3>
            <ul className="cx-footer__list">
              <li>
                <button
                  type="button"
                  className="cx-footer__link cx-footer__link--toggle"
                  onClick={() => setPrivacyMode(!isPrivacyMode)}
                >
                  <span className="cx-footer__link-flex">
                    {isPrivacyMode ? <EyeOff size={13} strokeWidth={2} /> : <Eye size={13} strokeWidth={2} />}
                    {t('privacy_mode')}
                  </span>
                  <span className={`cx-footer__pill-state ${isPrivacyMode ? 'cx-footer__pill-state--on' : ''}`}>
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
                    <HardDrive size={13} strokeWidth={2} />
                    {t('footer_local_storage')}
                  </span>
                  <span className="cx-footer__pill-state num" data-private>
                    {isDemo ? 'DEMO' : `${metrics.count} ${t('positions_lbl')}`} · {storageKb} KB
                  </span>
                </button>
              </li>
              <li>
                <a
                  href="/datenschutz"
                  className="cx-footer__link"
                  onClick={e => { e.preventDefault(); onOpenLegal?.('privacy'); }}
                >
                  {t('privacy_policy')}
                </a>
              </li>
              <li>
                <a
                  href="/terms"
                  className="cx-footer__link"
                  onClick={e => { e.preventDefault(); onOpenLegal?.('terms'); }}
                >
                  {t('terms_of_service')}
                </a>
              </li>
              <li>
                <a
                  href="/impressum"
                  className="cx-footer__link"
                  onClick={e => { e.preventDefault(); onOpenLegal?.('imprint'); }}
                >
                  {t('imprint')}
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Agiloft Inspired: Atmospheric Ghost Typography Watermark */}
        </details>
        <div className="cx-footer__watermark-wrap" aria-hidden="true">
          {!hasData && seen && (
            <Suspense fallback={null}>
              <MarketTerrain className="cx-footer__terrain" active={inView} />
            </Suspense>
          )}
          <span className="cx-footer__watermark">
            {[...WATERMARK].map((ch, i) => (
              <span key={i} className="cx-footer__wm-char">{ch === ' ' ? '\u00A0' : ch}</span>
            ))}
          </span>
        </div>

        {/* Bottom Metadata & Quick Nav Row */}
        <div className="cx-footer__bottom">
          <button
            type="button"
            className="cx-footer__brand-area"
            onClick={() => { onNavigate?.('overview'); scrollToTop(); }}
            title="Celex Strategy"
          >
            <CelexMark size={18} />
            <span className="cx-footer__brand-name">Celex Strategy</span>
            <span className="cx-footer__dot-sep">·</span>
            <span className="cx-footer__copyright">
              © {currentYear} Celex Strategy. {t('footer_copyright')}
            </span>
          </button>

          <div className="cx-footer__bottom-nav">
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
            <button
              type="button"
              className="cx-footer__version-tag"
              onClick={() => onOpenChangelog?.()}
            >
              v{APP_VERSION}
            </button>
            <button
              type="button"
              className="cx-footer__back-to-top"
              onClick={scrollToTop}
              title={t('footer_back_to_top')}
              aria-label={t('footer_back_to_top')}
            >
              <span>{t('footer_back_to_top')}</span>
              <ArrowUp size={12} strokeWidth={2.5} />
            </button>
          </div>
        </div>

      </div>
    </footer>
  );
}
