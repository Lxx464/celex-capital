import { useState, useEffect, useCallback } from 'react';
import { readWorkspace, writeWorkspace } from '../lib/workspace';

/**
 * Screen ↔ URL sync on the History API. No router dependency.
 *
 * `/demo` is an entry flag, not a screen. In demo mode every screen keeps
 * the prefix (`/demo/positionen`) so the URL stays honest about which mode
 * the app is in and a reload still lands in the demo portfolio.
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

export function isDemoPath(pathname) {
  return pathname === DEMO_PREFIX || pathname.startsWith(DEMO_PREFIX + '/');
}

export function screenFromPath(pathname) {
  const bare = isDemoPath(pathname) ? pathname.slice(DEMO_PREFIX.length) || '/' : pathname;
  return BY_PATH[bare] || 'overview';
}

export function pathOf(screen, demo = false) {
  const bare = PATHS[screen] || '/';
  if (!demo) return bare;
  return bare === '/' ? DEMO_PREFIX : DEMO_PREFIX + bare;
}

export function useRoute(demo = false) {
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
    } catch {}
  }, [screen, demo]);

  useEffect(() => {
    const onPop = () => setScreen(screenFromPath(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((next, demoOverride) => {
    setScreen(next);
    const d = demoOverride !== undefined ? demoOverride : demo;
    const path = pathOf(next, d);
    if (window.location.pathname !== path) window.history.pushState(null, '', path);
  }, [demo]);

  return [screen, navigate];
}
