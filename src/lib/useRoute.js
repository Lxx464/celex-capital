import { useState, useEffect, useCallback } from 'react';

/**
 * Screen ↔ URL sync on the History API. No router dependency.
 * `/demo` is not a screen — it is an entry flag handled by App.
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

export function screenFromPath(pathname) {
  return BY_PATH[pathname] || 'overview';
}

export function pathOf(screen) {
  return PATHS[screen] || '/';
}

export function useRoute() {
  const [screen, setScreen] = useState(() => {
    const p = window.location.pathname;
    return p === '/demo' ? 'overview' : screenFromPath(p);
  });

  useEffect(() => {
    const onPop = () => setScreen(screenFromPath(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((next) => {
    setScreen(next);
    const path = pathOf(next);
    if (window.location.pathname !== path && window.location.pathname !== '/demo') {
      window.history.pushState(null, '', path);
    }
  }, []);

  return [screen, navigate];
}
