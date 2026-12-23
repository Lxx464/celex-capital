/**
 * One URL per language, so search engines get one language per URL.
 *
 * "/" and "/demo…" are German, "/en" and "/en/demo…" are the same pages in
 * English (hreflang in index.html, scripts/seo-prerender.mjs, sitemap.xml).
 * The address decides, not the browser: Google renders every page with an
 * English browser, so a "/" that followed the browser was indexed in English
 * and the German start page did not exist for it. A language the visitor has
 * saved still wins everywhere except on the /en addresses.
 * Nothing redirects: a visitor changes language through a link.
 * public/boot.js and nginx (deploy/nginx.conf) know the same paths.
 */
export const EN_PREFIX = '/en';

/** "/en" or an English demo address. The guides under /en/help/ are static files, not the app. */
const EN_APP_PATH = /^\/en(?:\/demo(?:\/.*)?)?\/?$/;

/** Language an app URL asks for, or null when the address does not name one. */
export const langFromPath = (pathname = '') => (EN_APP_PATH.test(String(pathname || '')) ? 'en' : null);

/** The path without its language prefix: "/en/demo/verlauf" → "/demo/verlauf", "/en" → "/". */
export const stripLang = pathname => (langFromPath(pathname) ? String(pathname).slice(EN_PREFIX.length) || '/' : pathname || '/');

/** Start-page address for a language: "/en" for English, "/" for the others. */
export const startPathFor = lang => (lang === 'en' ? EN_PREFIX : '/');

/** The static import guides: German for German, English for every other language. */
export const GUIDE_PATHS = {
  tr: { de: '/hilfe/trade-republic-depot-importieren/', en: '/en/help/import-trade-republic/' },
  scalable: { de: '/hilfe/scalable-capital-depot-importieren/', en: '/en/help/import-scalable-capital/' },
  comdirect: { de: '/hilfe/comdirect-depot-importieren/', en: '/en/help/import-comdirect/' },
  consorsbank: { de: '/hilfe/consorsbank-depot-importieren/', en: '/en/help/import-consorsbank/' },
  smartbroker: { de: '/hilfe/smartbroker-plus-depot-importieren/', en: '/en/help/import-smartbroker-plus/' },
  ibkr: { de: '/hilfe/interactive-brokers-depot-importieren/', en: '/en/help/import-interactive-brokers/' },
  csv: { de: '/hilfe/portfolio-csv-import/', en: '/en/help/import-portfolio-csv/' },
  all: { de: '/hilfe/', en: '/en/help/' },
};

/** Link props (href, hrefLang) of a static guide, or null for a broker without one. */
export function guideLink(id, lang) {
  if (!Object.hasOwn(GUIDE_PATHS, id)) return null;
  const hrefLang = lang === 'de' ? 'de' : 'en';
  return { href: GUIDE_PATHS[id][hrefLang], hrefLang };
}

export const csvHelpFor = lang => guideLink('csv', lang);

/** The other static pages: calculators and the sample portfolios of the demo. */
export const PAGE_PATHS = {
  calculators: { de: '/rechner/', en: '/en/calculators/' },
  depots: { de: '/beispieldepots/', en: '/en/sample-portfolios/' },
};

/** Link props of such a page, in the same way as guideLink. */
export function pageLink(id, lang) {
  const hrefLang = lang === 'de' ? 'de' : 'en';
  return { href: PAGE_PATHS[id][hrefLang], hrefLang };
}

/** True for "/" and every language start page. */
export const isStartPath = pathname => stripLang(pathname).replace(/\/+$/, '') === '';

const ORIGIN = 'https://celexstrategy.com';

/** hreflang set of a page that exists in both languages; English serves everyone else. */
export const alternatesFor = path => {
  const en = EN_PREFIX + (path === '/' ? '' : path);
  return [['de', ORIGIN + path], ['en', ORIGIN + en], ['x-default', ORIGIN + en]];
};

/** The start page's language versions, as index.html lists them (hreflang). */
export const START_ALTERNATES = alternatesFor('/');

/** Set the page's hreflang links; null for a page with a single address (legal pages, an own portfolio). */
export function syncAlternates(list, doc = document) {
  const links = [...doc.querySelectorAll('link[rel="alternate"][hreflang]')];
  const wanted = list || [];
  if (links.length === wanted.length && links.every((el, i) => el.hreflang === wanted[i][0] && el.getAttribute('href') === wanted[i][1])) return;
  links.forEach(el => el.remove());
  const canonical = doc.querySelector('link[rel="canonical"]');
  const before = canonical ? canonical.nextSibling : null;
  for (const [lang, href] of wanted) {
    const el = doc.createElement('link');
    el.rel = 'alternate';
    el.hreflang = lang;
    el.href = href;
    doc.head.insertBefore(el, before);
  }
}
