import './styles/index.css';
import './lib/sentry';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { PrimeReactProvider } from 'primereact/api';
import { MotionConfig } from 'motion/react';
import ErrorBoundary from './components/ErrorBoundary';
import App from './App';
import { loadSettings } from './lib/settings';
import { loadLang } from './lib/i18n';

// Only the active language is downloaded (lib/i18n.js); boot.js has
// usually preloaded its chunk alongside this one. If it cannot load, render
// anyway: t() falls back to the keys rather than leaving a blank page.
loadLang(loadSettings().lang).catch(() => {}).then(() => createRoot(document.getElementById('app')).render(
  <StrictMode>
    {/* PrimeReact runs unstyled: no theme CSS, styling via `pt` / className. */}
    <PrimeReactProvider value={{ unstyled: true, ripple: false }}>
      {/* Framer Motion honours prefers-reduced-motion for every motion.* below. */}
      <MotionConfig reducedMotion="user">
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
      </MotionConfig>
    </PrimeReactProvider>
  </StrictMode>
)).then(() => {
  // Dismiss the loading splash as soon as React has painted the first frame.
  requestAnimationFrame(() => {
    const splash = document.getElementById('cx-apple-splash');
    if (!splash) return;
    splash.style.opacity = '0';
    setTimeout(() => splash.remove(), 160);
  });
  // The static start-page copy (public/boot.js) sits where React's hero now
  // is; one more frame lets the hero's layout effects settle before it fades.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const boot = document.getElementById('cx-boot');
    if (!boot) return;
    // Clicks go to the app beneath while the copy fades.
    boot.style.pointerEvents = 'none';
    boot.style.opacity = '0';
    setTimeout(() => boot.remove(), 160);
  }));
});

// Installable PWA + offline shell (production builds only).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then(reg => {
        // The first visit loads its chunks before the worker controls the
        // page; hand it their URLs so the next visit starts from the cache.
        const urls = performance.getEntriesByType('resource').map(e => e.name)
          .filter(u => u.startsWith(location.origin));
        reg.active?.postMessage({ type: 'cache', urls });
      })
      .catch(() => {});
  });
}
