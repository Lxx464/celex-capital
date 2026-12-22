import { dividendProfile } from './dividends';
import { fxCode, fxSymbol } from './historyValue';
import { matchesByName, namesOverlap, searchName } from './nameMatch';

export let latestEurUsd = 1.08;
/** False until a real EUR/USD quote arrived: 1.08 is only a fallback. */
export let eurUsdIsLive = false;
export let latestGbpUsd = 1.26;

/** The latest quote of each rate ("EURUSD=X"), for its change since the day before. */
const rateQuotes = new Map();

export function setLatestEurUsd(v) { latestEurUsd = v; eurUsdIsLive = true; }
export function setLatestGbpUsd(v) { latestGbpUsd = v; }

/** Units per euro for every currency besides USD and GBP (CHF, DKK, SEK, …), filled on demand. */
const eurRates = new Map();
/** Stores a rate; a missing one is dropped, so an old rate never passes for a current one. */
export function setEurRate(code, rate) {
  if (Number.isFinite(rate) && rate > 0) eurRates.set(code, rate); else eurRates.delete(code);
}

/** Loads the rates `convertToEur` needs for these listing currencies; `known` quotes are not asked for again. */
async function loadEurRates(currencies, ts = Date.now(), known = new Map()) {
  const codes = [...new Set(currencies.map(c => fxCode(c).code))].filter(c => !['EUR', 'USD', 'GBP'].includes(c));
  const missing = codes.map(fxSymbol).filter(sym => !known.has(sym));
  const loaded = missing.length ? await fetchQuotes(missing, ts) : new Map();
  for (const code of codes) {
    const q = known.get(fxSymbol(code)) || loaded.get(fxSymbol(code));
    setEurRate(code, q?.price);
    if (q) rateQuotes.set(q.symbol, q);
  }
}

/** Like `loadEurRates`, for one currency and only when its rate is not known yet. */
export async function ensureEurRate(currency) {
  if (!eurRates.has(fxCode(currency).code)) await loadEurRates([currency]);
}

/**
 * Euros per unit of `currency` right now, or null when no current rate could be
 * loaded. Amounts that get stored must never use the fallback rates above.
 */
export async function loadRateToEur(currency) {
  const { code, scale } = fxCode(currency);
  if (code === 'EUR') return scale;
  const q = await fetchSingleChart(fxSymbol(code), Date.now()).catch(() => null);
  return q?.price > 0 ? scale / q.price : null;
}

// Market watch: symbol, label, number format. No built-in prices: an old one
// would look like a quote until the first fetch, and for good while offline.
export const TICKER_SYMBOLS = [
  ['^GSPC','S&P 500','num'],['^IXIC','NASDAQ','num'],
  ['^FTSE','FTSE 100','num'],['^N225','NIKKEI','num'],
  ['^STOXX50E','STOXX 50','num'],['BTC-USD','BTC','num'],
  ['GC=F','GOLD','num'],['BZ=F','BRENT','num'],
  ['EURUSD=X','EUR/USD','fx'],['GBPUSD=X','GBP/USD','fx'],
  ['^TNX','10Y UST','yield'],
];

export function fetchWithTimeout(url, opts = {}, ms = 10000) {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), ms);
  return fetch(url, { ...opts, signal: ctrl.signal }).finally(() => clearTimeout(id));
}


/** The quote in a chart answer's `meta`, or null when it has no price. */
function toQuote(meta, sym) {
  if (!meta?.regularMarketPrice || !(meta.regularMarketPrice > 0)) return null;
  const prev = meta.chartPreviousClose || meta.regularMarketPreviousClose || meta.regularMarketPrice;
  return {
    symbol: sym,
    price: meta.regularMarketPrice,
    pct: prev > 0 ? (meta.regularMarketPrice - prev) / prev * 100 : 0,
    currency: meta.currency || 'USD',
    kind: meta.instrumentType || '',
    marketAt: Number.isFinite(meta.regularMarketTime) ? meta.regularMarketTime * 1000 : null,
  };
}

