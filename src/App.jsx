import { useState, useEffect, useMemo, useCallback } from 'react';
import { FileUp } from 'lucide-react';
import { LangCtx } from './context/LangCtx';
import { CurrencyCtx } from './context/CurrencyCtx';
import { PrivacyCtx } from './context/PrivacyCtx';
import { PortfolioCtx } from './context/PortfolioCtx';
import { BreakpointCtx, BREAKPOINTS } from './context/BreakpointCtx';
import { mkT } from './data/translations';
import { loadSettings, saveSettings } from './lib/settings';
import { useLivePrices } from './hooks/useLivePrices';
import { applyLivePrices, portfolioMetrics } from './lib/portfolio';
import { useRoute, SCREENS, isDemoPath, pathOf } from './hooks/useRoute';
import { useHotkeys } from './hooks/useHotkeys';
import { DEMO_HOLDINGS } from './data/demoData';
import { parsePortfolioCSV, exportPortfolioCSV, validateImportFile } from './lib/csv';

import Sidebar from './shell/Sidebar';
import MobileNav from './shell/MobileNav';
import KpiBar from './shell/KpiBar';
import StatusBar from './shell/StatusBar';
import ContextBar from './shell/ContextBar';
import MoreSheet from './shell/MoreSheet';
import ShortcutsDialog from './overlays/ShortcutsDialog';
import CommandPaletteModal from './overlays/CommandPaletteModal';
import Footer from './shell/Footer';

import Ticker from './components/Ticker';
import ErrorBoundary from './components/ErrorBoundary';
import SettingsPanel from './overlays/SettingsPanel';
import GuidePanel from './overlays/GuidePanel';
import FeedbackPanel from './overlays/FeedbackPanel';
import LegalModal from './overlays/LegalModal';
import ChangelogModal from './overlays/ChangelogModal';

import ImportScreen from './screens/ImportScreen';
import OverviewScreen from './screens/OverviewScreen';
import PositionsScreen from './screens/PositionsScreen';
import HistoryScreen from './screens/HistoryScreen';
import AllocationScreen from './screens/AllocationScreen';
import DividendsScreen from './screens/DividendsScreen';
import SimulationScreen from './screens/SimulationScreen';
import NewsScreen from './screens/NewsScreen';

const SCREEN_COMPONENTS = {
  overview: OverviewScreen,
  positions: PositionsScreen,
  history: HistoryScreen,
  allocation: AllocationScreen,
  dividends: DividendsScreen,
  simulation: SimulationScreen,
  news: NewsScreen,
};

