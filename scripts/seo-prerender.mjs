import fs from 'node:fs';
import path from 'node:path';
import { TRANSLATIONS } from '../src/data/translations.js';
import { alternatesFor, stripLang } from '../src/lib/langPath.js';
import { DEFAULT_DEPOT, DEMO_DEPOTS } from '../src/data/demoDepots.js';
import { shotPreload } from './boot-hero.mjs';
import { routeText } from './route-text.mjs';
import { EN_FALLBACK, EN_NOSCRIPT } from './start-en.mjs';

/**
 * Writes dist/<route>/index.html for every route that has its own content, so
 * crawlers that do not run JavaScript get the right title, description and
 * canonical instead of the start page's. The app sets the same values at
 * runtime (App.jsx); the wording comes from the translations of the address's
 * language (lib/langPath.js). nginx serves these files via
 * `try_files $uri/index.html`.
 */
const de = TRANSLATIONS.de;
const en = TRANSLATIONS.en;
const ORIGIN = 'https://celexstrategy.com';
const DEMO_SCREENS = [
  ['positionen', 'positions'], ['verlauf', 'history'], ['allokation', 'allocation'],
  ['dividenden', 'dividends'], ['simulation', 'simulation'],
];

/** The demo pages of one language; each has a twin in the other (hreflang). */
const demoRoutes = (tr, prefix, lang) => [
  { path: `${prefix}/demo`, title: tr.demo_meta_title, desc: tr.demo_meta_desc, lang, twins: true },
  ...DEMO_SCREENS.map(([slug, screen]) => ({
    path: `${prefix}/demo/${slug}`,
    title: `${tr['nav_' + screen]} – ${tr.demo_meta_title}`,
    desc: tr['seo_desc_' + screen],
    lang,
    twins: true,
  })),
  // Every further sample portfolio has a page of its own; its other screens do not (App.jsx).
  ...DEMO_DEPOTS.filter(d => d.id !== DEFAULT_DEPOT).map(({ id }) => ({
    path: `${prefix}/demo/${id}`, title: tr['demo_depot_title_' + id], desc: tr['demo_depot_desc_' + id], lang, twins: true,
  })),
];

export const SEO_ROUTES = [
  ...demoRoutes(de, '', 'de'),
  // The English pages: same app, English text and metadata (lib/langPath.js).
  { path: '/en', title: en.seo_title_overview, desc: en.seo_desc_overview, lang: 'en', twins: true },
  ...demoRoutes(en, '/en', 'en'),
  { path: '/impressum', title: de.seo_title_imprint, desc: de.seo_desc_imprint },
  { path: '/datenschutz', title: de.seo_title_privacy, desc: de.seo_desc_privacy },
  { path: '/terms', title: de.seo_title_terms, desc: de.seo_desc_terms },
];

const attr = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// index.html carries the start page's hreflang links (and a comment). A page
// with a twin gets its own set instead, any other route none.
const ALTERNATES = /<!-- The start page in each language[\s\S]*?-->\n(?:<link rel="alternate" hreflang="[^"]+" href="[^"]+" \/>\n)+/;
const alternateLinks = route => alternatesFor(stripLang(route))
  .map(([lang, href]) => `<link rel="alternate" hreflang="${lang}" href="${href}" />\n`).join('');