async function fetchSingleChart(sym, ts) {
  // /yf1/ (query1) when /yf2/ (query2) is unreachable or rate limited
  for (const host of ['yf2', 'yf1']) {
    const r = await fetchWithTimeout(`/${host}/v8/finance/chart/${encodeURIComponent(sym)}?interval=1d&range=1d&_=${ts}`, {}, 6000).catch(() => null);
    if (r?.ok) return toQuote((await r.json().catch(() => null))?.chart?.result?.[0]?.meta, sym);
  }
  return null;
}

/** Yahoo answers at most this many symbols in one call and refuses longer lists. */
const BULK_MAX = 20;

const inGroups = symbols => Array.from({ length: Math.ceil(symbols.length / BULK_MAX) }, (_, i) => symbols.slice(i * BULK_MAX, (i + 1) * BULK_MAX));

/**
 * Daily prices of up to `BULK_MAX` symbols in one call, as a lookup from
 * symbol to its answer. Null when the call itself failed; a symbol Yahoo does
 * not know is just missing.
 */
async function fetchSpark(symbols, range, ts, ms = 6000) {
  const query = `symbols=${symbols.map(encodeURIComponent).join(',')}&range=${range}&interval=1d&_=${ts}`;
  for (const host of ['yf2', 'yf1']) {
    const r = await fetchWithTimeout(`/${host}/v7/finance/spark?${query}`, {}, ms).catch(() => null);
    const list = r?.ok ? (await r.json().catch(() => null))?.spark?.result : null;
    if (!Array.isArray(list)) continue;
    const bySymbol = new Map(list.map(x => [String(x?.symbol).toUpperCase(), x?.response?.[0]]));
    return sym => bySymbol.get(sym.toUpperCase());
  }
  return null;
}

/** Quotes by symbol: twenty per request, one by one only where that request fails. */
async function fetchQuotes(symbols, ts) {
  const answers = await parallelMap(inGroups(symbols), 4, async group => {
    const found = await fetchSpark(group, '1d', ts);
    return found ? group.map(sym => toQuote(found(sym)?.meta, sym)) : parallelMap(group, 8, sym => fetchSingleChart(sym, ts));
  });
  return new Map(answers.flat().filter(Boolean).map(q => [q.symbol, q]));
}

/** Quotes for `symbols`, in their order; a symbol without a price is left out. */
export async function fetchBulkQuotes(symbols) {
  if (!symbols || !symbols.length) return [];
  const wanted = [...new Set(symbols)], ts = Date.now();
  // The rates needed last time come along, so a portfolio usually takes one request.
  const quotes = await fetchQuotes([...new Set([...wanted, 'EURUSD=X', 'GBPUSD=X', ...[...eurRates.keys()].map(fxSymbol)])], ts);

  for (const [sym, store] of [['EURUSD=X', setLatestEurUsd], ['GBPUSD=X', setLatestGbpUsd]]) {
    const q = quotes.get(sym);
    if (q) { store(q.price); rateQuotes.set(sym, q); }
  }
  // Other currencies need their own rate before a quote can be shown in euros.
  const found = wanted.map(sym => quotes.get(sym)).filter(Boolean);
  await loadEurRates(found.filter(q => !q.symbol.endsWith('=X')).map(q => q.currency), ts, quotes);
  return found;
}

/**
 * The day's change of a quote in euros. Yahoo states it in the currency of the
 * listing, but a share that stands still in New York loses value in euros on a
 * day the dollar falls. A rate of another day (a share before its exchange
 * opens, bitcoin on a Sunday) says nothing about it and is left out.
 */
export function dayChangeInEur({ pct, currency, marketAt }) {
  const { code } = fxCode(currency);
  const dayOf = ts => new Date(ts).toISOString().slice(0, 10);
  const day = sym => {
    const rate = rateQuotes.get(sym);
    return rate && (!marketAt || !rate.marketAt || dayOf(marketAt) === dayOf(rate.marketAt)) ? 1 + rate.pct / 100 : 1;
  };
  // Rates count units per euro: when one rises, the foreign currency got cheaper.
  const factor = code === 'EUR' ? 1 : code === 'GBP' ? day('GBPUSD=X') / day('EURUSD=X') : 1 / day(fxSymbol(code));
  return factor > 0 ? ((1 + pct / 100) * factor - 1) * 100 : pct;
}

