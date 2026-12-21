/**
 * Language start pages. "/" is the German start page (and the default for
 * every other language, chosen by the browser or a saved setting); "/en" is
 * the same start page, always in English, so search engines get one URL per
 * language (hreflang in index.html, sitemap.xml). Nothing redirects: a
 * visitor only lands on /en through a link, and only a language the visitor
 * picks moves the address between "/" and "/en".
 * public/boot.js and nginx (deploy/nginx.conf) know the same path.
 */
export const LANG_START_PATHS = { en: '/en' };

/** Language a URL asks for, or null. Only the bare start path counts. */
export function langFromPath(pathname = '') {
  const p = String(pathname || '').replace(/\/+$/, '');
  for (const [lang, path] of Object.entries(LANG_START_PATHS)) if (p === path) return lang;
  return null;
}

/** Start-page address for a language: "/en" for English, "/" for the others. */
export const startPathFor = lang => LANG_START_PATHS[lang] || '/';

/** The static CSV import guide: German for German, English for every other language. */
export const csvHelpFor = lang => lang === 'de'
  ? { href: '/hilfe/portfolio-csv-import/', hrefLang: 'de' }
  : { href: '/en/help/import-portfolio-csv/', hrefLang: 'en' };

/** True for "/" and every language start page. */
export const isStartPath = pathname => (pathname || '/') === '/' || !!langFromPath(pathname);

const ORIGIN = 'https://celexstrategy.com';

/** The start page's language versions, as index.html lists them (hreflang). */
export const START_ALTERNATES = [
  ['de', ORIGIN + '/'],
  ['en', ORIGIN + '/en'],
  ['x-default', ORIGIN + '/'],
];

/**
 * hreflang belongs to the start page only: keep the links while it shows,
 * drop them on every other page (a demo screen has no English twin).
 */
export function syncStartAlternates(show, doc = document) {
  const links = doc.querySelectorAll('link[rel="alternate"][hreflang]');
  if (!show) { links.forEach(el => el.remove()); return; }
  if (links.length) return;
  const canonical = doc.querySelector('link[rel="canonical"]');
  for (const [lang, href] of START_ALTERNATES) {
    const el = doc.createElement('link');
    el.rel = 'alternate';
    el.hreflang = lang;
    el.href = href;
    doc.head.insertBefore(el, canonical ? canonical.nextSibling : null);
  }
}