// The English pages also swap the language markers and the no-JS text.
const EN_SWAPS = [
  [/<html lang="de"/, '<html lang="en"'],
  [/(<meta property="og:locale" content=")de_DE(" \/>\n<meta property="og:locale:alternate" content=")en_US(")/, '$1en_US$2de_DE$3'],
  [/(<meta property="og:image:alt" content=")[^"]*(")/, '$1Celex Strategy – Free portfolio tracker for stocks, ETFs and dividends$2'],
  [/(<meta name="twitter:image:alt" content=")[^"]*(")/, '$1Celex Strategy – Portfolio tracker for stocks, ETFs &amp; dividends$2'],
  [/(<meta name="keywords" content=")[^"]*(")/, '$1portfolio tracker, free portfolio tracker, stock portfolio tracker, ETF tracker, dividend tracker, portfolio manager, CSV portfolio import, celex tracker, celex strategy$2'],
  [/(<div class="noscript-note">\s*)[^<]*?(\s*<\/div>)/, `$1${EN_NOSCRIPT}$2`],
];
const FALLBACK = /(<div id="app"><div id="app-fallback">\n)[\s\S]*?(\n<\/div><\/div>)/;
const JSON_LD = /(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/;

/** The questions of the start page (components/FAQSection.jsx) as structured data. */
export const faqEntities = tr => [1, 2, 3, 4].map(i => ({
  '@type': 'Question', name: tr['faq_q' + i], acceptedAnswer: { '@type': 'Answer', text: tr['faq_a' + i] },
}));

/** FAQ markup belongs where the questions stand: "/" and "/en", each in its language. */
function faqMarkup(html, route) {
  return html.replace(JSON_LD, (_, open, json, close) => {
    const data = JSON.parse(json);
    data['@graph'] = data['@graph'].filter(g => route === '/en' || g['@type'] !== 'FAQPage')
      .map(g => (g['@type'] === 'FAQPage' ? { ...g, '@id': ORIGIN + '/en#faq', inLanguage: 'en', mainEntity: faqEntities(en) } : g));
    return `${open}\n${JSON.stringify(data, null, 2).replace(/</g, '\\u003c')}\n${close}`;
  });
}

export function renderRoute(html, { path: route, title, desc, lang, twins }) {
  const url = ORIGIN + route;
  if (lang === 'en') {
    for (const [re, to] of EN_SWAPS) {
      if (!re.test(html)) throw new Error(`seo-prerender: ${re} not found in index.html`);
      html = html.replace(re, to);
    }
  }
  // Every page but the start page says its own thing before the JavaScript.
  const body = routeText(route, lang) || (lang === 'en' ? EN_FALLBACK : null);
  if (!FALLBACK.test(html)) throw new Error('seo-prerender: #app-fallback not found in index.html');
  if (body) html = html.replace(FALLBACK, (_, open, close) => open + body + close);
  html = faqMarkup(html, route);
  // The start picture is only on the start page, in its language (scripts/boot-hero.mjs).
  html = html.replace(shotPreload('de'), route === '/en' ? shotPreload('en') : '');
  if (!ALTERNATES.test(html)) throw new Error('seo-prerender: hreflang links not found in index.html');
  html = html.replace(ALTERNATES, twins ? alternateLinks(route) : '');
  const swaps = [
    [/<title>[^<]*<\/title>/, `<title>${attr(title)}</title>`],
    [/(<meta name="description" content=")[^"]*(")/, `$1${attr(desc)}$2`],
    [/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`],
    [/(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`],
    [/(<meta property="og:title" content=")[^"]*(")/, `$1${attr(title)}$2`],
    [/(<meta property="og:description" content=")[^"]*(")/, `$1${attr(desc)}$2`],
    [/(<meta name="twitter:url" content=")[^"]*(")/, `$1${url}$2`],
    [/(<meta name="twitter:title" content=")[^"]*(")/, `$1${attr(title)}$2`],
    [/(<meta name="twitter:description" content=")[^"]*(")/, `$1${attr(desc)}$2`],
    // The no-JS fallback heading names the page instead of repeating the start page.
    [/(<div id="app-fallback">\s*<h1>)[^<]*(<\/h1>)/, `$1${attr(title.replace(/ \| Celex$/, ''))}$2`],
  ];
  for (const [re, to] of swaps) {
    if (!re.test(html)) throw new Error(`seo-prerender: ${re} not found in index.html`);
    html = html.replace(re, to);
  }
  return html;
}

export default function seoPrerender() {
  let outDir = 'dist';
  return {
    name: 'celex-seo-prerender',
    apply: 'build',
    configResolved(config) { outDir = path.resolve(config.root, config.build.outDir); },
    closeBundle() {
      const html = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8');
      for (const route of SEO_ROUTES) {
        const dir = path.join(outDir, route.path);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'index.html'), renderRoute(html, route));
      }
    },
  };
}