// Listings in euros first; other European exchanges (CHF, DKK, SEK, NOK) next.
const EUR_EXCH_RE = /\.(DE|F|MU|HM|HA|BE|DU|SG|VI|MI|AS|PA|LS|MC|BR|HE|TG|TI)$/i;
const EUROPE_EXCH_RE = /\.(SW|CO|ST|OL)$/i;

const KNOWN_ISIN_FALLBACK = {
  'IE00B4L5Y983': 'EUNL.DE', // iShares Core MSCI World
  'IE00BK5BQT80': 'VWCE.DE', // Vanguard FTSE All-World Acc
  'IE00B3RBWM25': 'VGWL.DE', // Vanguard FTSE All-World Dist
  'IE00B5BMR087': 'SXR8.DE', // iShares Core S&P 500
  'LU1681043599': 'CW8.PA', // Amundi MSCI World
  'LU1681045370': 'AEEM.PA', // Amundi MSCI Emerging Markets
  'IE0006WW1TQ4': 'EXUS.DE', // Xtrackers MSCI World ex USA
  'DE0002635307': 'EXSA.DE', // iShares STOXX Europe 600
  'DE0005933931': 'EXS1.DE', // iShares Core DAX
  'DE000A1E0HR8': 'XAD5.DE', // Xtrackers Physical Gold
  'DE000A0S9GB0': '4GLD.DE', // Xetra-Gold
  'US02079K3059': 'ABEA.DE', // Alphabet A
  'US8740391003': 'TSM', // TSMC ADR
  'CH0012032048': 'ROP.SW', // Roche, replaced by CH1499059983 in March 2026
};

// Wrong symbols this table held until v132. They may still be cached.
const WRONG_SYMBOL = { LU1681045370: 'AMUNDI.PA', DE0002635307: 'EXS1.DE', IE0002XZSH01: 'EXUS.DE' };

function readSymbol(normalized) {
  try {
    const c = localStorage.getItem('isin_' + normalized);
    return c && c !== '__NONE__' && c !== WRONG_SYMBOL[normalized] ? c : null;
  } catch { return null; }
}
function saveSymbol(key, symbol) { try { localStorage.setItem('isin_' + key, symbol); } catch {} }

const upper = v => (v || '').trim().toUpperCase();
// Until v133 WKN and name were cached like an ISIN, without checking what was
// found. The prefix keeps those entries from being used again.
const wknKey = h => upper(h.wkn) && 'wkn_' + upper(h.wkn);
const nameKey = h => upper(h.name) && 'name_' + upper(h.name);

/** The quote symbol already known for a holding, or '' (no request). */
export function knownSymbol(h) {
  if (h.quoteSymbol) return h.quoteSymbol;
  for (const key of [upper(h.isin), wknKey(h), nameKey(h)]) { const s = key && readSymbol(key); if (s) return s; }
  return '';
}

/**
 * The quote symbol of a holding: a corrected one first, then ISIN, WKN and
 * name. Prices, charts, dividends and sectors all ask here, so they always
 * mean the same listing. An ISIN is unique; whatever WKN or name find has to
 * be the security the holding names, otherwise there is no symbol.
 */
export async function symbolOf(h) {
  if (h.quoteSymbol) return h.quoteSymbol;
  const found = (await isinToSymbol(h.isin)) || (await wknToSymbol(h));
  // Brokers call a bond "Mai 2030" and a certificate "Long 110 $". No search can tell those apart.
  return found || (/^(bond|derivative)$/i.test(h.type) ? null : nameToSymbol(h));
}

