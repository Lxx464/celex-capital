/* Celex service worker — installable app shell, offline after first visit.
   Portfolio data never passes through here: it lives in localStorage.
   - Navigations: network first, cached shell when offline.
   - /assets/* (content-hashed) and /fonts/*: cache first.
   - Quotes (/yf1, /yf2), /api and cross-origin requests: never cached.
   - First visit: the page is not yet controlled while it loads its chunks,
     so it posts their URLs once the worker is active (message 'cache').
   - Unhashed files (critical.css, boot.js) are linked with ?v=<hash> by the
     build, so a cached copy never outlives a change. */
const VERSION = 'celex-v5';
const SHELL = ['/', '/manifest.json', '/critical.css', '/celex-mark.svg', '/icon-512.png', '/icon-48.png', '/favicon.ico'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Hashed assets from older builds pile up across deploys; keep the newest 150.
const trim = async () => {
  const cache = await caches.open(VERSION);
  const assets = (await cache.keys()).filter(k => new URL(k.url).pathname.startsWith('/assets/'));
  await Promise.all(assets.slice(0, Math.max(0, assets.length - 150)).map(k => cache.delete(k)));
};

const cacheable = pathname => pathname.startsWith('/assets/') || pathname.startsWith('/fonts/') || pathname === '/critical.css' || pathname === '/boot.js';

// URLs the page loaded before this worker controlled it. Same origin and
// cacheable paths only; anything else in the message is ignored.
self.addEventListener('message', event => {
  if (event.data?.type !== 'cache' || !Array.isArray(event.data.urls)) return;
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    for (const raw of event.data.urls.slice(0, 200)) {
      let url;
      try { url = new URL(raw, self.location.origin); } catch { continue; }
      if (url.origin !== self.location.origin || !cacheable(url.pathname)) continue;
      if (await cache.match(url.href)) continue;
      try { const res = await fetch(url.href); if (res.ok) await cache.put(url.href, res); } catch {}
    }
    await trim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (/^\/(yf1|yf2|api)\//.test(url.pathname)) return;

  // Standalone pages (guides, calculators, sample portfolios, comparison) are not the SPA
  // shell, including their downloads. Never store their HTML as '/' or show
  // the app in their place while offline.
  if (/^\/(hilfe|en\/help|rechner|en\/calculators|beispieldepots|en\/sample-portfolios|parqet-alternative|en\/parqet-alternative|depot-tracker-ohne-anmeldung|en\/portfolio-tracker-without-account)(\/|$)/.test(url.pathname)) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(res => {
          // The English pages ("/en", "/en/demo…") must not become the shell of the others.
          if (res.ok && !/^\/en(\/|$)/.test(url.pathname)) { const copy = res.clone(); caches.open(VERSION).then(c => c.put('/', copy)); }
          return res;
        })
        .catch(() => caches.match('/'))
    );
    return;
  }

  if (cacheable(url.pathname)) {
    event.respondWith(
      caches.match(request).then(hit => hit || fetch(request).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(request, copy)).then(trim); }
        return res;
      }))
    );
  }
});
