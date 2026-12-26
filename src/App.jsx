import { useState, useEffect, useMemo, useCallback, useRef, lazy, Suspense } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { FileUp } from 'lucide-react';
import { LangCtx } from './context/LangCtx';
import { CurrencyCtx } from './context/CurrencyCtx';
import { PrivacyCtx } from './context/PrivacyCtx';
import { PortfolioCtx } from './context/PortfolioCtx';
import { BreakpointCtx, BREAKPOINTS } from './context/BreakpointCtx';
import { mkT, useLoadedLang } from './lib/i18n';
import { loadSettings, saveSettings, keepSettings } from './lib/settings';
import { langFromPath, startPathFor, isStartPath, alternatesFor, syncAlternates, START_ALTERNATES } from './lib/langPath';
import { useLivePrices } from './hooks/useLivePrices';
import { useJournal } from './hooks/useJournal';
import { applyLivePrices, portfolioMetrics } from './lib/portfolio';
import { forgetSymbols } from './lib/market';
import { useRoute, SCREENS, isDemoPath, depotFromPath, pathOf, screenFromPath, legalFromPath, pathToLegal, isKnownPath } from './hooks/useRoute';
import { useHotkeys } from './hooks/useHotkeys';
import { DEFAULT_DEPOT, demoDepot } from './data/demoDepots';
import { decodeText } from './lib/fileText';
import { exportPortfolioCSV, validateImportFile } from './lib/csv';

import Sidebar from './shell/Sidebar';
import MobileNav from './shell/MobileNav';
import KpiBar from './shell/KpiBar';
import StatusBar from './shell/StatusBar';
import ContextBar from './shell/ContextBar';
import MoreSheet from './shell/MoreSheet';
import Footer from './shell/Footer';

import Ticker from './components/Ticker';
import { persistPortfolioImport, readSnapshot } from './lib/importState';
import { trackUsage } from './lib/usageAnalytics';
import { importSource } from './lib/portfolioImport';
import { rememberProfile } from './lib/importProfiles';
import { readAccounts, ACCOUNTS_KEY, restoreFullBackup } from './lib/fullBackup';
import { clearReminder, snoozeReminder } from './lib/backupReminder';
import { activateAccount, accountHoldings, deleteAccount as dropAccount, renameAccount as nameAccount } from './lib/accounts';
import { clearManualDraft } from './lib/manualDraft';
import { useCashState } from './hooks/useCashState';
import { useVisitDigest } from './hooks/useVisitDigest';
import AccountsPanel from './components/AccountsPanel';
import UndoBar from './components/UndoBar';
import StatsConsent from './components/StatsConsent';
import ScreenIntro, { ScreenHelp } from './components/ScreenIntro';
import SaveNotice from './components/SaveNotice';
import ScrollMemory from './components/ScrollMemory';
import SmoothScroll from './components/SmoothScroll';
import DraftNotice from './components/DraftNotice';
import { confirmDraftLeave, clearDrafts } from './hooks/useFormDraft';
import { clearWorkspaceSession } from './lib/workspace';
import { newId } from './lib/id';
import DataBasis, { QuoteWarning } from './components/DataBasis';
import InputGuidance from './components/InputGuidance';
import { clearUndo, rememberChange } from './lib/undo';
import { readWorkspace, writeWorkspace } from './lib/workspace';
import FullBackup from './components/FullBackup';
import ErrorBoundary from './components/ErrorBoundary';

import ImportScreen from './screens/ImportScreen';
// Stay in the first bundle (≈ 9 kB gzip): as a lazy chunk they held a
// returning user's first screen back by up to a second on a slow phone.
import OverviewScreen from './screens/OverviewScreen';
import PositionsScreen from './screens/PositionsScreen';
import SkeletonPanel from './ui/Skeleton';
import { setNumberLocale } from './lib/numfmt';
import { VEIL } from './lib/fm';
import { useHeld } from './lib/motion';
// Screens and overlays are split out of the first bundle, then fetched while
// the browser is idle right after start, so the first switch to any of
// them is instant instead of showing a skeleton while the chunk loads.
const LOADERS = {
  SettingsPanel: () => import('./overlays/SettingsPanel'),
  GuidePanel: () => import('./overlays/GuidePanel'),
  FeedbackPanel: () => import('./overlays/FeedbackPanel'),
  ShortcutsDialog: () => import('./overlays/ShortcutsDialog'),
  CommandPaletteModal: () => import('./overlays/CommandPaletteModal'),
  LegalModal: () => import('./overlays/LegalModal'),
  ChangelogModal: () => import('./overlays/ChangelogModal'),
  HistoryScreen: () => import('./screens/HistoryScreen'),
  AllocationScreen: () => import('./screens/AllocationScreen'),
  DividendsScreen: () => import('./screens/DividendsScreen'),
  SimulationScreen: () => import('./screens/SimulationScreen'),
  NewsScreen: () => import('./screens/NewsScreen'),
  ManualEntry: () => import('./overlays/ManualEntry'),
  AddPositions: () => import('./overlays/AddPositions'),
  ImportReview: () => import('./components/ImportReview'),
  ColumnMapper: () => import('./components/import/ColumnMapper'),
};
/** React.lazy suspends on its first render even when the chunk is already
 *  in memory, and React then holds the fallback for its throttle window.
 *  Once preloaded, render the module directly so the switch is instant. */