/** Raw search results, or null when the search could not be reached. */
async function searchQuotes(term) {
  const query = `q=${encodeURIComponent(term)}&quotesCount=5&newsCount=0&_=${Date.now()}`;
  for (const host of ['yf1', 'yf2']) {
    const r = await fetchWithTimeout(`/${host}/v1/finance/search?${query}`, {}, 5000).catch(() => null);
    if (r?.ok) return ((await r.json().catch(() => null))?.quotes || []).filter(q => q && q.symbol);
  }
  return null;
}

/**
 * What the search says about a listing: sector (shares only) and full name.
 * It changes so rarely that one answer per listing is enough. An answer
 * without a sector is kept for this visit only, in case it was incomplete.
 */
const infoKey = symbol => 'sym_info_' + symbol;
const infoMemory = new Map();

export function knownInfo(symbol) {
  if (!symbol) return null;
  if (infoMemory.has(symbol)) return infoMemory.get(symbol);
  let info = null;
  try { info = JSON.parse(localStorage.getItem(infoKey(symbol)) || 'null'); } catch {}
  if (info) infoMemory.set(symbol, info);
  return info;
}
function rememberInfo(quote) {
  // Yahoo's one name that differs from the table below.
  const info = { sector: quote.sector === 'Communication Services' ? 'Communication' : quote.sector || '', name: quote.longname || quote.shortname || '' };
  infoMemory.set(quote.symbol, info);
  if (info.sector) try { localStorage.setItem(infoKey(quote.symbol), JSON.stringify(info)); } catch {}
  return info;
}

/** Like `knownInfo`, but asks the search when nothing is known yet. Null when it could not be reached. */
export async function infoOf(symbol) {
  const known = knownInfo(symbol);
  if (known || !symbol) return known;
  const quotes = await searchQuotes(symbol);
  return quotes && rememberInfo(quotes.find(q => q.symbol === symbol) || { symbol });
}

/** Forgets what is stored about symbols: they name the securities somebody holds. */
export function forgetSymbols() {
  infoMemory.clear();
  misses.clear();
  try { Object.keys(localStorage).filter(k => /^(isin_|sym_info_|sec_cache_)/.test(k)).forEach(k => localStorage.removeItem(k)); } catch {}
}

/** Of several listings of one security: euros first, then other European exchanges. */
const preferredListing = quotes => quotes.find(q => EUR_EXCH_RE.test(q.symbol)) || quotes.find(q => EUROPE_EXCH_RE.test(q.symbol)) || quotes[0];

export async function isinToSymbol(isin) {
  const key = upper(isin);
  if (!key) return null;
  const cached = readSymbol(key);
  if (cached || missed(key)) return cached;
  const quotes = await searchQuotes(key);
  // Some gold and crypto ETCs are only listed as "mutual fund" (EUWAX Gold II).
  const best = quotes && (quotes.find(q => q.symbol.toUpperCase() === key)
    || preferredListing(quotes.filter(q => q.quoteType !== 'MUTUALFUND')) || preferredListing(quotes));
  const symbol = best?.symbol || KNOWN_ISIN_FALLBACK[key] || null;
  if (best) rememberInfo(best);
  if (symbol || quotes) saveSymbol(key, symbol || '__NONE__');
  if (!symbol && quotes) misses.set(key, Date.now());
  return symbol;
}

// ISINs, WKNs and names nothing was found for, so the minute refresh does not search them again and again.
const RETRY = 30 * 60 * 1000;
const misses = new Map();
const missed = key => Date.now() - (misses.get(key) || 0) < RETRY;