function useBreakpointValue() {
  const measure = () => {
    const w = window.innerWidth;
    return w >= BREAKPOINTS.desktop ? 'desktop' : w >= BREAKPOINTS.mobile ? 'tablet' : 'mobile';
  };
  const [bp, setBp] = useState(measure);
  useEffect(() => {
    const onResize = () => setBp(measure());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return bp;
}

export default function App() {
  const [isDemo, setIsDemo] = useState(() => isDemoPath(window.location.pathname));
  const [holdings, setRawHoldings] = useState(() => {
    if (isDemoPath(window.location.pathname)) return DEMO_HOLDINGS;
    try { const s = localStorage.getItem('port_v2'); return s ? JSON.parse(s) : null; } catch { return null; }
  });
  const [syncedAt, setSyncedAt] = useState(() => {
    if (isDemoPath(window.location.pathname)) return 'demo';
    try { return localStorage.getItem('port_synced') || null; } catch { return null; }
  });
  const [settings, setSettings] = useState(loadSettings);
  const [screen, navigate] = useRoute(isDemo);
  const [overlay, setOverlay] = useState(null);   // settings | guide | feedback | more | shortcuts
  const [settingsSection, setSettingsSection] = useState(null);   // group to scroll to when settings open
  const [guideBroker, setGuideBroker] = useState(null);
  const [legalModal, setLegalModal] = useState(null);
  const [pendingTickerSearch, setPendingTickerSearch] = useState(null);

  const openGuide = useCallback((brokerId = null) => {
    setGuideBroker(brokerId);
    setOverlay('guide');
  }, []);

  const breakpoint = useBreakpointValue();
  const isMobile = breakpoint === 'mobile';
  const t = mkT(settings.lang || 'de');
  const hasData = !!(holdings && holdings.length);

  const live = useLivePrices(holdings, settings.refreshInterval);
  const enriched = useMemo(() => applyLivePrices(holdings, live.prices), [holdings, live.prices]);
  const metrics = useMemo(() => portfolioMetrics(enriched), [enriched]);

  const updateSettings = useCallback(next => {
    setSettings(prev => {
      const s = typeof next === 'function' ? next(prev) : next;
      saveSettings(s);
      return s;
    });
  }, []);

  const setHoldings = useCallback((next, stamp) => {
    setRawHoldings(next);
    if (stamp !== undefined) setSyncedAt(stamp);
  }, []);

  // Dark-only: the theme class is gone, density is the only root switch.
  useEffect(() => {
    document.documentElement.setAttribute('data-density', settings.density || 'comfortable');
  }, [settings.density]);

  useEffect(() => {
    const lang = settings.lang || 'de';
    document.documentElement.lang = lang;

    const currentPath = pathOf(screen, isDemo);
    const fullUrl = `https://celexstrategy.com${currentPath === '/' ? '/' : currentPath}`;

    const titleText = isDemo
      ? (screen === 'overview' ? t('demo_meta_title') : `${t('nav_' + screen)} – ${t('demo_meta_title')}`)
      : (t('seo_title_' + screen) || t('seo_title_overview'));

    const descText = isDemo
      ? t('demo_meta_desc')
      : (t('seo_desc_' + screen) || t('seo_desc_overview'));

    document.title = titleText;

    const setAttr = (selector, attr, val) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute(attr, val);
    };

    setAttr('meta[name="description"]', 'content', descText);
    setAttr('link[rel="canonical"]', 'href', fullUrl);
    setAttr('meta[property="og:title"]', 'content', titleText);
    setAttr('meta[property="og:description"]', 'content', descText);
    setAttr('meta[property="og:url"]', 'content', fullUrl);
    setAttr('meta[name="twitter:title"]', 'content', titleText);
    setAttr('meta[name="twitter:description"]', 'content', descText);
  }, [screen, isDemo, settings.lang, t]);

  const clearAll = useCallback(() => {
    setRawHoldings(null);
    setSyncedAt(null);
    setIsDemo(false);
    live.reset();
    navigate('overview', false);
    try {
      ['port_v2', 'port_synced', 'live_prices_v1', 'live_updated_at_v1'].forEach(k => localStorage.removeItem(k));
      Object.keys(localStorage).filter(k => k.startsWith('isin_')).forEach(k => localStorage.removeItem(k));
    } catch {}
  }, [live, navigate]);

  const clearCache = useCallback(() => {
    try { Object.keys(localStorage).filter(k => k.startsWith('isin_')).forEach(k => localStorage.removeItem(k)); } catch {}
  }, []);

  const loadDemo = useCallback((targetScreen = 'overview') => {
    setRawHoldings(DEMO_HOLDINGS);
    setSyncedAt('demo');
    setIsDemo(true);
    navigate(targetScreen, true);
    setOverlay(null);
  }, [navigate]);

  const exitDemo = useCallback(() => {
    setIsDemo(false);
    live.reset();
    try {
      const saved = localStorage.getItem('port_v2');
      setRawHoldings(saved ? JSON.parse(saved) : null);
      setSyncedAt(localStorage.getItem('port_synced') || null);
    } catch {
      setRawHoldings(null);
      setSyncedAt(null);
    }
    navigate('overview', false);
  }, [live, navigate]);

  // Entering on any /demo path loads the sample portfolio; sync with browser back/forward.
  useEffect(() => {
    if (isDemoPath(window.location.pathname)) {
      setRawHoldings(DEMO_HOLDINGS);
      setSyncedAt('demo');
      setIsDemo(true);
    }
    const onPop = () => {
      const demoNow = isDemoPath(window.location.pathname);
      setIsDemo(prev => {
        if (prev !== demoNow) {
          if (demoNow) {
            setRawHoldings(DEMO_HOLDINGS);
            setSyncedAt('demo');
          } else {
            try {
              const saved = localStorage.getItem('port_v2');
              setRawHoldings(saved ? JSON.parse(saved) : null);
              setSyncedAt(localStorage.getItem('port_synced') || null);
            } catch {
              setRawHoldings(null);
              setSyncedAt(null);
            }
          }
          return demoNow;
        }
        return prev;
      });
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const [isGlobalDragging, setIsGlobalDragging] = useState(false);
  const [lockedToast, setLockedToast] = useState(false);
  const [importError, setImportError] = useState(null);   // translation key
  const showImportError = useCallback(key => {
    setImportError(key);
    setTimeout(() => setImportError(null), 5000);
  }, []);

  const restoreSnapshot = useCallback(() => {
    try {
      const backup = localStorage.getItem('port_snapshot_backup');
      const stamp = localStorage.getItem('port_snapshot_stamp') || null;
      if (!backup) return;
      const parsed = JSON.parse(backup);
      localStorage.setItem('port_v2', backup);
      if (stamp) localStorage.setItem('port_synced', stamp);
      setHoldings(parsed, stamp);
      setIsDemo(false);
      navigate('overview', false);
    } catch {}
  }, [setHoldings, navigate]);

  const toggleDensity = useCallback(() => {
    updateSettings(s => ({ ...s, density: s.density === 'compact' ? 'comfortable' : 'compact' }));
  }, [updateSettings]);

  const go = useCallback(next => {
    if (!hasData && next !== 'overview') {
      setLockedToast(true);
      setTimeout(() => setLockedToast(false), 4500);
      return;
    }
    navigate(next);
    setOverlay(null);
  }, [hasData, navigate]);

  const handleImportFile = useCallback(file => {
    const problem = validateImportFile(file);
    if (problem) { showImportError(problem); return; }
    const reader = new FileReader();
    reader.onerror = () => showImportError('import_err_file');
    reader.onload = ev => {
      try {
        const parsed = parsePortfolioCSV(ev.target.result);
        if (!parsed || !parsed.length) { showImportError('import_err_empty'); return; }
        if (parsed && parsed.length) {
          const stamp = new Date().toLocaleString('de-DE', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit',
          });
          try {
            const prev = localStorage.getItem('port_v2');
            if (prev) {
              localStorage.setItem('port_snapshot_backup', prev);
              localStorage.setItem('port_snapshot_stamp', localStorage.getItem('port_synced') || stamp);
            }
            localStorage.setItem('port_v2', JSON.stringify(parsed));
            localStorage.setItem('port_synced', stamp);
          } catch {}
          setHoldings(parsed, stamp);
          setIsDemo(false);
          setOverlay(null);
          setGuideBroker(null);
          navigate('overview', false);
        }
      } catch (err) {
        console.error('[Import] file error', err);
        showImportError('import_err_parse');
      }
    };
    reader.readAsText(file, 'utf-8');
  }, [navigate, setHoldings, showImportError]);

  useEffect(() => {
    let counter = 0;
    const onEnter = e => {
      if (e.dataTransfer && e.dataTransfer.types && Array.from(e.dataTransfer.types).includes('Files')) {
        counter++;
        setIsGlobalDragging(true);
      }
    };
    const onOver = e => e.preventDefault();
    const onLeave = e => {
      counter--;
      if (counter <= 0) {
        counter = 0;
        setIsGlobalDragging(false);
      }
    };
    const onDrop = e => {
      e.preventDefault();
      counter = 0;
      setIsGlobalDragging(false);
      const files = e.dataTransfer && e.dataTransfer.files;
      if (files && files[0]) {
        handleImportFile(files[0]);
      }
    };
    window.addEventListener('dragenter', onEnter);
    window.addEventListener('dragover', onOver);
    window.addEventListener('dragleave', onLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onEnter);
      window.removeEventListener('dragover', onOver);
      window.removeEventListener('dragleave', onLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [navigate, setHoldings]);

  const hotkeys = useMemo(() => {
    const map = {
      p: () => updateSettings(s => ({ ...s, privacyMode: !s.privacyMode })),
      d: toggleDensity,
      r: () => live.refresh(),
      '?': () => setOverlay('shortcuts'),
      'cmd+k': () => setOverlay(o => o === 'command' ? null : 'command'),
      'ctrl+k': () => setOverlay(o => o === 'command' ? null : 'command'),
      Escape: () => setOverlay(null),
    };
    SCREENS.forEach((id, i) => { map[String(i + 1)] = () => go(id); });
    return map;
  }, [go, live, toggleDensity, updateSettings]);

  useHotkeys(hotkeys);

  const privacy = useMemo(() => ({
    isPrivacyMode: settings.privacyMode,
    setPrivacyMode: val => updateSettings(s => ({ ...s, privacyMode: val })),
  }), [settings.privacyMode, updateSettings]);

  const portfolio = useMemo(() => ({
    raw: holdings,
    holdings: enriched,
    metrics,
    hasData,
    isDemo,
    syncedAt,
    setHoldings,
    clearAll,
    ...live,
  }), [holdings, enriched, metrics, hasData, isDemo, syncedAt, setHoldings, clearAll, live]);

  const Screen = SCREEN_COMPONENTS[screen] || OverviewScreen;
  const showImport = !hasData;

  return (
    <LangCtx.Provider value={settings.lang || 'de'}>
      <CurrencyCtx.Provider value={settings.displayCurrency || 'EUR'}>
        <PrivacyCtx.Provider value={privacy}>
          <BreakpointCtx.Provider value={breakpoint}>
            <PortfolioCtx.Provider value={portfolio}>
              <div className={`app-shell${settings.privacyMode ? ' privacy-on' : ''}`}>
                <div className="app-shell__sidebar">
                  <Sidebar
                    screen={screen}
                    onNavigate={go}
                    hasData={hasData}
                    onOpenSettings={() => setOverlay('settings')}
                    onOpenGuide={openGuide}
                    onOpenFeedback={() => setOverlay('feedback')}
                    onBrandClick={isDemo ? exitDemo : () => go('overview')}
                  />
                </div>

                <div className="app-shell__main">
                  {hasData && <KpiBar />}
                  {hasData && settings.showTicker && <div className="tickerband"><Ticker /></div>}
                  <ContextBar
                    screen={showImport ? 'import' : screen}
                    isDemo={isDemo}
                    onExitDemo={exitDemo}
                    onOpenGuide={openGuide}
                    onOpenCommand={() => setOverlay('command')}
                  />
                  <div className="app-shell__scroll">
                    <div className="app-shell__inner">
                      {/* Same wording as the no-JS heading in index.html so
                          the crawled headline is identical either way. */}
                      <h1 className="sr-only">
                        Celex Strategy – Kostenloser Portfolio Tracker für Aktien, ETFs &amp; Dividenden
                      </h1>
                      <ErrorBoundary>
                        {showImport
                          ? <ImportScreen onLoadDemo={loadDemo} onOpenGuide={openGuide} />
                          : <Screen
                              onNavigate={go}
                              onOpenLegal={setLegalModal}
                              onOpenChangelog={() => setOverlay('changelog')}
                              pendingSearch={pendingTickerSearch}
                              onConsumeSearch={() => setPendingTickerSearch(null)}
                            />}
                      </ErrorBoundary>
                    </div>
                    <Footer
                      currentScreen={showImport ? 'import' : screen}
                      hasData={hasData}
                      onNavigate={go}
                      onOpenLegal={setLegalModal}
                      onOpenGuide={openGuide}
                      onOpenSettings={section => { setSettingsSection(section || null); setOverlay('settings'); }}
                      onOpenChangelog={() => setOverlay('changelog')}
                      onOpenFeedback={() => setOverlay('feedback')}
                      onOpenShortcuts={() => setOverlay('shortcuts')}
                      onOpenCommand={() => setOverlay('command')}
                      onLoadDemo={loadDemo}
                    />
                  </div>
                </div>

                <div className="app-shell__status">
                  <StatusBar
                    density={settings.density}
                    onToggleDensity={toggleDensity}
                    currency={settings.displayCurrency || 'EUR'}
                    onCycleCurrency={() => updateSettings(s => ({ ...s, displayCurrency: s.displayCurrency === 'USD' ? 'EUR' : 'USD' }))}
                    syncedAt={syncedAt}
                    onOpenLegal={setLegalModal}
                    onOpenChangelog={() => setOverlay('changelog')}
                    onOpenShortcuts={() => setOverlay('shortcuts')}
                  />
                </div>

                {isMobile && (
                  <MobileNav
                    screen={screen}
                    onNavigate={go}
                    hasData={hasData}
                    onOpenMore={() => setOverlay('more')}
                  />
                )}
              </div>

              {isGlobalDragging && (
                <div className="global-drop-overlay">
                  <FileUp size={48} strokeWidth={1.5} className="global-drop-overlay__icon" />
                  <span className="global-drop-overlay__title">{t('global_drop_title')}</span>
                  <span className="global-drop-overlay__sub">{t('global_drop_sub')}</span>
                </div>
              )}

              {importError && (
                <div className="cx-toast cx-toast--warning" role="alert">
                  <span>{t(importError)}</span>
                </div>
              )}

              {lockedToast && (
                <div className="cx-toast cx-toast--warning">
                  <span>{t('locked_toast_msg')}</span>
                  <button className="cx-btn cx-btn--sm cx-btn--primary" onClick={() => { loadDemo(); setLockedToast(false); }}>
                    {t('demo_load')}
                  </button>
                </div>
              )}

              <SettingsPanel
                open={overlay === 'settings'}
                section={settingsSection}
                onClose={() => { setOverlay(null); setSettingsSection(null); }}
                settings={settings}
                onChange={updateSettings}
                onClearCache={clearCache}
                onClearAll={clearAll}
                onRestoreSnapshot={restoreSnapshot}
                onOpenLegal={setLegalModal}
                onOpenChangelog={() => setOverlay('changelog')}
              />
              <GuidePanel
                open={overlay === 'guide'}
                initialBroker={guideBroker}
                onClose={() => { setOverlay(null); setGuideBroker(null); }}
                onImportFile={handleImportFile}
              />
              <FeedbackPanel open={overlay === 'feedback'} onClose={() => setOverlay(null)} settings={settings} />
              <MoreSheet
                open={overlay === 'more'}
                onClose={() => setOverlay(null)}
                screen={screen}
                onNavigate={go}
                hasData={hasData}
                onOpenSettings={() => setOverlay('settings')}
                onOpenGuide={openGuide}
                onOpenFeedback={() => setOverlay('feedback')}
              />
              <ShortcutsDialog open={overlay === 'shortcuts'} onClose={() => setOverlay(null)} />
              <CommandPaletteModal
                open={overlay === 'command'}
                onClose={() => setOverlay(null)}
                onNavigate={go}
                onAction={(act, payload) => {
                  if (act === 'privacy') updateSettings(s => ({ ...s, privacyMode: !s.privacyMode }));
                  else if (act === 'refresh') live.refresh();
                  else if (act === 'density') toggleDensity();
                  else if (act === 'export') exportPortfolioCSV(enriched);
                  else if (act === 'searchTicker') setPendingTickerSearch(payload);
                  else if (act === 'settings') setOverlay('settings');
                  else if (act === 'shortcuts') setOverlay('shortcuts');
                  else if (act === 'changelog') setOverlay('changelog');
                  else if (act === 'feedback') setOverlay('feedback');
                  else if (act === 'guide') openGuide();
                  else if (act === 'currency') updateSettings(s => ({ ...s, displayCurrency: s.displayCurrency === 'USD' ? 'EUR' : 'USD' }));
                }}
              />
              <LegalModal type={legalModal} onClose={() => setLegalModal(null)} />
              <ChangelogModal open={overlay === 'changelog'} onClose={() => setOverlay(null)} />
            </PortfolioCtx.Provider>
          </BreakpointCtx.Provider>
        </PrivacyCtx.Provider>
      </CurrencyCtx.Provider>
    </LangCtx.Provider>
  );
}
