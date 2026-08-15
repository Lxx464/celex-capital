const KEY = 'app_settings_v2';
const LEGACY_KEY = 'app_settings_v1';

export const DEFAULT_SETTINGS = {
  refreshInterval: 60,
  defaultSort: 'value',
  showTicker: true,
  density: 'comfortable',
  lang: 'en',
  privacyMode: false,
  displayCurrency: 'EUR',
};

/** Drop keys the app no longer knows (notably `theme`, removed with light mode). */
function sanitize(raw) {
  const out = { ...DEFAULT_SETTINGS };
  for (const k of Object.keys(DEFAULT_SETTINGS)) {
    if (raw[k] !== undefined) out[k] = raw[k];
  }
  if (out.density !== 'compact') out.density = 'comfortable';
  return out;
}

export function loadSettings() {
  try {
    const current = localStorage.getItem(KEY);
    if (current) return sanitize(JSON.parse(current));

    // One-time migration from v1. Portfolio keys are never touched.
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy) {
      const migrated = sanitize(JSON.parse(legacy));
      localStorage.setItem(KEY, JSON.stringify(migrated));
      localStorage.removeItem(LEGACY_KEY);
      return migrated;
    }
  } catch {}
  return { ...DEFAULT_SETTINGS };
}

export function saveSettings(s) {
  try { localStorage.setItem(KEY, JSON.stringify(sanitize(s))); } catch {}
}