/** The WKN column also holds the ticker of brokers without WKN ("AAPL", "BRK B"). */
async function wknToSymbol(h) {
  const key = wknKey(h);
  if (!key) return null;
  const cached = readSymbol(key);
  if (cached || missed(key)) return cached;
  const ticker = upper(h.wkn).replace(/^([A-Z]+)[ ./]([A-Z])$/, '$1-$2');
  const quotes = await searchQuotes(ticker);
  if (!quotes) return null;
  const named = matchesByName(h.name, quotes);
  // A typed ticker means exactly that listing, not a similar one in euros. Only
  // when its name has nothing in common with the holding and another result
  // fits, the ticker is from another exchange (ENR: Energizer or Siemens Energy).
  const exact = quotes.find(q => q.symbol.toUpperCase() === ticker);
  const best = exact && (!named.length || namesOverlap(h.name, exact)) ? exact : preferredListing(named);
  if (best) { saveSymbol(key, best.symbol); rememberInfo(best); } else misses.set(key, Date.now());
  return best?.symbol || null;
}

// Cash and metal rows. Companies use these words as name or ticker.
const NOT_A_SECURITY = new Set(['CASH', 'BARGELD', 'GOLD', 'SILVER', 'SILBER', 'EUR', 'EURO', 'USD']);

async function nameToSymbol(h) {
  const key = nameKey(h);
  if (!key || NOT_A_SECURITY.has(upper(h.name))) return null;
  const cached = readSymbol(key);
  if (cached || missed(key)) return cached;
  const name = h.name.trim();
  let reached = false;
  for (const term of new Set([name.toUpperCase(), searchName(name).toUpperCase()])) {
    const quotes = term && await searchQuotes(term);
    if (!quotes) continue;
    reached = true;
    // Files without a ticker column sometimes carry the ticker as the name.
    const typed = /^[A-Z0-9][A-Z0-9.^=-]*$/.test(name) ? quotes.filter(q => q.symbol.toUpperCase().split('.')[0] === name.split('.')[0]) : [];
    const best = preferredListing(matchesByName(name, quotes)) || typed.find(q => q.symbol.toUpperCase() === name) || preferredListing(typed);
    if (best) { saveSymbol(key, best.symbol); rememberInfo(best); return best.symbol; }
  }
  if (reached) misses.set(key, Date.now());
  return null;
}

const tickerSearchCache = new Map();

export async function searchTickers(query) {
  const term = (query || '').trim();
  if (term.length < 2) return [];
  if (tickerSearchCache.has(term)) return tickerSearchCache.get(term);
  try {
    const ts = Date.now();
    let r = await fetchWithTimeout(
      `/yf1/v1/finance/search?q=${encodeURIComponent(term)}&quotesCount=10&newsCount=0&_=${ts}`,
      {},
      5000
    ).catch(() => null);

    if (!r || !r.ok) {
      r = await fetchWithTimeout(
        `/yf2/v1/finance/search?q=${encodeURIComponent(term)}&quotesCount=10&newsCount=0&_=${ts}`,
        {},
        5000
      ).catch(() => null);
    }

    if (!r || !r.ok) return [];
    const d = await r.json().catch(() => null);
    const results = (d?.quotes || [])
      .filter(q => q && q.symbol && (q.shortname || q.longname || q.symbol) && q.quoteType !== 'OPTION')
      .map(q => ({
        symbol: q.symbol,
        name: q.shortname || q.longname || q.symbol,
        exchange: q.exchDisp || q.exchange || '',
        quoteType: q.quoteType || 'EQUITY',
        typeDisp: q.typeDisp || (q.quoteType === 'ETF' ? 'ETF' : 'Aktie'),
      }));
    tickerSearchCache.set(term, results);
    return results;
  } catch { return []; }
}

export function convertToEur(price, currency) {
  if (!price) return null;
  if (currency === 'EUR' || currency === 'EURc') return price;
  if (currency === 'USD') return latestEurUsd > 0 ? price / latestEurUsd : null;
  if (currency === 'GBp' || currency === 'GBX') {
    const gbp = price / 100;
    return (latestEurUsd > 0 && latestGbpUsd > 0) ? gbp * (latestGbpUsd / latestEurUsd) : null;
  }
  if (currency === 'GBP') {
    return (latestEurUsd > 0 && latestGbpUsd > 0) ? price * (latestGbpUsd / latestEurUsd) : null;
  }
  const { code, scale } = fxCode(currency);
  const rate = eurRates.get(code);
  return rate ? price * scale / rate : null;
}

