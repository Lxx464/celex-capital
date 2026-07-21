import { useState, useEffect } from 'react';
import { LangCtx } from './context/LangCtx';
import { CurrencyCtx } from './context/CurrencyCtx';
import { PrivacyCtx } from './context/PrivacyCtx';
import { mkT } from './lib/translations';
import { loadSettings, saveSettings } from './lib/settings';
import NavTabs, { usePlatformHook } from './components/NavTabs';
import { parsePortfolioCSV } from './lib/csv';
import { DEMO_HOLDINGS } from './lib/demoData';
import Copyright from './components/Copyright';
import Ticker from './components/Ticker';
import PortfolioTab from './components/PortfolioTab';
import AnalyseTab from './components/AnalyseTab';
import DividendenTab from './components/DividendenTab';
import NewsTab from './components/NewsTab';
import SettingsPanel from './components/SettingsPanel';
import GuidePanel from './components/GuidePanel';
import LegalModal from './components/LegalModal';
import ChangelogModal from './components/ChangelogModal';
import FeedbackPanel from './components/FeedbackPanel';
import ErrorBoundary from './components/ErrorBoundary';
import SyncConfirmModal from './components/SyncConfirmModal';
import { getSession, getRemotePortfolio, pushPortfolio } from './lib/account';

export default function App() {
  const [holdings, setHoldings] = useState(() => {
    try { const s = localStorage.getItem('port_v2'); return s ? JSON.parse(s) : null; } catch { return null; }
  });
  const [syncedAt, setSyncedAt] = useState(() => {
    try { return localStorage.getItem('port_synced') || null; } catch { return null; }
  });
  const [settings, setSettings] = useState(loadSettings);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [legalModal, setLegalModal] = useState(null); // 'privacy' or 'terms'
  const [changelogOpen, setChangelogOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('portfolio');
  const [isDemo, setIsDemo] = useState(false);
  const [session, setSession] = useState(null);
  const [syncStatus, setSyncStatus] = useState('idle'); // 'idle' | 'syncing' | 'synced' | 'pending' | 'error'
  const [syncConfirmOpen, setSyncConfirmOpen] = useState(false);
  const [syncEnabled, setSyncEnabled] = useState(false);
  const platform = usePlatformHook();
  const t = mkT(settings.lang || 'de');

  const updateSettings = (next) => {
    const s = typeof next === 'function' ? next(settings) : next;
    setSettings(s);
    saveSettings(s);
  };

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else if (settings.theme === 'light') {
      root.classList.add('light');
      root.classList.remove('dark');
    } else {
      // Auto
      root.classList.remove('dark', 'light');
    }
  }, [settings.theme]);

  useEffect(() => {
    document.documentElement.lang = settings.lang || 'de';
  }, [settings.lang]);

  useEffect(() => {
    const descEl = document.querySelector('meta[name="description"]');
    if (isDemo) {
      document.title = t('demo_meta_title');
      if (descEl) descEl.setAttribute('content', t('demo_meta_desc'));
    } else {
      document.title = "Celex Tracker – Celex Strategy | Free Portfolio Tracker & Manager for Stocks, ETFs & Dividends";
      if (descEl) descEl.setAttribute('content', "Celex Tracker by Celex Strategy – Free Portfolio Tracker & Manager for Stocks, ETFs, and Dividends. Live prices, CSV import, and analytics at a glance. Free, with no registration.");
    }
  }, [isDemo, settings.lang]);

  const clearCache = () => {
    try { Object.keys(localStorage).filter(k=>k.startsWith('isin_')).forEach(k=>localStorage.removeItem(k)); } catch {}
  };
  const clearAll = () => {
    setHoldings(null); setSyncedAt(null); setIsDemo(false);
    try { ['port_v2','port_synced','live_prices_v1','live_updated_at_v1'].forEach(k=>localStorage.removeItem(k)); Object.keys(localStorage).filter(k=>k.startsWith('isin_')).forEach(k=>localStorage.removeItem(k)); } catch {}
  };

  const loadDemo = () => {
    setHoldings(DEMO_HOLDINGS);
    setSyncedAt('demo');
    setIsDemo(true);
    window.history.replaceState(null, '', '/demo');
  };

  const exitDemo = () => {
    clearAll();
    window.history.replaceState(null, '', '/');
  };

  // Load demo when navigating directly to /demo
  useEffect(() => {
    if (window.location.pathname === '/demo') {
      setHoldings(DEMO_HOLDINGS);
      setSyncedAt('demo');
      setIsDemo(true);
    }
  }, []);

  const handleSessionChange = (newSession) => {
    setSession(newSession);
    if (!newSession) {
      setSyncEnabled(false);
      return;
    }
    if (holdings) {
      setSyncConfirmOpen(true);
    } else {
      setSyncEnabled(true);
      getRemotePortfolio().then(remote => {
        if (remote && remote.holdings) {
          setHoldings(remote.holdings);
          setSyncStatus('synced');
        }
      }).catch(() => setSyncStatus('error'));
    }
  };

  // Check for an existing session on load; offer to sync if local holdings exist
  useEffect(() => {
    getSession().then(s => {
      if (!s) return;
      handleSessionChange(s);
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const confirmSync = async () => {
    setSyncConfirmOpen(false);
    setSyncStatus('syncing');
    try {
      await pushPortfolio(holdings, settings.displayCurrency || 'EUR');
      setSyncStatus('synced');
      setSyncEnabled(true);
    } catch {
      setSyncStatus('error');
    }
  };

  const dismissSync = () => setSyncConfirmOpen(false);

  // Debounced push-on-edit once the user has consented to sync
  useEffect(() => {
    if (!session || !holdings || !syncEnabled) return;
    setSyncStatus('syncing');
    const timeout = setTimeout(() => {
      pushPortfolio(holdings, settings.displayCurrency || 'EUR')
        .then(() => setSyncStatus('synced'))
        .catch(() => setSyncStatus('pending'));
    }, 2000);
    return () => clearTimeout(timeout);
  }, [holdings, session, settings.displayCurrency, syncEnabled]);

  return (
    <LangCtx.Provider value={settings.lang || 'de'}>
      <CurrencyCtx.Provider value={settings.displayCurrency || 'EUR'}>
      <PrivacyCtx.Provider value={{ 
        isPrivacyMode: settings.privacyMode, 
        setPrivacyMode: (val) => updateSettings(s => ({ ...s, privacyMode: val })) 
      }}>
        <div className={`app-root app-root--${platform} celex-ambient`}>
          <div className="app-main">
            <NavTabs active={activeTab} onChange={setActiveTab} onOpenSettings={() => setSettingsOpen(true)} onBrandClick={isDemo ? exitDemo : () => setActiveTab('portfolio')} />
            {settings.showTicker && <Ticker />}
            <main className="app-content">
              <h1 className="sr-only">Kostenloser Portfolio Tracker – Aktien, ETFs &amp; Dividenden verwalten | Celex Tracker</h1>
              <ErrorBoundary>
                {(!holdings || activeTab === 'portfolio') && (
                  <div className="animate-slide" key={`portfolio-${holdings ? 'data' : 'empty'}-${isDemo}`}>
                    <PortfolioTab holdings={holdings} setHoldings={setHoldings} syncedAt={syncedAt} setSyncedAt={setSyncedAt} settings={settings} onOpenGuide={() => setGuideOpen(true)} isDemo={isDemo} onLoadDemo={loadDemo} onExitDemo={exitDemo} />
                  </div>
                )}
                {holdings && activeTab === 'analyse' && (
                  <div className="animate-slide">
                    <AnalyseTab holdings={holdings} />
                  </div>
                )}
                {holdings && activeTab === 'dividenden' && (
                  <div className="animate-slide">
                    <DividendenTab holdings={holdings} />
                  </div>
                )}
                {holdings && activeTab === 'news' && (
                  <div className="animate-slide">
                    <NewsTab holdings={holdings} />
                  </div>
                )}
              </ErrorBoundary>
            </main>
          </div>
          <SettingsPanel
            open={settingsOpen}
            onClose={() => setSettingsOpen(false)}
            settings={settings}
            onChange={updateSettings}
            onClearCache={clearCache}
            onClearAll={clearAll}
            session={session}
            onSessionChange={handleSessionChange}
            syncStatus={syncStatus}
          />
          <SyncConfirmModal open={syncConfirmOpen} onConfirm={confirmSync} onDismiss={dismissSync} />
          <GuidePanel open={guideOpen} onClose={() => setGuideOpen(false)} />
          <FeedbackPanel open={feedbackOpen} onClose={() => setFeedbackOpen(false)} settings={settings} />
          <LegalModal type={legalModal} onClose={() => setLegalModal(null)} />
          <ChangelogModal open={changelogOpen} onClose={() => setChangelogOpen(false)} />
          <Copyright onOpenLegal={setLegalModal} onOpenFeedback={() => setFeedbackOpen(true)} onOpenChangelog={() => setChangelogOpen(true)} />
        </div>
      </PrivacyCtx.Provider>
      </CurrencyCtx.Provider>
    </LangCtx.Provider>
  );
}
