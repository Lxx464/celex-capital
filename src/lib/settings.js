import { langFromPath } from './langPath';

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

const SUPPORTED_LANGS = ['de', 'en', 'zh'];

/** First supported browser language (de, en, zh); English otherwise. */
export function browserLang(languages = typeof navigator !== 'undefined' ? (navigator.languages?.length ? navigator.languages : [navigator.language]) : []) {
  for (const tag of languages || []) {
    const base = String(tag || '').toLowerCase().split('-')[0];
    if (SUPPORTED_LANGS.includes(base)) return base;
  }
  return DEFAULT_SETTINGS.lang;
}

/** True once this browser holds an own portfolio. */
export function hasSavedPortfolio() {
  try { return !!JSON.parse(localStorage.getItem('port_v2') || 'null')?.length; } catch { return false; }
}

/**
 * Language before anything is saved. A visitor gets the language of the
 * address, German outside /en (lib/langPath.js says why); only Chinese, which
 * has no address of its own, still follows the browser. Whoever already keeps
 * a portfolio here never saw that rule and keeps the browser's language.
 * public/boot.js decides the same way before the app loads.
 */
export function unsavedLang() {
  const browser = browserLang();
  return hasSavedPortfolio() || browser === 'zh' ? browser : 'de';
}

/**
 * Saved settings; on an English address (/en, /en/demo) English is shown
 * instead, without saving it: the URL decides what this page shows, the
 * saved choice still applies everywhere else.
 */
export function loadSettings(pathname = typeof window !== 'undefined' ? window.location.pathname : '/') {
  const s = readSettings();
  const urlLang = langFromPath(pathname);
  return urlLang ? { ...s, lang: urlLang } : s;
}

function readSettings() {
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
  return { ...DEFAULT_SETTINGS, lang: unsavedLang() };
}

/** Save what is shown unless the visitor has saved settings already. */
export function keepSettings(s) {
  try { if (!localStorage.getItem(KEY)) saveSettings(s); } catch {}
}

export function saveSettings(s) {
  try { localStorage.setItem(KEY, JSON.stringify(sanitize(s))); } catch {}
}