export async function parallelMap(items, limit, fn) {
  const results = new Array(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const idx = i++;
      if (idx >= items.length) return;
      try { results[idx] = await fn(items[idx], idx); } catch { results[idx] = null; }
    }
  });
  await Promise.all(workers);
  return results;
}

export const REGION_MAP = {
  'United States':'r_north_america','Canada':'r_north_america','Mexico':'r_north_america',
  'Germany':'r_europe_dev','France':'r_europe_dev','Switzerland':'r_europe_dev','Netherlands':'r_europe_dev','Sweden':'r_europe_dev','Italy':'r_europe_dev','Spain':'r_europe_dev','Denmark':'r_europe_dev','Finland':'r_europe_dev','Norway':'r_europe_dev','Belgium':'r_europe_dev','Austria':'r_europe_dev','Ireland':'r_europe_dev','Luxembourg':'r_europe_dev','Portugal':'r_europe_dev','Poland':'r_europe_dev','Czech Republic':'r_europe_dev','Hungary':'r_europe_dev','Romania':'r_europe_dev',
  'United Kingdom':'r_uk',
  'Japan':'r_japan',
  'China':'r_emerging','South Korea':'r_asia_dev','Australia':'r_asia_dev','Taiwan':'r_asia_dev','Hong Kong':'r_asia_dev','Singapore':'r_asia_dev','New Zealand':'r_asia_dev','Thailand':'r_emerging',
  'India':'r_emerging','Brazil':'r_emerging','Indonesia':'r_emerging','South Africa':'r_emerging','Turkey':'r_emerging','Saudi Arabia':'r_emerging','Russia':'r_emerging','Argentina':'r_emerging','Chile':'r_emerging'
};
const toRegion = c => REGION_MAP[c] || 'r_others';

export const ETF_EXPOSURE = {
  // Before 'msci world', which its name contains.
  'world ex us': { r_europe_dev: 0.45, r_japan: 0.20, r_uk: 0.13, r_north_america: 0.12, r_asia_dev: 0.10 },
  'msci world': { r_north_america: 0.70, r_europe_dev: 0.15, r_japan: 0.06, r_uk: 0.04, r_asia_dev: 0.05 },
  's&p 500': { r_north_america: 1.0 },
  'msci emerging': { r_emerging: 1.0 },
  'msci em imi': { r_emerging: 1.0 },
  'stoxx 600': { r_europe_dev: 0.75, r_uk: 0.25 },
  'stoxx europe 600': { r_europe_dev: 0.75, r_uk: 0.25 },
  'ftse all world': { r_north_america: 0.62, r_europe_dev: 0.14, r_emerging: 0.10, r_japan: 0.06, r_uk: 0.04, r_asia_dev: 0.04 },
  'ftse 100': { r_uk: 1.0 },
  'dax': { r_europe_dev: 1.0 },
  'euro stoxx': { r_europe_dev: 1.0 },
  // Bond ETFs — regional exposure by issuer domicile (approximate)
  'corp bond': { r_europe_dev: 0.65, r_north_america: 0.20, r_uk: 0.10, r_others: 0.05 },
  'gov bond': { r_europe_dev: 0.45, r_north_america: 0.40, r_uk: 0.10, r_others: 0.05 },
  'aggregate bond': { r_north_america: 0.40, r_europe_dev: 0.35, r_uk: 0.10, r_emerging: 0.10, r_others: 0.05 },
  'high yield': { r_north_america: 0.55, r_europe_dev: 0.30, r_uk: 0.10, r_others: 0.05 },
  'emerging market bond': { r_emerging: 0.80, r_others: 0.20 },
};

export function getRegionalBreakdown(name, country) {
  const n = (name || '').toLowerCase().replace(/[-\s]+/g, ' ');
  for (const [kw, breakdown] of Object.entries(ETF_EXPOSURE)) { if (n.includes(kw)) return breakdown; }
  return { [toRegion(country)]: 1.0 };
}

