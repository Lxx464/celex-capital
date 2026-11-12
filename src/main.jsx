import './styles/index.css';
import './lib/sentry';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { PrimeReactProvider } from 'primereact/api';
import { MotionConfig } from 'motion/react';
import ErrorBoundary from './components/ErrorBoundary';
import App from './App';

createRoot(document.getElementById('app')).render(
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
);

// Dismiss the loading splash as soon as React has painted the first frame.
requestAnimationFrame(() => {
  const splash = document.getElementById('cx-apple-splash');
  if (!splash) return;
  splash.style.opacity = '0';
  setTimeout(() => splash.remove(), 160);
});

// Installable PWA + offline shell (production builds only).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
