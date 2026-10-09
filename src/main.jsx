import './styles/index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { PrimeReactProvider } from 'primereact/api';
import ErrorBoundary from './components/ErrorBoundary';
import App from './App';

createRoot(document.getElementById('app')).render(
  <StrictMode>
    {/* PrimeReact runs unstyled: no theme CSS, styling via `pt` / className. */}
    <PrimeReactProvider value={{ unstyled: true, ripple: false }}>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </PrimeReactProvider>
  </StrictMode>
);

// Dismiss Apple initial loading splash screen with smooth scale & blur transition
setTimeout(() => {
  const splash = document.getElementById('cx-apple-splash');
  if (splash) {
    splash.style.opacity = '0';
    splash.style.transform = 'scale(1.03)';
    splash.style.filter = 'blur(10px)';
    setTimeout(() => splash.remove(), 420);
  }
}, 120);

// Installable PWA + offline shell (production builds only).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