export function countryFromISIN(isin) {
  const ISIN_COUNTRY = {US:'United States',CA:'Canada',MX:'Mexico',BR:'Brazil',AR:'Argentina',CL:'Chile',GB:'United Kingdom',DE:'Germany',FR:'France',IT:'Italy',ES:'Spain',NL:'Netherlands',CH:'Switzerland',SE:'Sweden',NO:'Norway',DK:'Denmark',FI:'Finland',AT:'Austria',BE:'Belgium',PT:'Portugal',PL:'Poland',CZ:'Czech Republic',HU:'Hungary',IE:'Ireland',LU:'Luxembourg',JP:'Japan',CN:'China',HK:'Hong Kong',KR:'South Korea',TW:'Taiwan',AU:'Australia',NZ:'New Zealand',SG:'Singapore',IN:'India',TH:'Thailand',ID:'Indonesia',MY:'Malaysia',PH:'Philippines',ZA:'South Africa',SA:'Saudi Arabia',AE:'UAE',IL:'Israel',TR:'Turkey',RU:'Russia'};
  if (!isin || isin.length < 2) return '';
  return ISIN_COUNTRY[isin.slice(0,2).toUpperCase()] || '';
}

export const ETF_DOMICILE = new Set(['IE','LU']);

export const SECTOR_KW = {'Fixed Income':['bond etf','bond fund','corp bond','gov bond','aggregate bond','high yield bond','fixed income','gilt fund','treasury fund'],'Technology':['sap','software*','tech*','digital*','data*','systems','information technology','ibm','oracle','microsoft','apple','google','alphabet','amazon','meta','nvidia','intel','semiconductor*','chip*','cloud*','asml','ericsson','nokia','infineon'],'Consumer Cyclical':['tesla','volkswagen','vw','bmw','bayerische motoren','mercedes','daimler','ford','gm','nike','adidas','puma','airbnb','booking'],'Consumer Defensive':['nestle','unilever','procter','henkel','beiersdorf','kellogg','kraft','coca-cola','pepsi','walmart','costco','loreal',"l'oreal"],'Healthcare':['biontech','pfizer','roche','novartis','bayer','fresenius','merck','abbott','astrazeneca','johnson','eli lilly','novo nordisk','gilead','amgen','moderna','sanofi'],'Financial Services':['allianz','munich re','muenchener rueck*','munchener ruck*','deutsche bank','commerzbank','ubs','ing bank','ing group','ing groep','bnp','axa','berkshire','jpmorgan','goldman','blackrock','visa','mastercard','paypal'],'Energy':['shell','bp','totalenergies','total se','total sa','exxon*','chevron','equinor','rwe','eon','orsted','ørsted','vestas'],'Industrials':['siemens','airbus','boeing','ge','3m','honeywell','caterpillar','lockheed','rheinmetall'],'Basic Materials':['basf','linde','air liquide','dow inc','dow chemical','freeport','rio tinto','bhp','vale'],'Real Estate':['vonovia','leg','real estate','realty','prologis'],'Communication':['deutsche telekom','telefonica','vodafone','comcast','at&t','disney','netflix','spotify','tencent','alibaba'],'Utilities':['e.on','rwe','engie','enel','iberdrola','dominion','duke']};

/** Lower case without accents: "Nestlé" is found as "nestle". */
const fold = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// Whole words only, or word beginnings for entries ending in "*". Plain
// substrings put Bayerische Motoren Werke (bayer) into healthcare, BioNTech
// (tech) into technology and every name with "ge" in it into industrials.
const SECTOR_RE = Object.entries(SECTOR_KW).map(([sector, kws]) => [sector, new RegExp(
  '(?:^|[^\\p{L}\\p{N}])(?:' + kws.map(kw => {
    const open = kw.endsWith('*');
    const word = (open ? kw.slice(0, -1) : kw).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return open ? word : word + '(?![\\p{L}\\p{N}])';
  }).join('|') + ')', 'u')]);

