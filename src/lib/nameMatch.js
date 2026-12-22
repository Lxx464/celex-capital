/**
 * Decides whether a search result is the security a holding names.
 *
 * Yahoo's search always returns something similar: "Alphabet A" found an
 * iShares "AlphaBeta" fund, "NVIDIA CORP. DL-,001" found Amphenol and
 * "Siemens" found Siemens Energy first. A holding without a quote is better
 * than one with the price of another security, so a result found by name only
 * counts when its name says the same thing.
 */

// Par values as German brokers write them: "DL-,001", "LS-,031111", "EO 1", "/5".
const PAR_VALUE = /\b(?:DL|EO|LS|SF|YN|HD|NK|SK|DK|CD|AD)\s?-?\s?[,.]?\d[\d.,]*|\/\s?\d+\b/gi;

// Legal forms, share classes, listing notes, currencies and fund wrappers say
// nothing about which company or index is meant.
const NOISE = new Set(('inc incorporated corp corporation co com company the and und ag se sa nv plc ltd limited kgaa spa oyj asa ab as '
  + 'aktiengesellschaft gesellschaft ges in holding holdings hldg hldgs group gruppe groupe dr ing hc '
  + 'class cl share shares registered reg regs inhaber namens aktie aktien act nom on na port ord adr ads gdr spons sponsored unsp del new common stock stk vz vzo vorzuege st '
  + 'usd eur gbp chf ucits etf etc etp etn acc dist dis accumulating accumulation distributing distribution thesaurierend ausschuettend ii iii iv vi vii').split(' '));

// Part of many company names and usually left out: "Meta" is Meta Platforms.
const OPTIONAL = new Set('technology technologies platforms international industries enterprises'.split(' '));

const FUND = /\b(etf|etc|etp|etn|ucits|fund|funds|fonds|index|exchange-traded)\b/i;
const FUND_LIKE = /\b(etf|etc|etp|etn|ucits|fund|funds|fonds|index|msci|ftse|stoxx|nasdaq|s&p|ishares|vanguard|xtrackers|amundi|lyxor|invesco|wisdomtree|spdr|vaneck|comstage|deka|coinshares|21shares|physical|bitcoin|ethereum|gold|silver|silber)\b/i;
// Leveraged, hedged and repackaged versions have a price of their own.
const DERIVED = /\b(cdr|cedear|hedged|leveraged?|[2-5]x|inverse|short|futures?|depositary shar\w*|option)\b/i;
// A depositary receipt can stand for a fraction or a multiple of a share.
const RECEIPT = /\b(adr|ads|gdr|adrs)\b/i;
const ACCUMULATING = /\b(acc|accumulating|accumulation|thesaurierend)\b/i;
const DISTRIBUTING = /\b(dist?|distributing|distribution|ausschüttend|ausschuettend)\b/i;
const NOT_A_HOLDING = new Set(['FUTURE', 'OPTION', 'INDEX', 'MUTUALFUND', 'CURRENCY']);

/** Lower case, no accents, umlauts as one letter ("Rück" and "RUECK" are the same). */
const fold = s => s.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u');

function words(name) {
  return String(name || '').replace(PAR_VALUE, ' ').replace(/['’]/g, '').split(/[^\p{L}\p{N}]+/u)
    .filter(w => w.length > 1 && !NOISE.has(w.toLowerCase()));
}

/** What identifies the security in a name, in order. */
export const nameTokens = name => words(name).map(fold).filter(w => !NOISE.has(w));

/** The name as a search term: "ALPHABET INC.CL.A DL-,001" becomes "ALPHABET". */
export const searchName = name => words(name).join(' ')
  .replace(/[äöüÄÖÜß]/g, c => ({ ä: 'ae', ö: 'oe', ü: 'ue', Ä: 'AE', Ö: 'OE', Ü: 'UE', ß: 'ss' })[c]);

// Brokers cut words short ("SEMICON.", "RUECKVERS."), so the beginning of a
// word is enough: four letters, or three ("BAY.MOTOREN WERKE") in a longer name.
const same = (a, b, min = 4) => a === b || (a.length >= min && b.startsWith(a)) || (b.length >= min && a.startsWith(b));

/** 0 when `candidate` names something else, up to 1 when nothing is left over. */
function score(wanted, candidate) {
  const found = nameTokens(candidate), min = wanted.length > 2 ? 3 : 4;
  if (!wanted.length || !found.length || !same(wanted[0], found[0], min)) return 0;
  if (!wanted.every(w => found.some(f => same(w, f, min)))) return 0;
  const required = found.filter(f => !OPTIONAL.has(f) || wanted.includes(f));
  // A shortened word counts a little less, so "Meta" prefers Meta over Metals.
  return required.reduce((sum, f) => sum + (wanted.includes(f) ? 1 : wanted.some(w => same(w, f, min)) ? 0.9 : 0), 0) / required.length;
}

const namesOf = q => [q.longname, q.shortname].filter(Boolean);

/** Same kind of security: no fund for a company, no hedged or repackaged version. */
function sameKind(name, q) {
  if (NOT_A_HOLDING.has(q.quoteType)) return false;
  const label = namesOf(q).join(' ');
  if ((q.quoteType === 'ETF' || FUND.test(label)) && !FUND_LIKE.test(name)) return false;
  if (DERIVED.test(label) && !DERIVED.test(name)) return false;
  if (RECEIPT.test(label) && !RECEIPT.test(name)) return false;
  if (ACCUMULATING.test(name) && !ACCUMULATING.test(label) && DISTRIBUTING.test(label)) return false;
  if (DISTRIBUTING.test(name) && !DISTRIBUTING.test(label) && ACCUMULATING.test(label)) return false;
  return true;
}

/** True when both names share at least one identifying word. */
export function namesOverlap(name, q) {
  const wanted = nameTokens(name);
  return namesOf(q).some(n => nameTokens(n).some(f => wanted.some(w => same(w, f))));
}

/** Two results of one company: one name continues the other ("… in München"). */
function sameCompany(a, b) {
  return namesOf(a).some(x => namesOf(b).some(y => {
    const [short, long] = [nameTokens(x), nameTokens(y)].sort((m, n) => m.length - n.length);
    return short.length > 0 && short.every((w, i) => same(w, long[i]));
  }));
}

/**
 * The search results that are the named security, best match only and in the
 * order of the search. Empty when nothing fits or when two different companies
 * fit equally well.
 */
export function matchesByName(name, quotes) {
  const wanted = nameTokens(name);
  const rated = quotes.filter(q => sameKind(name, q))
    .map(q => ({ q, score: Math.max(0, ...namesOf(q).map(n => score(wanted, n))) }));
  const best = Math.max(0, ...rated.map(r => r.score));
  if (best < 0.5) return [];
  const hits = rated.filter(r => r.score === best).map(r => r.q);
  // A partial match is only safe when it can mean one company.
  if (best < 0.9 && !hits.every(q => sameCompany(hits[0], q))) return [];
  // Share classes such as BRK-A and BRK-B differ in price by a factor of 1,500.
  const classes = new Set(hits.map(q => /^[A-Z]+-([A-Z])$/.exec(q.symbol)?.[1]).filter(Boolean));
  if (classes.size > 1) {
    const wantedClass = /\b(?:CL|CLASS|KL|KLASSE)?[\s.]*([A-C])$/i.exec(String(name).replace(PAR_VALUE, ' ').trim())?.[1]?.toUpperCase();
    return wantedClass ? hits.filter(q => q.symbol.endsWith('-' + wantedClass)) : [];
  }
  return hits;
}
