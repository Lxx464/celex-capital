import { useState, useEffect, useCallback, useRef } from 'react';
import { confirmDraftLeave } from './useFormDraft';
import { readWorkspace, writeWorkspace } from '../lib/workspace';
import { EN_PREFIX, langFromPath, startPathFor, stripLang } from '../lib/langPath';
import { hasSavedPortfolio } from '../lib/settings';

/**
 * Screen ↔ URL sync on the History API. No router dependency.
 *
 * `/demo` is an entry flag, not a screen. In demo mode every screen keeps
 * the prefix (`/demo/positionen`) so the URL stays honest about which mode
 * the app is in and a reload still lands in the demo portfolio. The English
 * demo has its own addresses (`/en/demo/positionen`, lib/langPath.js).
 */
export const SCREENS = [
  'overview', 'positions', 'history', 'allocation',
  'dividends', 'simulation', 'news',
];

const PATHS = {
  overview: '/',
  positions: '/positionen',
  history: '/verlauf',
  allocation: '/allokation',
  dividends: '/dividenden',
  simulation: '/simulation',
  news: '/news',
};

const BY_PATH = Object.fromEntries(Object.entries(PATHS).map(([k, v]) => [v, k]));

export const DEMO_PREFIX = '/demo';

export const LEGAL_ROUTES = {
  imprint: ['/impressum', '/imprint'],
  privacy: ['/datenschutz', '/privacy'],
  terms: ['/terms', '/nutzungsbedingungen', '/agb'],
};

/** nginx answers `/positionen/` like `/positionen`, so both must open the same screen. */
const trimSlash = pathname => (pathname || '/').replace(/\/+$/, '') || '/';

export function legalFromPath(pathname = typeof window !== 'undefined' ? window.location.pathname : '') {
  const p = trimSlash(pathname).toLowerCase();
  for (const [type, paths] of Object.entries(LEGAL_ROUTES)) {
    if (paths.includes(p)) return type;
  }
  return null;
}

export function pathToLegal(type) {
  if (type === 'imprint') return '/impressum';
  if (type === 'privacy') return '/datenschutz';
  if (type === 'terms') return '/terms';
  return '/';
}

export function isDemoPath(pathname) {
  const p = stripLang(pathname);
  return p === DEMO_PREFIX || p.startsWith(DEMO_PREFIX + '/');
}

/** A path as PATHS lists it, without the language and demo prefixes. */
const barePath = pathname => {
  const p = trimSlash(stripLang(pathname));
  return isDemoPath(p) ? p.slice(DEMO_PREFIX.length) || '/' : p;
};

export function screenFromPath(pathname) {
  return BY_PATH[barePath(pathname)] || 'overview';
}

/** True for every URL the app answers on purpose; anything else is a soft 404 for crawlers. */
export function isKnownPath(pathname) {
  return !!legalFromPath(pathname) || Object.hasOwn(BY_PATH, barePath(pathname));
}

export function pathOf(screen, demo = false, lang = 'de') {
  const bare = PATHS[screen] || '/';
  if (!demo) return bare;
  return (lang === 'en' ? EN_PREFIX : '') + DEMO_PREFIX + (bare === '/' ? '' : bare);
}

/** Address to open a screen at: without a portfolio the overview is the start page, which has one per language. */
const addressOf = (screen, demo, lang) => !demo && pathOf(screen) === '/' && !hasSavedPortfolio() ? startPathFor(lang) : pathOf(screen, demo, lang);

export function useRoute(demo = false, lang = 'de') {
  const acceptedPath = useRef(window.location.pathname);
  const [screen, setScreen] = useState(() => {
    const path = window.location.pathname;
    if (path === '/') {
      try {
        const saved = readWorkspace('personal', 'route', 'overview');
        const portfolio = JSON.parse(localStorage.getItem('port_v2'));
        if (portfolio?.length && SCREENS.includes(saved)) return saved;
      } catch {}
    }
    return screenFromPath(path);
  });

  useEffect(() => {
    try {
      if (demo) return;
      if (!JSON.parse(localStorage.getItem('port_v2'))?.length) return;
      writeWorkspace('personal', 'route', screen);
      if (window.location.pathname === '/' && screen !== 'overview') window.history.replaceState(null, '', pathOf(screen));
      acceptedPath.current = window.location.pathname;
    } catch {}
  }, [screen, demo]);

  useEffect(() => {
    const onPop = () => { if (!confirmDraftLeave()) { window.history.pushState(null, '', acceptedPath.current); return; } acceptedPath.current = window.location.pathname; setScreen(screenFromPath(window.location.pathname)); };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((next, demoOverride, skipDraftGuard = false) => {
    const d = demoOverride !== undefined ? demoOverride : demo;
    const path = addressOf(next, d, lang);
    if (!skipDraftGuard && window.location.pathname !== path && !confirmDraftLeave()) return false;
    setScreen(next);
    acceptedPath.current = path;
    if (window.location.pathname !== path) window.history.pushState(null, '', path);
    return true;
  }, [demo, lang]);

  return [screen, navigate];
}