export function sectorFromName(name) {
  if (!name) return '';
  const n = fold(name);
  for (const [sector, res] of SECTOR_RE) { if (res.test(n)) return sector; }
  return '';
}

/**
 * Daily histories change once a day, but the chart asks again on every live
 * price refresh, range switch and benchmark change, and since v117 for every
 * foreign currency as well. A short in-memory cache (per symbol and range)
 * also merges requests that are in flight at the same time. Failed loads are
 * not kept. Callers must treat the returned object as read-only.
 */
const HISTORY_TTL = 10 * 60 * 1000;
const HISTORY_MAX = 300;
const historyCache = new Map();

function cachedHistory(key) {
  const hit = historyCache.get(key);
  return hit && Date.now() - hit.at < HISTORY_TTL ? hit.promise : null;
}
function cacheHistory(key, promise) {
  historyCache.delete(key);
  historyCache.set(key, { at: Date.now(), promise });
  if (historyCache.size > HISTORY_MAX) historyCache.delete(historyCache.keys().next().value);
  promise.then(v => { if (!v && historyCache.get(key)?.promise === promise) historyCache.delete(key); });
  return promise;
}

export function fetchHistory(symbol, range = '3mo') {
  const key = `${symbol}|${range}`;
  return cachedHistory(key) || cacheHistory(key, loadHistory(symbol, range));
}

/**
 * Closing prices of many listings, twenty per request: symbol → { timestamps,
 * closes, currency }, or null without data. Dividends and splits only come
 * with `fetchHistory`.
 */
export async function fetchCloses(symbols, range) {
  const wanted = [...new Set(symbols)], keyOf = sym => `${sym}|${range}|closes`;
  const known = new Map(wanted.map(sym => [sym, cachedHistory(`${sym}|${range}`) || cachedHistory(keyOf(sym))]));
  for (const group of inGroups(wanted.filter(sym => !known.get(sym)))) {
    const answer = fetchSpark(group, range, Date.now(), 10000);
    for (const sym of group) {
      known.set(sym, cacheHistory(keyOf(sym), answer.then(found => {
        if (!found) return fetchHistory(sym, range);
        const res = found(sym);
        return res?.timestamp?.length ? { timestamps: res.timestamp, closes: res.indicators?.quote?.[0]?.close || [], currency: res.meta?.currency || 'EUR' } : null;
      })));
    }
  }
  return new Map(await Promise.all(wanted.map(async sym => [sym, await known.get(sym)])));
}

/** Test hook: forget cached histories. */
export function clearHistoryCache() { historyCache.clear(); }

async function loadHistory(symbol, range) {
  try {
    const ts = Date.now();
    const url = `/yf2/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=${range}&events=div,split&_=${ts}`;
    const r = await fetchWithTimeout(url);
    if (!r.ok) return null;
    const j = await r.json();
    const res = j?.chart?.result?.[0];
    if (!res) return null;
    const divEvents = Object.values(res.events?.dividends || {});
    const splits = Object.values(res.events?.splits || {})
      .map(e => ({ ts: e.date, ratio: e.numerator / e.denominator })).filter(e => e.ts > 0 && e.ratio > 0 && Number.isFinite(e.ratio));
    const price = res.meta?.regularMarketPrice || 0;
    // Yahoo no longer returns trailingAnnualDividendRate in v8/chart meta:
    // one year of payments, by rhythm (lib/dividends), not by window count.
    const profile = dividendProfile(divEvents);
    const annualDiv = profile.annual > 0 ? profile.annual : (res.meta?.trailingAnnualDividendRate || 0);
    const divYield = annualDiv > 0 && price > 0
      ? annualDiv / price
      : (res.meta?.trailingAnnualDividendYield || 0);
    return {
      timestamps: res.timestamp || [],
      closes: res.indicators?.quote?.[0]?.close || [],
      currency: res.meta?.currency || 'EUR',
      splits,
      dividends: profile.payments,
      yearly: profile.yearly,
      freq: profile.freq,
      annualDiv,
      divYield,
      price,
    };
  } catch { return null; }
}