const PRELOADED = [];
function preloadable(load) {
  let mod;
  const Lazy = lazy(() => load().then(m => (mod = m)));
  function Preloadable(props) {
    // Pick once per mount: switching from Lazy to the resolved module on a
    // later render would be a different component type and remount the
    // screen (losing open forms and disclosures).
    const [Comp] = useState(() => mod?.default || Lazy);
    return <Comp {...props} />;
  }
  Preloadable.preload = () => load().then(m => { mod = m; }).catch(() => {});
  PRELOADED.push(Preloadable);
  return Preloadable;
}
const SettingsPanel = preloadable(LOADERS.SettingsPanel);
const GuidePanel = preloadable(LOADERS.GuidePanel);
const FeedbackPanel = preloadable(LOADERS.FeedbackPanel);
const ShortcutsDialog = preloadable(LOADERS.ShortcutsDialog);
const CommandPaletteModal = preloadable(LOADERS.CommandPaletteModal);
const LegalModal = preloadable(LOADERS.LegalModal);
const ChangelogModal = preloadable(LOADERS.ChangelogModal);
const HistoryScreen = preloadable(LOADERS.HistoryScreen);
const AllocationScreen = preloadable(LOADERS.AllocationScreen);
const DividendsScreen = preloadable(LOADERS.DividendsScreen);
const SimulationScreen = preloadable(LOADERS.SimulationScreen);
const NewsScreen = preloadable(LOADERS.NewsScreen);
const ManualEntry = preloadable(LOADERS.ManualEntry);
const AddPositions = preloadable(LOADERS.AddPositions);
const ImportReview = preloadable(LOADERS.ImportReview);
const ColumnMapper = preloadable(LOADERS.ColumnMapper);

function preloadChunks() {
  const run = () => PRELOADED.forEach(c => c.preload());
  if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 2000 });
  else setTimeout(run, 1200);
}

function LazyOverlay({ when, children }) {
  const [seen, setSeen] = useState(false);
  if (when && !seen) setSeen(true);
  return when || seen ? <Suspense fallback={null}>{children}</Suspense> : null;
}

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
  useEffect(preloadChunks, []);
  return bp;
}

