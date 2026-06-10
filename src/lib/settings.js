const SUPPORTED_LANGS = ['de', 'en', 'zh'];

function detectLang() {
  const primary = (navigator.language || 'en').split('-')[0].toLowerCase();
  return SUPPORTED_LANGS.includes(primary) ? primary : 'en';
}

export const DEFAULT_SETTINGS = {
  refreshInterval: 60,
  defaultSort: 'value',
  showTicker: true,
  theme: 'auto',
  lang: detectLang(),
  privacyMode: false,
  displayCurrency: 'EUR',
};

export function loadSettings() {
  try {
    const s = localStorage.getItem('app_settings_v1');
    return s ? { ...DEFAULT_SETTINGS, ...JSON.parse(s) } : { ...DEFAULT_SETTINGS };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(s) {
  try { localStorage.setItem('app_settings_v1', JSON.stringify(s)); } catch {}
}
