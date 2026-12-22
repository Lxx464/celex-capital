import { fetchWithTimeout } from './market';

/**
 * News through Yahoo's search. Measured on 22.12.2026: a symbol such as
 * "SAP.DE" finds nothing, whatever the language; the plain company name finds
 * German articles for most, but not for "Siemens Aktiengesellschaft".
 */
const EDITION = { de: 'lang=de-DE&region=DE', en: 'lang=en-US&region=US' };
/** Indices whose articles stand for the market. German ones about the DAX are often days old, those about New York are not. */
const MARKET = { de: ['^GDAXI', '^DJI'], en: ['^GSPC'] };

const LEGAL_FORM = /(?:^|[\s,.])(?:SE|AG|S\.?A\.?|N\.?V\.?|plc|Inc|Corp|Corporation|Company|Co|Ltd|Limited|KGaA|A\/S|AB|ASA|Oyj|S\.?p\.?A\.?|Holdings?|Aktiengesellschaft|Société Européenne)(?=[\s,.&]|$)/gi;

/** "Nestlé S.A." → "Nestlé", "LVMH Moët Hennessy - Louis Vuitton, Société Européenne" → "LVMH Moët Hennessy". */
export function companyName(name) {
  const main = String(name || '').split(/,| - /)[0];
  return main.replace(LEGAL_FORM, ' ').replace(/\s+/g, ' ').replace(/^[\s.&-]+|[\s.&-]+$/g, '') || main.trim();
}

const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const firstWord = s => fold(s).split(/[^\p{L}\p{N}]+/u).find(w => w.length > 1) || '';

/** The search also returns articles that only sound alike ("Linde" found "Indus"). Those about the company name it or carry one of its symbols. */
export function aboutCompany(answer, name, symbol) {
  const word = firstWord(name);
  const symbols = new Set([symbol, ...(answer?.quotes || []).filter(q => word && firstWord(q.longname || q.shortname) === word).map(q => q.symbol)]);
  return (answer?.news || []).filter(n => (n.relatedTickers || []).some(s => symbols.has(s)) || (word && fold(n.title).includes(word)));
}

async function search(term, edition, count) {
  const r = await fetchWithTimeout(`/yf1/v1/finance/search?q=${encodeURIComponent(term)}&quotesCount=${count > 5 ? 0 : 6}&newsCount=${count}&${EDITION[edition]}`);
  const answer = r.ok ? await r.json() : null;
  if (!Array.isArray(answer?.news)) throw Error('news');
  return answer;
}

/** The reader's own language first; English when that edition has nothing. */
const editions = lang => (lang === 'de' ? ['de', 'en'] : ['en']);

export async function companyNews(name, symbol, lang) {
  const term = companyName(name);
  for (const edition of editions(lang)) {
    const found = aboutCompany(await search(term, edition, 4), term, symbol);
    if (found.length) return found.slice(0, 3);
  }
  return [];
}

export async function marketNews(lang) {
  for (const edition of editions(lang)) {
    const answers = await Promise.all(MARKET[edition].map(index => search(index, edition, 12)));
    const news = answers.flatMap(a => a.news);
    if (news.length) return news;
  }
  return [];
}