export default function App() {
  const [accountsState, setAccountsState] = useState(readAccounts);
  const [visitEpoch, setVisitEpoch] = useState(0);
  const importGeneration = useRef(0);
  const [isDemo, setIsDemo] = useState(() => isDemoPath(window.location.pathname));
  const [depotId, setDepotId] = useState(() => depotFromPath(window.location.pathname));   // which sample portfolio the demo shows
  const [holdings, setRawHoldings] = useState(() => {
    if (isDemoPath(window.location.pathname)) return demoDepot(depotFromPath(window.location.pathname)).holdings;
    try { const s = localStorage.getItem('port_v2'); return s ? JSON.parse(s) : null; } catch { return null; }
  });
  const [syncedAt, setSyncedAt] = useState(() => {
    if (isDemoPath(window.location.pathname)) return 'demo';
    try { return localStorage.getItem('port_synced') || null; } catch { return null; }
  });
  const [settings, setSettings] = useState(loadSettings);
  const [screen, navigate] = useRoute(isDemo, settings.lang, depotId);
  const [overlay, setOverlay] = useState(null);   // settings | guide | feedback | more | shortcuts
  const [settingsSection, setSettingsSection] = useState(null);   // group to scroll to when settings open
  const [guideBroker, setGuideBroker] = useState(null);
  const [legalModal, setLegalModal] = useState(() => {
    if (typeof window === 'undefined') return null;
    return legalFromPath(window.location.pathname);
  });

  const legalReturn = useRef('');   // address the legal page was opened from
  const openLegal = useCallback((type) => {
    if (!type) {
      setLegalModal(null);
      if (legalFromPath(window.location.pathname)) {
        // The /en addresses are pages of their own; every other address follows the screen.
        const back = langFromPath(legalReturn.current) ? legalReturn.current : pathOf(screen, isDemo, settings.lang, depotId);
        window.history.replaceState(null, '', back);
      }
      return;
    }
    const path = pathToLegal(type);
    if (window.location.pathname !== path) {
      if (!legalFromPath(window.location.pathname)) legalReturn.current = window.location.pathname;
      window.history.pushState(null, '', path);
    }
    setLegalModal(type);
  }, [screen, isDemo, settings.lang, depotId]);

  useEffect(() => {
    const onPop = () => {
      setLegalModal(legalFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const [pendingTickerSearch, setPendingTickerSearch] = useState(null);
  const [workspaceTarget, setWorkspaceTarget] = useState(null);

  const openGuide = useCallback((brokerId = null) => {
    setGuideBroker(brokerId);
    setOverlay('guide');
  }, []);

  const breakpoint = useBreakpointValue();
  const isMobile = breakpoint === 'mobile';
  // The language whose dictionary has loaded (a switch keeps the old one until the new chunk is in).
  const uiLang = useLoadedLang(settings.lang);
  const t = useMemo(() => mkT(uiLang), [uiLang]);
  // Number separators follow the UI language (see lib/numfmt.js); set before any child renders.
  setNumberLocale(uiLang);
  const hasData = !!(holdings && holdings.length);

  // Positions of the accounts that are not open: the total over all accounts needs their prices too.
  const otherHoldings = useMemo(() => accountsState.accounts.filter(a => a.id !== accountsState.active).flatMap(accountHoldings), [accountsState]);
  const live = useLivePrices(holdings, settings.refreshInterval, isDemo, otherHoldings);
  const enriched = useMemo(() => applyLivePrices(holdings, live.prices), [holdings, live.prices]);
  const metrics = useMemo(() => portfolioMetrics(enriched), [enriched]);
  const cashState = useCashState(isDemo, accountsState.active);
  const journalState = useJournal(holdings, enriched, isDemo, live.updatedTimestamp, live.status, syncedAt, cashState, depotId);
  const visitDigest = useVisitDigest(isDemo, accountsState.active + ':' + visitEpoch, enriched, cashState, journalState.journal);

  const updateSettings = useCallback(next => {
    setSettings(prev => {
      const s = typeof next === 'function' ? next(prev) : next;
      saveSettings(s);
      return s;
    });
  }, []);

  const switchLang = useCallback(lang => updateSettings(s => ({ ...s, lang })), [updateSettings]);

  // The address picks the language only until there is a portfolio: from then
  // on every screen has one address, so keep the language it was set up in.
  const ownsPortfolio = hasData && !isDemo;
  useEffect(() => { if (ownsPortfolio) keepSettings(settings); }, [ownsPortfolio, settings]);

  // A language the visitor picks moves the start page between "/" and "/en"
  // and the demo between "/demo" and "/en/demo" (replaceState, no reload).
  // Arriving never redirects: the first render keeps whatever address the
  // visitor came in on.
  const shownLang = useRef(settings.lang);
  useEffect(() => {
    if (shownLang.current === settings.lang) return;
    shownLang.current = settings.lang;
    const here = window.location.pathname;
    if (legalModal || !(isStartPath(here) || isDemoPath(here))) return;
    const next = isDemoPath(here) ? pathOf(screenFromPath(here), true, settings.lang, depotFromPath(here)) : startPathFor(settings.lang);
    if (here !== next) window.history.replaceState(window.history.state, '', next + window.location.search + window.location.hash);
  }, [settings.lang, legalModal]);

  const setHoldings = useCallback((next, stamp) => {
    setRawHoldings(next);
    if (stamp !== undefined) setSyncedAt(stamp);
  }, []);

  const savePositionChange = useCallback(next => {
    try {
      const key = isDemo ? 'celex_workspace_v1:demo:holdings' : 'port_v2';
      const before = isDemo ? JSON.stringify(holdings) : localStorage.getItem(key), after = JSON.stringify(next);
      localStorage.setItem(key, after);
      rememberChange(isDemo ? 'demo' : 'personal', key, before, after);
    } catch { setImportError('journal_storage_error'); return false; }
    setRawHoldings(next);
    return true;
  }, [isDemo, holdings]);

  useEffect(() => {
    const restore = () => {
      const key = isDemo ? 'celex_workspace_v1:demo:holdings' : 'port_v2';
      try { setRawHoldings(JSON.parse(localStorage.getItem(key) || 'null')); live.reset(); } catch { setImportError('journal_storage_error'); }
    };
    window.addEventListener('celex-holdings-restore', restore);
    return () => window.removeEventListener('celex-holdings-restore', restore);
  }, [isDemo, live]);

  const updateHolding = useCallback((identifier, fields) => {
      if (!holdings?.length) return false;
      const next = holdings.map(h => {
        const id = h.isin || h.wkn || h.symbol || h.name;
        if (id !== identifier && h.isin !== identifier && h.name !== identifier) return h;
        const qty = fields.qty !== undefined ? Number(fields.qty) : (h.qty ?? 0);
        const buyPrice = fields.buyPrice !== undefined ? Number(fields.buyPrice) : (h.buyPrice ?? 0);
        const price = fields.price !== undefined ? Number(fields.price) : (h.price ?? buyPrice);
        const name = fields.name !== undefined ? fields.name : h.name;
        const buyCost = qty * buyPrice;
        const value = qty * price;
        const gainEur = buyCost > 0 ? value - buyCost : 0;
        const gainPct = buyCost > 0 ? (value - buyCost) / buyCost * 100 : 0;
        return { ...h, name, qty, buyPrice, buyCost, price, value, gainEur, gainPct };
      });
      return savePositionChange(next);
  }, [holdings, savePositionChange]);

  const deleteHolding = useCallback(identifier => {
      if (!holdings?.length) return false;
      const next = holdings.filter(h => {
        const id = h.isin || h.wkn || h.symbol || h.name;
        return id !== identifier && h.isin !== identifier && h.name !== identifier;
      });
      return savePositionChange(next);
  }, [holdings, savePositionChange]);

  const loadAccountState = next => {
    importGeneration.current++;
    clearUndo();
    setPendingImport(null);
    live.reset(true);
    journalState.restorePersonalJournal(JSON.parse(localStorage.getItem('celex_journal_v1') || '{"snapshots":[],"events":[],"flowsConfirmed":false}'));
    setRawHoldings(JSON.parse(localStorage.getItem('port_v2') || 'null'));
    setSyncedAt(localStorage.getItem('port_synced') || null);
    setAccountsState(next);
    setIsDemo(false);
    setOverlay(null);
    navigate('overview', false, true);
  };
  const switchAccount = id => { if (id !== accountsState.active && !confirmDraftLeave()) return; loadAccountState(activateAccount(accountsState, id)); };
  const createAccount = name => {
    const clean = name.trim();
    if (!clean || clean.length > 80 || accountsState.accounts.length >= 20) throw Error('account_invalid');
    if (!confirmDraftLeave()) return false;
    const id = newId();
    const next = { ...accountsState, accounts: [...accountsState.accounts, { id, name: clean, data: {} }] };
    loadAccountState(activateAccount(next, id));
  };
  const renameAccount = (id, name) => setAccountsState(nameAccount(accountsState, id, name));
  const deleteAccount = id => {
    const next = dropAccount(accountsState, id);
    clearManualDraft(id);
    if (next.active === accountsState.active) { setAccountsState(next); return; }
    clearDrafts();
    loadAccountState(next);
  };
  const restoreBackup = data => { if (!confirmDraftLeave()) return false; restoreFullBackup(data); snoozeReminder(); clearWorkspaceSession(); clearDrafts(); clearManualDraft(); window.location.assign('/'); };

  // Dark-only: the theme class is gone, density is the only root switch.
  useEffect(() => {
    document.documentElement.setAttribute('data-density', settings.density || 'comfortable');
  }, [settings.density]);

  useEffect(() => {
    const lang = uiLang;
    // Writing `lang` restyles the whole page, even with the same value.
    if (document.documentElement.lang !== lang) document.documentElement.lang = lang;

    // A further sample portfolio is a page of its own only on the overview; its
    // other screens show what the default demo shows and name that as canonical.
    const ownDepot = isDemo && screen === 'overview' && depotId !== DEFAULT_DEPOT ? depotId : null;
    const currentPath = legalModal ? pathToLegal(legalModal) : pathOf(screen, isDemo, uiLang, ownDepot || DEFAULT_DEPOT);
    // Without a saved portfolio every app screen shows the start page, so
    // crawlers see one page: point those duplicates at "/".
    const showsStart = !hasData && !isDemo && !legalModal;
    // The English start page (/en) is its own URL; "/" covers the rest.
    const startPath = startPathFor(langFromPath(window.location.pathname));
    const canonicalPath = showsStart ? startPath : currentPath;
    const fullUrl = `https://celexstrategy.com${canonicalPath === '/' ? '/' : canonicalPath}`;
    const legalKey = { imprint: 'imprint', privacy: 'privacy', terms: 'terms' }[legalModal];

    // Search/share title: keyword first, ≤60 chars, one brand suffix.
    const titleText = legalKey
      ? t('seo_title_' + legalKey)
      : isDemo
        ? ownDepot ? t('demo_depot_title_' + ownDepot) : (screen === 'overview' ? t('demo_meta_title') : `${t('nav_' + screen)} – ${t('demo_meta_title')}`)
        : showsStart ? t('seo_title_overview') : (t('seo_title_' + screen) || t('seo_title_overview'));
    // Tab title: a Chrome tab shows ~25 characters, so while the app is in
    // use the screen name leads ("Positionen · Celex") and tabs stay
    // tellable apart. Never figures — they would leak into screen shares.
    // The demo holds no personal data, so it keeps the descriptive title.
    const tabTitle = !hasData || isDemo || legalKey
      ? titleText
      : [t('nav_' + screen), 'Celex'].join(' · ');

    const descText = legalKey
      ? t('seo_desc_' + legalKey)
      : isDemo && screen === 'overview'
        ? t(ownDepot ? 'demo_depot_desc_' + ownDepot : 'demo_meta_desc')
        : showsStart ? t('seo_desc_overview') : (t('seo_desc_' + screen) || t('seo_desc_overview'));

    document.title = tabTitle;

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
    // Unknown URLs still render the start page; keep them out of the index.
    const robots = isKnownPath(window.location.pathname) ? 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1' : 'noindex, follow';
    setAttr('meta[name="robots"]', 'content', robots);
    setAttr('meta[name="googlebot"]', 'content', robots);
    setAttr('meta[name="bingbot"]', 'content', robots);
    // Pages with an English twin name each other (hreflang).
    syncAlternates(showsStart ? START_ALTERNATES : isDemo && !legalModal ? alternatesFor(pathOf(screen, true, 'de', ownDepot || DEFAULT_DEPOT)) : null);
  }, [screen, isDemo, depotId, hasData, legalModal, uiLang, t]);

  const clearAll = useCallback(() => {
    clearWorkspaceSession();
    clearDrafts();
    clearUndo();
    clearManualDraft();
    setVisitEpoch(value => value + 1);
    setRawHoldings(null);
    setSyncedAt(null);
    setIsDemo(false);
    live.reset();
    journalState.resetJournal();
    navigate('overview', false);
    try {
      ['port_v2', 'port_synced', 'live_prices_v1', 'live_updated_at_v1', 'live_updated_ts_v1'].forEach(k => localStorage.removeItem(k));
      ['port_snapshot_backup', 'port_snapshot_stamp', 'port_journal_backup'].forEach(k => localStorage.removeItem(k));
      localStorage.removeItem(ACCOUNTS_KEY);
      clearReminder();
      setAccountsState(readAccounts());
      Object.keys(localStorage).filter(k => k.startsWith('celex_workspace_v1:personal:')).forEach(k => localStorage.removeItem(k));
      localStorage.removeItem('sector_data_v4');
      forgetSymbols();
    } catch {}
  }, [live, navigate, journalState.resetJournal]);

  const clearCache = useCallback(() => {
    forgetSymbols();
  }, []);

  const showDepot = useCallback(id => {
    setRawHoldings(demoDepot(id).holdings);
    setSyncedAt('demo');
    setDepotId(id);
    setIsDemo(true);
  }, []);

  const loadDemo = useCallback((targetScreen = 'overview', id = DEFAULT_DEPOT) => {
    if (navigate(targetScreen, true, false, id) === false) return;
    showDepot(id);
    setOverlay(null);
  }, [navigate, showDepot]);

  // State transition covers button entry, direct links and browser history.
  // The ref also prevents a duplicate event under React StrictMode.
  const demoWasActive = useRef(false);
  useEffect(() => {
    if (isDemo && !demoWasActive.current) trackUsage('demo_started');
    demoWasActive.current = isDemo;
  }, [isDemo]);

  // Demo → own portfolio: leave the demo and land on the import step.
  const [importFocus, setImportFocus] = useState(false);
  const exitDemo = useCallback(() => {
    if (navigate('overview', false) === false) return;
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
  }, [live, navigate]);

  const startOwn = useCallback(() => {
    let own = false;
    try { own = !!JSON.parse(localStorage.getItem('port_v2') || 'null')?.length; } catch { own = false; }
    exitDemo();
    if (!own) setImportFocus(true);
  }, [exitDemo]);

  // Sync with browser back/forward: into the demo, out of it, or to another sample portfolio.
  const shownDepot = useRef(null);
  shownDepot.current = isDemo ? depotId : null;
  useEffect(() => {
    const onPop = () => {
      const { pathname } = window.location;
      const next = isDemoPath(pathname) ? depotFromPath(pathname) : null;
      if (next === shownDepot.current) return;
      if (next) { showDepot(next); return; }
      setIsDemo(false);
      try {
        const saved = localStorage.getItem('port_v2');
        setRawHoldings(saved ? JSON.parse(saved) : null);
        setSyncedAt(localStorage.getItem('port_synced') || null);
      } catch {
        setRawHoldings(null);
        setSyncedAt(null);
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [showDepot]);

  const [isGlobalDragging, setIsGlobalDragging] = useState(false);
  const [importError, setImportError] = useState(null);   // translation key
  const [errorColumns, setErrorColumns] = useState(null);   // the unreadable table, when its columns can be named
  const [pendingColumns, setPendingColumns] = useState(null);
  const [pendingImport, setPendingImport] = useState(null);
  const review = useHeld(pendingImport), hint = useHeld(importError), columnsRequest = useHeld(pendingColumns);
  // Stays until closed or the next import starts: the message names the next step.
  const showImportError = useCallback((key, columns = null) => { setErrorColumns(columns); setImportError(key); }, []);

  const restoreSnapshot = useCallback(() => {
    try {
      const snapshot = readSnapshot();
      if (!snapshot) return;
      const parsed = JSON.parse(snapshot.json), stamp = snapshot.stamp || null;
      localStorage.setItem('port_v2', snapshot.json);
      if (stamp) localStorage.setItem('port_synced', stamp); else localStorage.removeItem('port_synced');
      const journalBackup = localStorage.getItem('port_journal_backup');
      if (journalBackup) journalState.restorePersonalJournal(JSON.parse(journalBackup));
      live.reset();
      setHoldings(parsed, stamp);
      setIsDemo(false);
      navigate('overview', false);
    } catch {}
  }, [setHoldings, navigate, journalState, live]);

  const confirmImport = (rows, corrections) => {
    const stamp = new Date().toLocaleString('de-DE');
    try {
      const current = JSON.parse(localStorage.getItem('port_v2') || 'null');
      if (JSON.stringify(current || []) !== JSON.stringify(pendingImport.previous)) { showImportError('care_import_stale'); return; }
      persistPortfolioImport(rows, stamp);
    } catch { showImportError('journal_storage_error'); return; }
    trackUsage('portfolio_import_completed');
    if (pendingImport.source === 'manual') clearManualDraft();
    clearUndo();
    if (corrections && !writeWorkspace('personal', 'import.corrections', corrections)) showImportError('care_mapping_session');
    live.reset();
    setHoldings(rows, stamp);
    setIsDemo(false);
    setPendingImport(null);
    setOverlay(null);
    navigate('overview', false);
  };

  const toggleDensity = useCallback(() => {
    updateSettings(s => ({ ...s, density: s.density === 'compact' ? 'comfortable' : 'compact' }));
  }, [updateSettings]);

  const go = useCallback(next => {
    // No portfolio yet: show the screen with sample data instead of a dead end.
    if (!hasData && next !== 'overview') { loadDemo(next); return; }
    if (navigate(next) === false) return;
    setOverlay(null);
  }, [hasData, navigate, loadDemo]);

  const openWorkspace = useCallback((view, target) => {
    writeWorkspace(isDemo ? 'demo' : 'personal', 'history.view', view);
    setWorkspaceTarget(target);
    go('history');
  }, [isDemo, go]);

  useEffect(() => {
    if (!workspaceTarget || screen !== 'history') return;
    const root = document.getElementById('workspace-main');
    const reveal = () => {
      const target = document.getElementById(workspaceTarget);
      if (!target || target.closest('[hidden]')) return;
      observer.disconnect();
      for (let node = target; node && node !== root; node = node.parentElement) {
        if (node.tagName === 'DETAILS') node.open = true;
      }
      target.tabIndex = -1;
      target.scrollIntoView({ block: 'start' });
      target.focus({ preventScroll: true });
      setWorkspaceTarget(null);
    };
    const observer = new MutationObserver(reveal);
    if (root) observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    reveal();
    return () => observer.disconnect();
  }, [workspaceTarget, screen]);

  const reviewText = useCallback((read, text, name) => {
    setOverlay(null);
    const previous = JSON.parse(localStorage.getItem('port_v2') || 'null');
    setPendingImport({ ...read, id: performance.now(), text, name, source: importSource(text), previous: Array.isArray(previous) ? previous : [] });
  }, []);
  // What the columns mean is kept, so the next export with the same ones is read without asking.
  const applyColumns = (profile, read) => {
    const { text, name, table } = pendingColumns;
    const saved = writeWorkspace('personal', 'import.columns', rememberProfile(readWorkspace('personal', 'import.columns', {}), table.signature, profile));
    if (!saved) showImportError('journal_storage_error');
    setPendingColumns(null);
    reviewText(read, text, name);
  };

  const handleImportFile = useCallback(file => {
    const request = ++importGeneration.current;
    setImportError(null);
    const problem = validateImportFile(file);
    if (problem) { showImportError(problem); return; }
    const isPdf = /\.pdf$/i.test(file.name) || file.type === 'application/pdf';
    const reader = new FileReader();
    reader.onerror = () => showImportError('import_err_file');
    if (isPdf) {
      reader.onload = async ev => {
        if (request !== importGeneration.current) return;
        try {
          const { parsePortfolioPdf } = await import('./lib/pdf');
          const parsed = await parsePortfolioPdf(ev.target.result);
          if (request !== importGeneration.current) return;
          if (!parsed || !parsed.length) { showImportError('import_err_pdf_empty'); return; }
          setOverlay(null);
          const previous = JSON.parse(localStorage.getItem('port_v2') || 'null');
          setPendingImport({ rows: parsed, name: file.name, source: 'pdf-statements', mode: 'add', previous: Array.isArray(previous) ? previous : [] });
        } catch (err) {
          console.error('[Import] PDF error', err);
          showImportError('import_err_parse');
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      reader.onload = async ev => {
        try {
          const text = decodeText(ev.target.result);
          const { readImportFile } = await import('./lib/importFile');
          const read = readImportFile(text, readWorkspace('personal', 'import.columns', {}));
          if (request !== importGeneration.current) return;
          const columns = read.table && { id: performance.now(), text, name: file.name, table: read.table, unknown: true, kind: read.error === 'import_err_transactions' ? 'bookings' : undefined };
          if (read.kind) reviewText(read, text, file.name);
          else if (read.ask) { setOverlay(null); setPendingColumns(columns); }
          else showImportError(read.error, columns);
        } catch (err) {
          console.error('[Import] file error', err);
          showImportError('import_err_parse');
        }
      };
      reader.readAsArrayBuffer(file);
    }
  }, [showImportError, reviewText]);

  const openManualEntry = useCallback(() => setOverlay('manual'), []);
  const openAddPositions = useCallback(() => setOverlay('add'), []);
  // The help pages link to "/#import": to the import itself, not to the top of the start page.
  useEffect(() => {
    const arrive = () => {
      if (window.location.hash !== '#import') return;
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
      if (hasData) openAddPositions(); else setImportFocus(true);
    };
    arrive();
    window.addEventListener('hashchange', arrive);
    return () => window.removeEventListener('hashchange', arrive);
  }, [hasData, openAddPositions]);
  const submitManualEntry = useCallback(rows => {
    if (!rows.length) return;
    setOverlay(null);
    let previous = null;
    try { previous = JSON.parse(localStorage.getItem('port_v2') || 'null'); } catch { previous = null; }
    setPendingImport({ rows, name: t('manual_source'), source: 'manual', mode: 'add', previous: Array.isArray(previous) ? previous : [] });
  }, [t]);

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
    depotId, showDemo: loadDemo,
    defaultSort: settings.defaultSort,
    syncedAt,
    accountsState, switchAccount, createAccount, renameAccount, deleteAccount, restoreBackup, cashState, visitDigest, openWorkspace, navigate: go,
    setHoldings,
    updateHolding,
    deleteHolding,
    clearAll,
    ...live,
    ...journalState,
  }), [holdings, enriched, metrics, hasData, isDemo, depotId, loadDemo, syncedAt, setHoldings, updateHolding, deleteHolding, clearAll, live, settings.defaultSort, journalState, accountsState, cashState, switchAccount, createAccount, renameAccount, deleteAccount, restoreBackup, visitDigest, openWorkspace, go]);

  const Screen = SCREEN_COMPONENTS[screen] || OverviewScreen;
  const showImport = !hasData;
  // Phones show the screen itself first; help, data source and portfolios follow it.
  const below = isMobile && hasData;

  return (
    <LangCtx.Provider value={uiLang}>
      <CurrencyCtx.Provider value={settings.displayCurrency || 'EUR'}>
        <PrivacyCtx.Provider value={privacy}>
          <BreakpointCtx.Provider value={breakpoint}>
            <PortfolioCtx.Provider value={portfolio}>
              <div key={accountsState.active} className={`app-shell${screen === 'overview' ? ' app-shell--overview' : ''}${settings.privacyMode ? ' privacy-on' : ''}`}>
                <a className="skip-link" href="#workspace-main" onClick={() => document.getElementById('workspace-main')?.focus()}>{t('skip_content')}</a>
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
                  <div className="app-shell__scroll">
                    <div className="topbar">
                    <ContextBar
                      screen={showImport ? 'import' : screen}
                      isDemo={isDemo}
                      lang={uiLang}
                      onSwitchLang={showImport || isDemo ? switchLang : undefined}
                      onExitDemo={exitDemo}
                      onOpenGuide={openGuide}
                      onOpenCommand={() => setOverlay('command')}
                    />
                    {hasData && !isDemo && settings.showTicker && <div className="tickerband"><Ticker /></div>}
                    </div>
                    <main id="workspace-main" tabIndex={-1} className="app-shell__inner" aria-label={t('nav_' + screen)}>
                      <InputGuidance />
                      <ErrorBoundary>
                        {hasData && <ScreenIntro screen={screen} onImport={openAddPositions} brief={isMobile} />}
                        {hasData && <KpiBar />}
                        {hasData && <ScrollMemory screen={screen} />}
                        <SmoothScroll enabled={showImport} />
                        {hasData && <SaveNotice />}
                        {hasData && <DraftNotice />}
                        {below && !isDemo ? <QuoteWarning /> : hasData && <DataBasis onStartOwn={startOwn} screen={screen} lang={uiLang} />}
                        {!below && !isDemo && (hasData || accountsState.accounts.length > 1) && <AccountsPanel />}
                        <UndoBar key={isDemo ? depotId : accountsState.active} />
                        <Suspense fallback={<SkeletonPanel variant="rows" label={t('workspace_loading')} />}>
                        {showImport
                          ? <ImportScreen lang={uiLang} onLoadDemo={loadDemo} onOpenGuide={openGuide} onImportFile={handleImportFile} onManualEntry={openManualEntry} focusImport={importFocus} onFocusImportDone={() => setImportFocus(false)} />
                          : <Screen
                              onNavigate={go}
                              onOpenGuide={openGuide}
                              onOpenLegal={openLegal}
                              onOpenChangelog={() => setOverlay('changelog')}
                              pendingSearch={pendingTickerSearch}
                              onConsumeSearch={() => setPendingTickerSearch(null)}
                            />}
                        </Suspense>
                        {below && <section className="screen-intro"><ScreenHelp screen={screen} /></section>}
                        {below && !isDemo && <><DataBasis below /><AccountsPanel /></>}
                        {showImport && <details className="landing-restore"><summary>{t('landing_restore')}</summary><FullBackup /></details>}
                      </ErrorBoundary>
                    </main>
                    <Footer
                      currentScreen={showImport ? 'import' : screen}
                      hasData={hasData}
                      onNavigate={go}
                      onOpenLegal={openLegal}
                      onOpenGuide={openGuide}
                      onOpenSettings={section => { setSettingsSection(section || null); setOverlay('settings'); }}
                      onOpenChangelog={() => setOverlay('changelog')}
                      onOpenFeedback={() => setOverlay('feedback')}
                      onOpenShortcuts={() => setOverlay('shortcuts')}
                      onOpenCommand={() => setOverlay('command')}
                      onLoadDemo={loadDemo}
                      lang={uiLang}
                      onSwitchLang={switchLang}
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
                    onOpenLegal={openLegal}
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
                    onOpenCommand={() => setOverlay('command')}
                  />
                )}
              </div>

              <AnimatePresence>
                {isGlobalDragging && (
                  <motion.div key="drop" {...VEIL} className="global-drop-overlay">
                    <FileUp size={48} strokeWidth={1.5} className="global-drop-overlay__icon" />
                    <span className="global-drop-overlay__title">{t('global_drop_title')}</span>
                    <span className="global-drop-overlay__sub">{t('global_drop_sub')}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <StatsConsent />

              {hint && (
                <div key={hint} data-state={importError ? 'open' : 'closed'} className="cx-toast cx-toast--warning cx-toast--stack" role="alert">
                  <span>{t(hint)}</span>
                  <div className="cx-toast__actions">
                    {errorColumns && <button type="button" className="cx-btn cx-btn--sm cx-btn--primary" onClick={() => { setImportError(null); setPendingColumns(errorColumns); }}>{t('ipm_open')}</button>}
                    {hint === 'import_err_transactions' && hasData && (
                      <button type="button" className={`cx-btn cx-btn--sm${errorColumns ? '' : ' cx-btn--primary'}`} onClick={() => { setImportError(null); openWorkspace('transactions', 'transactions-panel'); }}>{t('import_err_open_transactions')}</button>
                    )}
                    {hint.startsWith('import_err_') && (
                      <button type="button" className={`cx-btn cx-btn--sm${errorColumns || (hint === 'import_err_transactions' && hasData) ? '' : ' cx-btn--primary'}`} onClick={() => { setImportError(null); openGuide(); }}>{t('import_err_open_guide')}</button>
                    )}
                    {['import_err_empty', 'import_err_parse', 'import_err_pdf_empty'].includes(hint) && (
                      <button type="button" className="cx-btn cx-btn--sm" onClick={() => { setImportError(null); openManualEntry(); }}>{t('import_err_manual')}</button>
                    )}
                    <button type="button" className="cx-btn cx-btn--sm cx-btn--ghost" onClick={() => setImportError(null)}>{t('import_err_dismiss')}</button>
                  </div>
                </div>
              )}


              <LazyOverlay when={overlay === 'settings'}>
                <SettingsPanel
                  open={overlay === 'settings'}
                  section={settingsSection}
                  onClose={() => { setOverlay(null); setSettingsSection(null); }}
                  settings={settings}
                  onChange={updateSettings}
                  onClearCache={clearCache}
                  onClearAll={clearAll}
                  onOpenBackup={() => { if (hasData) { writeWorkspace(isDemo ? 'demo' : 'personal', 'history.view', 'backup'); go('history'); } else requestAnimationFrame(() => document.getElementById('backup-panel')?.scrollIntoView({ block: 'start' })); }}
                  onRestoreSnapshot={restoreSnapshot}
                  onOpenLegal={openLegal}
                  onOpenChangelog={() => setOverlay('changelog')}
                />
              </LazyOverlay>
              {review && <LazyOverlay when><ImportReview key={review.id || review.name} open={!!pendingImport} pending={review} previous={review.previous} onCancel={() => setPendingImport(null)} onConfirm={confirmImport}
                onColumns={() => { setPendingImport(null); setPendingColumns({ ...pendingImport, id: performance.now() }); }}
                onManual={() => { setPendingImport(null); openManualEntry(); }}
                onTransactions={hasData && !isDemo ? () => { setPendingImport(null); openWorkspace('transactions', 'transactions-panel'); } : undefined} /></LazyOverlay>}
              {columnsRequest && <LazyOverlay when><ColumnMapper key={columnsRequest.id} open={!!pendingColumns} request={columnsRequest} hideValues={settings.privacyMode} onCancel={() => setPendingColumns(null)} onApply={applyColumns}
                onManual={() => { setPendingColumns(null); openManualEntry(); }} /></LazyOverlay>}
              <LazyOverlay when={overlay === 'guide'}>
                <GuidePanel
                  open={overlay === 'guide'}
                  initialBroker={guideBroker}
                  onClose={() => { setOverlay(null); setGuideBroker(null); }}
                  onImportFile={handleImportFile}
                  onManualEntry={openManualEntry}
                />
              </LazyOverlay>
              <LazyOverlay when={overlay === 'add'}>
                <AddPositions open={overlay === 'add'} onClose={() => setOverlay(null)} onImportFile={file => { setOverlay(null); handleImportFile(file); }} onManualEntry={openManualEntry} onOpenGuide={openGuide} />
              </LazyOverlay>
              <LazyOverlay when={overlay === 'manual'}>
                <ManualEntry key={accountsState.active} account={accountsState.active} open={overlay === 'manual'} onClose={() => setOverlay(null)} onSubmit={submitManualEntry} />
              </LazyOverlay>
              <LazyOverlay when={overlay === 'feedback'}>
                <FeedbackPanel open={overlay === 'feedback'} onClose={() => setOverlay(null)} settings={settings} />
              </LazyOverlay>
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
              <LazyOverlay when={overlay === 'shortcuts'}>
                <ShortcutsDialog open={overlay === 'shortcuts'} onClose={() => setOverlay(null)} />
              </LazyOverlay>
              <LazyOverlay when={overlay === 'command'}>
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
                    else if (act === 'add') openAddPositions();
                    else if (act === 'currency') updateSettings(s => ({ ...s, displayCurrency: s.displayCurrency === 'USD' ? 'EUR' : 'USD' }));
                  }}
                />
              </LazyOverlay>
              <LazyOverlay when={!!legalModal}>
                <LegalModal type={legalModal} lang={uiLang} onSwitchLang={switchLang} onSelectType={openLegal} onClose={() => openLegal(null)} />
              </LazyOverlay>
              <LazyOverlay when={overlay === 'changelog'}>
                <ChangelogModal open={overlay === 'changelog'} onClose={() => setOverlay(null)} />
              </LazyOverlay>
            </PortfolioCtx.Provider>
          </BreakpointCtx.Provider>
        </PrivacyCtx.Provider>
      </CurrencyCtx.Provider>
    </LangCtx.Provider>
  );
}
