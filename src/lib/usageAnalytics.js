// Only fixed event names and fixed page metadata may leave this module.
const EVENTS = {
  demo_started: { url: '/demo', title: 'Celex demo' },
  portfolio_import_completed: { url: '/', title: 'Celex portfolio' },
};

function allowed() {
  try {
    return ['celexstrategy.com', 'www.celexstrategy.com'].includes(window.location.hostname)
      && !window.localStorage.getItem('umami.disabled')
      && ![window.navigator.doNotTrack, window.doNotTrack].includes('1')
      && ![window.navigator.doNotTrack, window.doNotTrack].includes('yes');
  } catch { return false; }
}

export function trackUsage(name) {
  if (!Object.hasOwn(EVENTS, name) || !allowed()) return;
  // The deferred tracker may still be loading on a direct demo entry.
  // Bounded retries are discarded after opt-out or if the tracker stays blocked.
  let attempts = 0;
  const send = () => {
    if (!allowed()) return;
    if (typeof window.umami?.track !== 'function') {
      if (++attempts < 30) window.setTimeout(send, 100);
      return;
    }
    try {
      const result = window.umami.track(({ hostname, language, screen, website }) => ({
        hostname, language, screen, website, name, ...EVENTS[name], referrer: '',
      }));
      // Analytics must never interrupt the application, including rejected sends.
      Promise.resolve(result).catch(() => {});
    } catch { /* tracker blocked or unavailable */ }
  };
  send();
}
