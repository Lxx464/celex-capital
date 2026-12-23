import { TRANSLATIONS } from '../src/data/translations.js';
import { demoDepot } from '../src/data/demoDepots.js';
import { demoDividends } from '../src/data/demoDepotDividends.js';
import { classifyAsset } from '../src/lib/assetClass.js';

/**
 * What the demo and the legal pages say before the JavaScript, for visitors
 * without it and for crawlers that do not render: the page's own text, not
 * the start page's. The figures come from the sample portfolios and the legal
 * texts from the translations, so nothing has to be kept in step by hand.
 * scripts/seo-prerender.mjs writes it into dist/<route>/index.html.
 */
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const LOCALE = { de: 'de-DE', en: 'en-US' };
const pick = (lang, de, en) => (lang === 'en' ? en : de);
const euro = (n, lang) => new Intl.NumberFormat(LOCALE[lang], { style: 'currency', currency: 'EUR' }).format(n);
const number = (n, lang) => new Intl.NumberFormat(LOCALE[lang], { maximumFractionDigits: 4 }).format(n);
const percent = (n, lang) => new Intl.NumberFormat(LOCALE[lang], { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n);
const sum = (list, key) => list.reduce((s, x) => s + x[key], 0);

const table = (head, rows) => `<div class="fb-table"><table><thead><tr>${head.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>
${rows.map(([first, ...rest]) => `<tr><th scope="row">${esc(first)}</th>${rest.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('\n')}
</tbody></table></div>`;
const section = (title, body) => `<section class="fb-sec">\n<h2>${esc(title)}</h2>\n${body}\n</section>`;
const text = s => `<p>${esc(s)}</p>`;

const LINKS = {
  de: [
    ['/', 'Startseite'], ['/demo', 'Demo'], ['/demo/positionen', 'Positionen'], ['/demo/verlauf', 'Verlauf'], ['/demo/allokation', 'Allokation'],
    ['/demo/dividenden', 'Dividenden'], ['/demo/simulation', 'Simulation'], ['/beispieldepots/', 'Alle Beispieldepots'], ['/rechner/', 'Rechner'], ['/hilfe/', 'Import-Anleitungen'],
  ],
  en: [
    ['/en', 'Start page'], ['/en/demo', 'Demo'], ['/en/demo/positionen', 'Positions'], ['/en/demo/verlauf', 'History'], ['/en/demo/allokation', 'Allocation'],
    ['/en/demo/dividenden', 'Dividends'], ['/en/demo/simulation', 'Simulation'], ['/en/sample-portfolios/', 'All sample portfolios'], ['/en/calculators/', 'Calculators'], ['/en/help/', 'Import guides'],
  ],
};
const nav = (lang, current) => `<nav aria-label="${pick(lang, 'Seitenbereiche', 'Sections')}">\n${LINKS[lang].filter(([href]) => href !== current)
  .map(([href, name]) => `  <a href="${href}">${name}</a>`).join('\n')}\n</nav>`;

const holdingsTable = (depot, lang) => {
  const total = sum(depot.holdings, 'value');
  return table(
    pick(lang, ['Position', 'Stück', 'Kaufkurs', 'Kurs', 'Wert', 'Gewinn/Verlust', 'Anteil'], ['Position', 'Quantity', 'Buy price', 'Price', 'Value', 'Gain/loss', 'Share']),
    [...depot.holdings].sort((a, b) => b.value - a.value).map(h => [h.name, number(h.qty, lang), euro(h.buyPrice, lang), euro(h.price, lang), euro(h.value, lang), euro(h.gainEur, lang), percent(h.value / total, lang)]),
  );
};

const totals = (depot, lang) => {
  const value = sum(depot.holdings, 'value'), gain = sum(depot.holdings, 'gainEur'), cost = sum(depot.holdings, 'buyCost');
  return pick(lang,
    `Das Beispieldepot enthält ${depot.holdings.length} Positionen im Wert von ${euro(value, lang)}. Seit dem Kauf sind das ${euro(gain, lang)} oder ${percent(gain / cost, lang)}.`,
    `The sample portfolio holds ${depot.holdings.length} positions worth ${euro(value, lang)}. That is ${euro(gain, lang)} or ${percent(gain / cost, lang)} since purchase.`);
};

const dividendsTable = (depot, lang) => {
  const rows = demoDividends(depot.id), total = sum(rows, 'annualTotal');
  return text(pick(lang,
    `Erwartete Ausschüttungen im Jahr: ${euro(total, lang)} vor Steuern. Das sind ${percent(total / sum(depot.holdings, 'value'), lang)} des Depotwerts.`,
    `Expected payouts per year: ${euro(total, lang)} before tax. That is ${percent(total / sum(depot.holdings, 'value'), lang)} of the portfolio value.`))
    + '\n' + table(pick(lang, ['Position', 'Je Stück im Jahr', 'Im Jahr', 'Rendite'], ['Position', 'Per share and year', 'Per year', 'Yield']),
      rows.map(d => [d.name, euro(d.annualDiv, lang), euro(d.annualTotal, lang), percent(d.divYield, lang)]));
};

const allocation = (depot, lang) => {
  const total = sum(depot.holdings, 'value'), classes = {};
  for (const h of depot.holdings) { const c = classifyAsset(h); classes[c] = (classes[c] || 0) + h.value; }
  const top = [...depot.holdings].sort((a, b) => b.value - a.value)[0];
  return table(pick(lang, ['Anlageklasse', 'Wert', 'Anteil'], ['Asset class', 'Value', 'Share']),
    Object.entries(classes).sort((a, b) => b[1] - a[1]).map(([c, v]) => [TRANSLATIONS[lang][c] || c, euro(v, lang), percent(v / total, lang)]))
    + '\n' + text(pick(lang, `Die größte Position ist ${top.name} mit ${percent(top.value / total, lang)}.`, `The largest position is ${top.name} with ${percent(top.value / total, lang)}.`));
};

const SAMPLE = {
  de: 'Alle Zahlen sind Beispieldaten und keine Empfehlung. Die interaktive Demo braucht JavaScript, aber kein Konto. Eigene Depots liest Celex im Browser ein und speichert sie dort.',
  en: 'All figures are sample data and not a recommendation. The interactive demo needs JavaScript but no account. Celex reads your own portfolios in the browser and stores them there.',
};

const VIEWS = {
  positionen: (d, l) => text(pick(l,
    'Die Seite Positionen listet jede Aktie und jeden ETF mit Stückzahl, Kaufkurs, aktuellem Kurs, Wert und Gewinn. Du kannst suchen, sortieren und nach Anlageklasse filtern.',
    'The Positions page lists every stock and ETF with quantity, buy price, current price, value and gain. You can search, sort and filter by asset class.')) + '\n' + holdingsTable(d, l),
  verlauf: (d, l) => text(pick(l,
    'Der Verlauf zeigt, wie sich der Wert eines Depots über eine Woche, einen Monat, drei Monate, ein Jahr oder den ganzen Zeitraum entwickelt hat. Im eigenen Depot kannst du ihn mit dem S&P 500, dem MSCI World oder einer eigenen Mischung vergleichen und Käufe, Verkäufe und Einzahlungen erfassen.',
    'History shows how the value of a portfolio has changed over a week, a month, three months, a year or the whole period. In your own portfolio you can compare it with the S&P 500, the MSCI World or your own mix, and record buys, sells and deposits.'))
    + '\n' + text(totals(d, l)) + '\n' + text(pick(l, 'Der Verlauf der Demo ist ausgedacht. Im eigenen Depot berechnet Celex ihn aus früheren Kursen, bis genug eigene Stände gespeichert sind.', 'The history in the demo is made up. In your own portfolio Celex estimates it from past prices until enough of your own values are stored.')),
  allokation: (d, l) => text(pick(l,
    'Die Allokation zeigt, wie sich ein Depot auf Anlageklassen, Regionen, Branchen und einzelne Werte verteilt. So siehst du, ob ein Land oder eine Aktie zu viel Gewicht hat.',
    'Allocation shows how a portfolio is spread across asset classes, regions, sectors and single holdings, so you can see whether one country or one stock weighs too much.')) + '\n' + allocation(d, l),
  dividenden: (d, l) => text(pick(l,
    'Die Dividendenseite rechnet aus, wie viel ein Depot im Jahr und in jedem Monat ausschüttet, und zeigt die Rendite je Position.',
    'The Dividends page works out how much a portfolio pays per year and in each month, and shows the yield of every position.')) + '\n' + dividendsTable(d, l),
  simulation: (d, l) => text(pick(l,
    'Die Simulation rechnet hoch, was aus einem Depot mit monatlicher Sparrate, Laufzeit und angenommener Rendite werden kann. Kosten, Inflation und Dividenden lassen sich dazuschalten, und du siehst einen vorsichtigen und einen optimistischen Fall daneben.',
    'The simulation projects what a portfolio may grow to with a monthly savings rate, a duration and an assumed return. Costs, inflation and dividends can be added, with a cautious and an optimistic case beside it.'))
    + '\n' + text(pick(l, 'Das Ergebnis ist eine Rechnung mit deinen Annahmen und keine Vorhersage.', 'The result is a calculation with your assumptions, not a prediction.'))
    + `\n<p><a href="${pick(l, '/rechner/etf-sparplanrechner/', '/en/calculators/savings-plan/')}">${pick(l, 'Zum ETF-Sparplanrechner', 'Open the savings plan calculator')}</a></p>`,
};

/** `path` without its language prefix: "/demo", "/demo/verlauf" or "/demo/etf-depot". */
function demoText(path, lang) {
  const slug = path.split('/')[2] || '', d = TRANSLATIONS[lang];
  const view = VIEWS[slug], depot = demoDepot(view ? undefined : slug);
  const body = view ? view(depot, lang)
    : [text(totals(depot, lang)), holdingsTable(depot, lang), dividendsTable(depot, lang)].join('\n');
  const intro = slug && !view ? d['demo_depot_desc_' + slug] : view ? '' : pick(lang,
    'So sieht ein Depot in Celex Tracker aus: Wert, Gewinn, Verteilung, Verlauf und Dividenden auf einen Blick. Die Demo öffnet sich ohne Anmeldung.',
    'This is what a portfolio looks like in Celex Tracker: value, gain, allocation, history and dividends at a glance. The demo opens without an account.');
  const current = (lang === 'en' ? '/en' : '') + path;
  return ['<h1></h1>', intro && text(intro), nav(lang, current), section(view ? pick(lang, 'Was diese Seite zeigt', 'What this page shows') : pick(lang, 'Das Beispieldepot', 'The sample portfolio'), body), text(SAMPLE[lang])].filter(Boolean).join('\n');
}

/** "https://…" and mail addresses become links, a blank line a new paragraph (overlays/LegalModal.jsx). */
const legalParagraphs = s => s.split('\n\n').map(p => `<p>${esc(p)
  .replace(/https?:\/\/[^\s]+/g, url => `<a href="${url}">${url}</a>`)
  .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, mail => `<a href="mailto:${mail}">${mail}</a>`)
  .replace(/\n/g, '<br>')}</p>`).join('\n');

const LEGAL = { '/impressum': 'imprint', '/datenschutz': 'privacy', '/terms': 'terms' };

function legalText(path) {
  const d = TRANSLATIONS.de, kind = LEGAL[path], parts = [];
  if (kind === 'terms') parts.push([d.terms_h, d.terms_p]);
  for (let i = 1; i <= 12; i++) if (d[`${kind}_s${i}_h`] && d[`${kind}_s${i}_p`]) parts.push([d[`${kind}_s${i}_h`], d[`${kind}_s${i}_p`]]);
  const links = [['/', 'Startseite'], ['/impressum', d.imprint], ['/datenschutz', d.privacy_policy], ['/terms', d.terms_of_service]];
  return ['<h1></h1>', ...parts.map(([h, p]) => section(h, legalParagraphs(p))),
    `<nav aria-label="Seitenbereiche">\n${links.filter(([href]) => href !== path).map(([href, name]) => `  <a href="${href}">${esc(name)}</a>`).join('\n')}\n</nav>`].join('\n');
}

/** Body of #app-fallback for a route, or null when the start page's text fits. */
export function routeText(route, lang = 'de') {
  if (LEGAL[route]) return legalText(route);
  const path = lang === 'en' ? route.replace(/^\/en/, '') : route;
  return path.startsWith('/demo') ? demoText(path, lang) : null;
}
