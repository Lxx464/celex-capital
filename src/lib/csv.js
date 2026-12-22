import { settleCost } from './portfolio';
import { validQuoteSymbol } from './portfolioImport';
import { amountsAgree, currencyColumns, fileCurrency, rowCurrency } from './importCurrency';
import { currencyReader, findHeader, ISIN, positionColumns, readablePositions, textLines } from './importTable';

/**
 * Import limits. Everything runs in the browser, so the threats are a
 * frozen tab (huge file, millions of rows), poisoned strings reaching
 * localStorage or the UI, and formula injection when the portfolio is
 * exported and opened in a spreadsheet.
 */
export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_ROWS = 2000;
const MAX_FIELD = 200;
const ALLOWED_EXT = /\.(csv|txt|tsv|pdf)$/i;
const ALLOWED_TYPES = /^(text\/.*|application\/vnd\.ms-excel|application\/csv|application\/pdf)$/i;

/**
 * Returns a translation key when the file must not be read, else null.
 * Checked before FileReader touches the file.
 */
export function validateImportFile(file) {
  if (!file) return 'import_err_file';
  if (file.size > MAX_FILE_BYTES) return 'import_err_size';
  const extOk = ALLOWED_EXT.test(file.name || '');
  const typeOk = !file.type || ALLOWED_TYPES.test(file.type);
  if (!extOk && !typeOk) return 'import_err_type';
  return null;
}

// Control characters and stray whitespace never belong in a name.
const CONTROL = /[\u0000-\u001F\u007F-\u009F\u2028\u2029]/g;

function cleanText(v, max = MAX_FIELD) {
  if (typeof v !== 'string') return '';
  return v.replace(CONTROL, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

const finite = n => (Number.isFinite(n) ? n : 0);

/** One holding as the app is allowed to store it. */
export function sanitizeHolding(h) {
  if (!h) return null;
  const name = cleanText(h.name);
  if (!name) return null;
  return settleCost({
    name,
    isin: cleanText(h.isin, 20).toUpperCase().replace(/[^A-Z0-9]/g, ''),
    wkn: cleanText(h.wkn, 24),
    type: cleanText(h.type, 40) || 'Asset',
    qty: finite(h.qty),
    buyPrice: finite(h.buyPrice),
    buyCost: finite(h.buyCost),
    price: finite(h.price),
    priceDate: cleanText(h.priceDate, 40),
    value: finite(h.value),
    gainEur: finite(h.gainEur),
    gainPct: finite(h.gainPct),
  });
}

/**
 * Number format of the file being parsed: 'de' (1.234,56) or 'en' (1,234.56).
 * Set by parseRows for the duration of one synchronous parse; parseDE only
 * consults it for a cell that is ambiguous on its own ("1.234", "1,234").
 */
let fileFormat = null;

// Spaces, no-break spaces and Swiss apostrophes only ever group digits.
const GROUPING = /[\s\u00A0\u202F'’]/g;
// "USD 234,00" and "234,00 USD".
const withoutCode = s => String(s).trim().replace(/^[A-Z]{3}(?=\s?[-−–]?\d)/, '').replace(/(\d)\s?[A-Z]{3}$/, '$1').trim();

function numberCore(s) {
  if (s == null) return '';
  return withoutCode(s).replace(/[$€£¥%+]/g, '').replace(GROUPING, '').replace(/^[-−–]/, '');
}

/**
 * What a single cell says about the file's number format: 'de', 'en',
 * 'ambiguous' (one separator followed by exactly three digits) or null
 * (not a number, or no separator at all — dates like 06.12.2026 are null).
 */
export function classifyNumber(s) {
  const c = numberCore(s);
  if (!/^\d[\d.,]*\d$/.test(c)) return null;
  const comma = c.lastIndexOf(','), dot = c.lastIndexOf('.');
  if (comma >= 0 && dot >= 0) return comma > dot ? 'de' : 'en';
  const sep = comma >= 0 ? ',' : dot >= 0 ? '.' : '';
  if (!sep) return null;
  const parts = c.split(sep);
  const decimalIs = sep === ',' ? 'de' : 'en';
  const thousandsIs = sep === ',' ? 'en' : 'de';
  if (parts.length > 2) {
    return /^\d{1,3}$/.test(parts[0]) && parts.slice(1).every(p => /^\d{3}$/.test(p)) ? thousandsIs : null;
  }
  // A group of thousands has exactly three digits and never follows a lone 0
  // or more than three digits.
  if (parts[1].length !== 3 || parts[0] === '0' || parts[0].length > 3) return decimalIs;
  return 'ambiguous';
}

/**
 * Number format of a whole file, decided by the cells that are unambiguous.
 * When none is, the delimiter decides (semicolon files come from
 * German-locale software, comma files cannot hold a bare decimal comma) and
 * `ambiguous` reports that cells like "1.234" were read by that guess, with
 * the first such cell as `example`.
 */
export function detectNumberFormat(rows, delimiter) {
  const votes = { de: 0, en: 0 };
  let example = '';
  for (const row of rows) for (const cell of row) {
    const kind = classifyNumber(cell);
    if (kind === 'ambiguous') example ||= cell.trim();
    else if (kind) votes[kind]++;
  }
  const guess = delimiter === ',' ? 'en' : 'de';
  const format = votes.de > votes.en ? 'de' : votes.en > votes.de ? 'en' : guess;
  const ambiguous = Boolean(example) && votes.de === 0 && votes.en === 0;
  return ambiguous ? { format, ambiguous, example } : { format, ambiguous };
}

/** A cell as a number. `inFormat` ('de' or 'en') decides about "1.234" for callers outside parseRows. */
export function parseNumber(s, inFormat = fileFormat) {
  if (s == null || !String(s).trim() || ['-','N/A','--','n/a'].includes(String(s).trim())) return 0;
  const raw = withoutCode(s).replace(GROUPING, '');
  const negative = /^[-−–]/.test(raw) || /^[$€£¥]?[-−–]/.test(raw);
  let clean = numberCore(s).replace(/^[-−–]/, '');
  if (!clean) return 0;
  const kind = classifyNumber(clean);
  const format = kind === 'de' || kind === 'en' ? kind
    : kind === 'ambiguous' ? (inFormat || (clean.includes(',') ? 'de' : 'en'))
    : clean.includes(',') && !clean.includes('.') ? 'de' : 'en';
  clean = format === 'de' ? clean.replace(/\./g, '').replace(',', '.') : clean.replace(/,/g, '');
  const n = parseFloat(clean);
  return Number.isFinite(n) ? (negative ? -n : n) : 0;
}
const parseDE = s => parseNumber(s);

// German-locale number parser — dot is always thousands separator, comma is decimal
function parseGerman(s) {
  if (!s || !s.trim() || ['-', 'N/A', '--'].includes(s.trim())) return 0;
  const clean = s.trim().replace(/\./g, '').replace(',', '.');
  return parseFloat(clean) || 0;
}

// Proper RFC-4180 CSV splitter — handles quoted fields that contain the delimiter
export function splitCSV(line, delimiter) {
  const cells = [];
  let i = 0, inQuote = false, cell = '';
  while (i < line.length) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuote && line[i + 1] === '"') { cell += '"'; i += 2; continue; }
      inQuote = !inQuote; i++;
    } else if (ch === delimiter && !inQuote) {
      cells.push(cell.trim()); cell = ''; i++;
    } else {
      cell += ch; i++;
    }
  }
  cells.push(cell.trim());
  return cells;
}

/**
 * Files without a price column still say what a share costs: value ÷ quantity.
 * A price of 0 would set the position to 0 € with the next edit.
 */
function fillPrices(h) {
  if (!h || !(h.qty > 0)) return h;
  const price = h.price || (h.value > 0 ? h.value / h.qty : 0);
  const buyPrice = h.buyPrice || (h.buyCost > 0 ? h.buyCost / h.qty : 0);
  return { ...h, price, buyPrice };
}

/**
 * `info`, when given, receives `numberFormat: { format, ambiguous }` so the
 * import review can say when "1.234" had to be read by a guess, and
 * `currency` (see fileCurrency). Amounts are returned as the file has them;
 * the review converts them to euros. `lines` is the number of rows below the
 * header, unless the file holds several tables. `mapping` ({ at, delimiter, columns,
 * numberFormat }) comes from the column mapper and replaces the recognition.
 */
export function parsePortfolioCSV(text, info, mapping) {
  if (typeof text !== 'string') return [];
  // A file past the size cap is refused by validateImportFile; this
  // guards direct callers and pasted text.
  if (text.length > MAX_FILE_BYTES) text = text.slice(0, MAX_FILE_BYTES);
  // The example row of a downloaded template is never a holding.
  for (const example of [TEMPLATE_EXAMPLE_NAME, TEMPLATE_EXAMPLE_NAME_EN]) {
    if (text.includes(example)) text = text.split(/\r?\n/).filter(l => !l.includes(example)).join('\n');
  }
  try {
    const facts = {};
    const rows = parseRows(text, info, facts, mapping).slice(0, MAX_ROWS).map(fillPrices)
      .map(h => ({ holding: sanitizeHolding(h), currency: h.currency }))
      .filter(r => r.holding);
    if (info) info.currency = fileCurrency(rows.map(r => r.currency), facts.brokerCurrency);
    return rows.map(r => r.holding);
  } finally {
    fileFormat = null;
  }
}

const BOOKING_DATE = /^(datum|date|time|zeit|uhrzeit|buchungstag|buchungsdatum|buchtag|schlusstag|handelstag|handelsdatum|ausführungsdatum|(erstellt|ausführung) datum|(placed|filled) time|valuta|wertstellung|date ?time|datum\/zeit|date\/time|(trade|run|activity|process|settle|settlement|transaction) ?date)$/;
const BOOKING_KIND = /^(typ|type|art|buchungsart|umsatzart|vorgang|aktion|action|side|richtung|direction|buchungsinformationen|transactietype|trans code|buy\/sell|kauf\/verkauf|transaktion|transaction|(transaktions|order)(art|typ)|(transaction|order) ?type)$/;
const BOOKING_ID = /^(order|transaction|transaktions|auftrags)[ -]?(id|nr\.?|nummer|number)$/;
// Only a list of positions knows what the holding cost on average or is worth now.
const POSITION_COLUMN = /kaufkurs|kaufpreis|kaufwert|einstand|average|\bavg\b|cost ?(basis|price)|unit ?cost|market ?value|marktwert|mark ?price|unrealized|(buy|open) ?price/;
const BOOKING_WORD = /kauf|koop|onttrekking|storting|buy|bought|sell|sold|sale|purchase|dividend|ausschüttung|coupon|einzahlung|auszahlung|deposit|withdraw|payment|zins|interest|sparplan|savings ?plan|steuer|\btax|gebühr|\bfee|übertrag|transfer|split|\border|storno|cancel|^[bskv]$/i;

/**
 * True for a list of bookings (date + buy/sell/dividend per row). It belongs in
 * the transaction import: read as holdings, every sale and every cancelled
 * order would count as a position. Asked before the file is read as holdings,
 * so a holdings list that happens to have a date and a type column ("ETF",
 * "Aktie") must not end up here.
 */
export function looksLikeTransactions(text) {
  if (typeof text !== 'string') return false;
  const lines = textLines(text.slice(0, 200000));
  if (isIBKRStatement(lines)) return false;
  for (let at = 0; at < Math.min(lines.length, 15); at++) {
    const delimiter = [';', '\t', ','].map(d => [d, lines[at].split(d).length]).sort((x, y) => y[1] - x[1])[0][0];
    const cols = splitCSV(lines[at], delimiter).map(c => c.toLowerCase().replace(/_/g, ' ').replace(/\s*\(.*\)$/, '').trim());
    if (cols.length < 3 || !cols.some(c => BOOKING_DATE.test(c))) continue;
    if (cols.some(c => POSITION_COLUMN.test(c))) return false;
    if (cols.some(c => BOOKING_ID.test(c))) return true;
    const kinds = cols.flatMap((c, i) => BOOKING_KIND.test(c) ? [i] : []);
    if (!kinds.length) continue;
    const rows = lines.slice(at + 1, at + 201).map(l => splitCSV(l, delimiter)).filter(c => c.length > 2);
    return !rows.length || kinds.some(i => rows.filter(c => BOOKING_WORD.test((c[i] || '').replace(/_/g, ' '))).length * 2 >= rows.length);
  }
  return false;
}

// The section is called differently in each language of the client portal.
const IBKR_POSITIONS = /^"?(?:Open Positions|Positions|Offene Positionen)"?,"?(Header|Data)\b/;
const IBKR_INSTRUMENTS = /^"?(?:Financial Instrument Information|Informationen? (?:zu|über|zum|zur)\b[^,"]*Finanzinstrument[^,"]*)"?,"?(Header|Data)\b/i;
export const isIBKRStatement = lines => lines.some(l => IBKR_POSITIONS.exec(l)?.[1] === 'Header');

/**
 * Interactive Brokers activity statement: one file with many tables. Every
 * line names its table and whether it is a header or data. Statements call the
 * price "Close Price" or "Mark Price" and the value "Value" or "Mark Value".
 */
function readIBKRStatement(rawLines, info, facts) {
  if (!isIBKRStatement(rawLines)) return null;
  const column = (headers, ...names) => { for (const n of names) { const i = headers.findIndex(h => n.test(h)); if (i >= 0) return i; } return -1; };
  // The instrument table knows name and ISIN; the positions only name the ticker.
  const instruments = new Map();
  let head = null;
  for (const line of rawLines) {
    const kind = IBKR_INSTRUMENTS.exec(line)?.[1];
    if (!kind) continue;
    const cells = splitCSV(line, ',').slice(2);
    if (/header/i.test(kind)) { head = { sym: column(cells, /^symbol$/i), name: column(cells, /^(description|beschreibung)$/i), id: column(cells, /^(security id|wertpapier-?\s?id)$/i) }; continue; }
    if (!head || head.sym < 0) continue;
    const isin = (cells.filter((_, i) => i === head.id)[0] || '').toUpperCase();
    // "BRK B, BRK.B": several symbols of one instrument.
    for (const sym of (cells[head.sym] || '').split(',')) if (sym.trim()) instruments.set(sym.trim(), { name: cells[head.name] || '', isin: ISIN.test(isin) ? isin : '' });
  }
  // IBKR activity statements are comma-separated and always US-formatted.
  // Every row is in the currency of its listing, so without that column the user has to say.
  fileFormat = 'en';
  facts.brokerCurrency = '';
  if (info) info.numberFormat = { format: 'en', ambiguous: false };
  let cols = null, currencyIdx = [];
  return rawLines.map(line => {
    const kind = IBKR_POSITIONS.exec(line)?.[1];
    if (!kind) return null;
    const data = splitCSV(line, ',').slice(2);
    // Stocks, options and bonds can each bring a header of their own.
    if (kind === 'Header') {
      currencyIdx = currencyColumns(data);
      cols = { type: column(data, /^DataDiscriminator$/i), sym: column(data, /^symbol$/i), name: column(data, /^(description|beschreibung)$/i),
        qty: column(data, /^(quantity|menge|anzahl)$/i), price: column(data, /^mark price$/i, /^(close price|closing price|schlu(ss|ß)kurs)$/i),
        value: column(data, /^(mark value|position value)$/i, /^(value|wert)$/i), buyPrice: column(data, /^(cost price|einstands?\s?(kurs|preis))$/i),
        buyCost: column(data, /^(cost basis|kostenbasis|einstandswert)$/i) };
      return null;
    }
    if (!cols || (cols.type >= 0 && !/^(summary|zusammenfassung|übersicht)$/i.test(data[cols.type]))) return null;
    const sym = data[cols.sym] || '';
    if (!sym || sym === 'Symbol' || sym === 'Total') return null;
    const known = instruments.get(sym);
    const qty = parseDE(data[cols.qty]), value = parseDE(data[cols.value]), buyCost = parseDE(data[cols.buyCost]);
    let price = parseDE(data[cols.price]), buyPrice = parseDE(data[cols.buyPrice]);
    // An option is quoted per share but counts for a hundred.
    if (qty > 0 && value > 0 && !amountsAgree({ qty, price, value })) { price = value / qty; buyPrice = buyCost / qty; }
    return { currency: rowCurrency(data, currencyIdx), name: (cols.name >= 0 && data[cols.name]) || known?.name || sym, isin: known?.isin || '', wkn: sym, type: 'Asset',
      qty, buyPrice, buyCost, price, priceDate: '', value,
      gainEur: value - buyCost, gainPct: buyCost > 0 ? (value - buyCost) / buyCost * 100 : 0 };
  }).filter(Boolean);
}

function parseRows(text, info, facts, mapping) {
  const rawLines = text.trim().split(/\r?\n/).filter(l => l.trim());
  if (rawLines.length < 2) return [];

  const statement = !mapping && readIBKRStatement(rawLines, info, facts);
  if (statement) return statement;

  const table = mapping || findHeader(rawLines, h => readablePositions(positionColumns(h)));
  let startIdx = table?.at ?? 0;
  if (!table && !/isin|symbol|name|bezeichnung|beschreibung|holding|produkt|titel|wpnr|wpkurs|bez1|kwww/i.test(rawLines[0])) {
    const hIdx = rawLines.findIndex(l => /isin|symbol|name|bezeichnung|holding|produkt|titel|wpnr|wpkurs|bez1|kwww/i.test(l));
    if (hIdx > 0) startIdx = hIdx;
  }
  const lines = rawLines.slice(startIdx);
  const headerLine = lines[0];
  const sc = (headerLine.match(/;/g)||[]).length, cc = (headerLine.match(/,/g)||[]).length;
  const tc = (headerLine.match(/\t/g)||[]).length;
  const delimiter = table ? table.delimiter : tc > sc && tc > cc ? '\t' : sc >= cc ? ';' : ',';
  const headers = splitCSV(headerLine, delimiter).map(h => h.replace(/^﻿/, ''));
  const body = lines.slice(1, MAX_ROWS + 1).map(l => splitCSV(l, delimiter));
  const numberFormat = mapping?.numberFormat ? { format: mapping.numberFormat, ambiguous: false } : detectNumberFormat(body, delimiter);
  fileFormat = numberFormat.format;
  if (numberFormat.ambiguous) numberFormat.reading = parseDE(numberFormat.example);
  if (info) Object.assign(info, { numberFormat, lines: body.length });

  const columns = mapping?.columns || positionColumns(headers);
  const currencyOf = currencyReader(headers, body, columns);

  const isZero = !mapping && headers.includes('Kaufkurs') && headers.includes('Erfolg [EUR]');
  const isScalable = headers.includes('Bezeichnung') && headers.includes('Einstandskurs') && headers.includes('Einstandswert') && !headers.includes('Bestand');
  // New Smartbroker+ export format (comma-delimited, ALL CAPS headers)
  const isSmartbrokerNew = headers.includes('MARKTWERT') && headers.includes('GEWINN ABSOLUT');
  // Technical Baader Bank export ("XXX-BEZ1"); the readable one goes by its column names below.
  const isSmartbrokerPlus = !isSmartbrokerNew && !isScalable && headers.some(h => /wpnr|wpkurs|bez1|kwww/i.test(h));
  const isRobinhood = headers.includes('Average Buy Price') && headers.includes('Equity') && headers.includes('Symbol');
  const isFidelity = headers.includes('Average Cost Basis') && headers.includes('Description') && (headers.includes('Current Value') || headers.includes('Last Price'));
  const isSchwab = headers.includes('Security Type') && headers.includes('Market Value') && headers.includes('Symbol');
  const isWebull = headers.includes('Cost/Share') && headers.includes('Market Price') && headers.includes('Market Value');
  const isETrade = headers.includes('Qty') && headers.includes('Market Value') && headers.some(h => /Day.s Gain|Total Gain/i.test(h));
  const isVanguard = headers.includes('Share Price') && headers.includes('Total Value') && (headers.includes('Shares') || headers.includes('Average Cost Basis'));
  const isMerrillEdge = headers.includes('Unit Cost') && headers.includes('Market Value') && headers.includes('Symbol');
  const isRevolut = headers.includes('Price per share') && headers.includes('Total value') && headers.includes('Ticker');
  const isTrading212 = headers.includes('Average price') && headers.includes('Ticker') && headers.includes('Return %');
  const isTigerBrokers = headers.includes('Average Cost') && headers.includes('Last Price') && headers.includes('Unrealized P/L');
  const isFutu = (headers.includes('Holding Shares') && headers.includes('Cost Price')) ||
    (headers.includes('Avg Cost') && headers.includes('Mkt Value'));
  const isLightyear = headers.includes('Instrument') && headers.includes('Average price') && headers.includes('Current price');
  // IBKR Flex Query (Open Positions section): plain CSV whose headers are either the
  // display names ("Mark Price") or the field names ("MarkPrice"), depending on the query.
  const flexCol = re => headers.find(h => re.test(h.replace(/\s+/g, '')));
  const flex = { sym: flexCol(/^symbol$/i), desc: flexCol(/^description$/i), qty: flexCol(/^quantity$/i),
    price: flexCol(/^markprice$/i), value: flexCol(/^(markvalue|positionvalue)$/i),
    buyPrice: flexCol(/^(costprice|costbasisprice)$/i), buyCost: flexCol(/^(costbasis|costbasismoney)$/i) };
  const isIBKRFlex = Boolean(flex.sym && flex.qty && flex.price && (flex.buyPrice || flex.buyCost));

  // US brokers report in dollars without saying so. IBKR, Futu and Tiger trade
  // in several currencies: a file that names none leaves the question open.
  const isMultiCurrency = isIBKRFlex || isFutu || isTigerBrokers;
  const isUS = !isMultiCurrency && (isRobinhood || isFidelity || isSchwab || isWebull || isETrade || isVanguard || isMerrillEdge
    || headers.some(h => h.includes('$')));   // "Gain/Loss $"
  facts.brokerCurrency = isUS ? 'USD' : isMultiCurrency ? '' : 'EUR';
  const currencyIdx = currencyColumns(headers);

  return lines.slice(1).map(line => {
    if (!line.trim()) return null;
    const cells = splitCSV(line, delimiter);
    const holding = mapping ? readColumns(cells) : readRow(cells);
    if (!holding) return null;
    const currency = holding.currency ?? rowCurrency(cells, currencyIdx);
    const unclear = currency && currency !== 'EUR' && !isUS && !isMultiCurrency && !amountsAgree(holding);
    return { ...holding, currency: unclear ? null : currency };
  }).filter(Boolean);

  function readRow(cells) {
    const r = {};
    headers.forEach((h, i) => { r[h] = cells[i] ?? ''; });

    if (isIBKRFlex) {
      const sym = r[flex.sym];
      if (!sym || sym === flex.sym || sym === 'Total') return null;
      const qty = parseDE(r[flex.qty]), price = parseDE(r[flex.price]);
      const value = flex.value ? parseDE(r[flex.value]) : qty * price;
      const buyPrice = flex.buyPrice ? parseDE(r[flex.buyPrice]) : 0;
      const buyCost = flex.buyCost ? parseDE(r[flex.buyCost]) : qty * buyPrice;
      return { name: (flex.desc && r[flex.desc]) || sym, isin: '', wkn: sym, type: 'Asset',
        qty, buyPrice: buyPrice || (qty ? buyCost / qty : 0), buyCost, price, priceDate: '', value,
        gainEur: value - buyCost, gainPct: buyCost > 0 ? (value - buyCost) / buyCost * 100 : 0 };
    }
    if (isZero) {
      if (!r['Name']) return null;
      return { name:r['Name'], isin:r['ISIN'], wkn:r['WKN'], type:r['Art'],
        qty:parseDE(r['Anzahl']), buyPrice:parseDE(r['Kaufkurs']), buyCost:parseDE(r['Kaufwert']),
        price:parseDE(r['Kurs']), priceDate:r['Kursdatum']||'', value:parseDE(r['Wert']),
        gainPct:parseDE(r['Erfolg [%]']), gainEur:parseDE(r['Erfolg [EUR]']) };
    }
    if (isScalable) {
      if (!r['Bezeichnung']) return null;
      return { name:r['Bezeichnung'], isin:r['ISIN'], wkn:r['WKN'], type:'Asset',
        qty:parseDE(r['Anzahl']), buyPrice:parseDE(r['Einstandskurs']), buyCost:parseDE(r['Einstandswert']),
        price:parseDE(r['Kurs']), priceDate:'', value:parseDE(r['Kurswert']),
        gainPct:parseDE(r['Erfolg relativ']), gainEur:parseDE(r['Erfolg absolut']) };
    }
    if (isSmartbrokerNew) {
      if (!r['ISIN'] && !r['NAME 1']) return null;
      // NAME 1 is sometimes the issuer (e.g. "Tradegate AG") — combine with NAME 2 for the full product name
      const name = [r['NAME 1'], r['NAME 2']].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
      // Find quantity column robustly — STÜCKE may encode differently on non-UTF-8 files
      const qtyH = headers.find(h => /st.cke/i.test(h)) || 'STÜCKE';
      const einstandskursH = headers.find(h => /einstandskurs\s*pro/i.test(h)) || 'EINSTANDSKURS PRO STÜCK';
      const marktkursH    = headers.find(h => /marktkurs\s*pro/i.test(h))    || 'MARKTKURS PRO STÜCK';
      // All monetary values from Smartbroker+ are German-locale — use parseGerman to avoid
      // misreading "4.031" (four thousand thirty-one) as 4.031 (four point zero three one)
      const qty      = parseGerman(r[qtyH]);
      const buyPrice = parseGerman(r[einstandskursH]);
      const price    = parseGerman(r[marktkursH]);
      const buyCost  = parseGerman(r['EINSTANDSWERT']);
      const value    = parseGerman(r['MARKTWERT']);
      const gainEur  = parseGerman(r['GEWINN ABSOLUT']);
      const gainPct  = parseGerman(r['GEWINN RELATIV']);
      return { name, isin: r['ISIN'] || '', wkn: r['WKN'] || '', type: r['ASSETKLASSE'] || 'Asset',
        qty, buyPrice, buyCost, price, priceDate: r['KURSDATUM'] || '', value, gainEur, gainPct };
    }
    if (isSmartbrokerPlus) {
      const nameK = headers.find(h => /bez1|bezeichnung|name/i.test(h));
      const isinK = headers.find(h => /isin/i.test(h)) || headers.find(h => /wpnr/i.test(h) && !/id/i.test(h));
      const wknK = headers.find(h => /wkn/i.test(h)) || headers.find(h => /wpnrid|wpnid/i.test(h));
      const qtyK = headers.find(h => /nw|bestand|anzahl|stk|stück|shares/i.test(h));
      const priceK = headers.find(h => /^(wpkurs|kurs)$/i.test(h)) || headers.find(h => /wpkurs|kurs|preis|price/i.test(h));
      const valueK = headers.find(h => /^(kwww|wert|kurswert)$/i.test(h)) || headers.find(h => /kwww|wert|kurswert|value/i.test(h));
      const buyPK = headers.find(h => /einstandskurs|kaufkurs|buy\s*price|avg/i.test(h));
      const buyCostK = headers.find(h => /einstandswert|kaufwert/i.test(h));
      const gainEK = headers.find(h => /erfolg\s*absolut|gewinn|p&l/i.test(h));
      const gainPK = headers.find(h => /erfolg\s*relativ/i.test(h));

      if (!nameK || !qtyK || !r[nameK]) return null;

      const qty = parseDE(r[qtyK]);
      const price = priceK ? parseDE(r[priceK]) : 0;
      const value = valueK ? parseDE(r[valueK]) : qty * price;
      const buyPrice = buyPK ? parseDE(r[buyPK]) : 0;
      const buyCost = buyCostK ? parseDE(r[buyCostK]) : (qty * buyPrice);

      const gainEur = gainEK ? parseDE(r[gainEK]) : (value - buyCost);
      const gainPct = gainPK ? parseDE(r[gainPK]) : (buyCost > 0 ? (value - buyCost) / buyCost * 100 : 0);

      return { name: r[nameK], isin: isinK ? r[isinK] : '', wkn: wknK ? r[wknK] : '', type: 'Asset',
        qty, buyPrice, buyCost, price, priceDate: '', value, gainEur, gainPct };
    }
    if (isRobinhood) {
      if (!r['Symbol'] || r['Symbol']==='Symbol') return null;
      const qty=parseDE(r['Quantity']), buyPrice=parseDE(r['Average Buy Price']), value=parseDE(r['Equity']);
      const buyCost=qty*buyPrice;
      return { name:r['Name']||r['Symbol'], isin:'', wkn:r['Symbol'], type:r['Type']||'Asset',
        qty, buyPrice, buyCost, price:qty>0?value/qty:0, priceDate:'', value,
        gainEur:value-buyCost, gainPct:buyCost>0?(value-buyCost)/buyCost*100:0 };
    }
    if (isFidelity) {
      if (!r['Symbol']||r['Symbol']==='Symbol'||r['Symbol']==='Pending Activity') return null;
      const qty=parseDE(r['Quantity']), price=parseDE(r['Last Price']), value=parseDE(r['Current Value']);
      const buyPrice=parseDE(r['Average Cost Basis']), buyCost=parseDE(r['Cost Basis Total'])||qty*buyPrice;
      return { name:r['Description']||r['Symbol'], isin:'', wkn:r['Symbol'], type:r['Type']||'Asset',
        qty, buyPrice, buyCost, price, priceDate:'', value,
        gainEur:parseDE(r['Total Gain/Loss Dollar'])||value-buyCost,
        gainPct:parseDE(r['Total Gain/Loss Percent'])||(buyCost>0?(value-buyCost)/buyCost*100:0) };
    }
    if (isSchwab) {
      if (!r['Symbol']||r['Symbol']==='Symbol'||r['Symbol']==='Cash & Cash Investments') return null;
      const qty=parseDE(r['Quantity']), price=parseDE(r['Price']), value=parseDE(r['Market Value']);
      const buyCost=parseDE(r['Cost Basis']), buyPrice=qty>0?buyCost/qty:0;
      return { name:r['Description']||r['Symbol'], isin:'', wkn:r['Symbol'], type:r['Security Type']||'Asset',
        qty, buyPrice, buyCost, price, priceDate:'', value,
        gainEur:parseDE(r['Gain/Loss $']), gainPct:parseDE(r['Gain/Loss %']) };
    }
    if (isWebull) {
      if (!r['Symbol']||r['Symbol']==='Symbol') return null;
      const qty=parseDE(r['Quantity']), price=parseDE(r['Market Price']), value=parseDE(r['Market Value']);
      const buyPrice=parseDE(r['Cost/Share']), buyCost=parseDE(r['Total Cost']);
      return { name:r['Name']||r['Symbol'], isin:'', wkn:r['Symbol'], type:'Asset',
        qty, buyPrice, buyCost, price, priceDate:'', value,
        gainEur:parseDE(r['Unrealized P&L']), gainPct:parseDE(r['Unrealized P&L%']) };
    }
    if (isETrade) {
      if (!r['Symbol']||r['Symbol']==='Symbol'||!r['Qty']) return null;
      const qty=parseDE(r['Qty']), price=parseDE(r['Price']), value=parseDE(r['Market Value']);
      const gainH=headers.find(h=>/Total Gain.*Unrealized/i.test(h));
      const gainEur=gainH?parseDE(r[gainH]):0;
      const buyCost=value-gainEur, buyPrice=qty>0?buyCost/qty:0;
      return { name:r['Description']||r['Symbol'], isin:'', wkn:r['Symbol'], type:r['Held As']||'Asset',
        qty, buyPrice, buyCost, price, priceDate:r['Last Price Date']||'', value,
        gainEur, gainPct:buyCost>0?gainEur/buyCost*100:0 };
    }
    if (isVanguard) {
      if (!r['Symbol']||r['Symbol']==='Symbol'||!r['Shares']) return null;
      const qty=parseDE(r['Shares']), price=parseDE(r['Share Price']), value=parseDE(r['Total Value']);
      const buyPrice=parseDE(r['Average Cost Basis'])||price;
      const buyCost=qty*buyPrice;
      const gainEur=parseDE(r['Unrealized Gain/Loss $'])||value-buyCost;
      const gainPct=parseDE(r['Unrealized Gain/Loss %'])||(buyCost>0?gainEur/buyCost*100:0);
      return { name:r['Security']||r['Symbol'], isin:'', wkn:r['Symbol'], type:'Asset',
        qty, buyPrice, buyCost, price, priceDate:'', value, gainEur, gainPct };
    }
    if (isMerrillEdge) {
      if (!r['Symbol']||r['Symbol']==='Symbol') return null;
      const qty=parseDE(r['Quantity']), price=parseDE(r['Current Price']), value=parseDE(r['Market Value']);
      const buyPrice=parseDE(r['Unit Cost']), buyCost=parseDE(r['Total Cost'])||qty*buyPrice;
      const gainEur=parseDE(r['Gain/Loss'])||value-buyCost;
      return { name:r['Description']||r['Symbol'], isin:'', wkn:r['Symbol'], type:'Asset',
        qty, buyPrice, buyCost, price, priceDate:'', value,
        gainEur, gainPct:buyCost>0?gainEur/buyCost*100:0 };
    }
    if (isRevolut) {
      if (!r['Ticker']||r['Ticker']==='Ticker') return null;
      const qty=parseDE(r['Quantity']), price=parseDE(r['Price per share']), value=parseDE(r['Total value']);
      return { name:r['Name']||r['Ticker'], isin:'', wkn:r['Ticker'], type:r['Type']||'Asset',
        qty, buyPrice:0, buyCost:0, price, priceDate:'', value, gainEur:0, gainPct:0 };
    }
    if (isTrading212) {
      if (!r['Ticker']||r['Ticker']==='Ticker') return null;
      const qty=parseDE(r['Quantity']), price=parseDE(r['Current price']), value=parseDE(r['Value']||r['Total value']);
      const buyPrice=parseDE(r['Average price']), buyCost=qty*buyPrice;
      const gainEur=value-buyCost;
      return { name:r['Company name']||r['Name']||r['Ticker'], isin:'', wkn:r['Ticker'], type:'Asset',
        qty, buyPrice, buyCost, price, priceDate:'', value,
        gainEur, gainPct:buyCost>0?gainEur/buyCost*100:parseDE(r['Return %']) };
    }
    if (isTigerBrokers) {
      if (!r['Symbol']||r['Symbol']==='Symbol') return null;
      const qty=parseDE(r['Quantity']), price=parseDE(r['Last Price']), value=parseDE(r['Market Value']);
      const buyPrice=parseDE(r['Average Cost']), buyCost=qty*buyPrice;
      const gainEur=parseDE(r['Unrealized P/L'])||value-buyCost;
      const gainPct=parseDE(r['Unrealized P/L%'])||(buyCost>0?gainEur/buyCost*100:0);
      return { name:r['Name']||r['Symbol'], isin:'', wkn:r['Symbol'], type:'Asset',
        qty, buyPrice, buyCost, price, priceDate:'', value, gainEur, gainPct };
    }
    if (isFutu) {
      if (!r['Symbol']||r['Symbol']==='Symbol') return null;
      let qty,buyPrice,price,value,buyCost,gainEur,gainPct;
      if (headers.includes('Holding Shares')) {
        qty=parseDE(r['Holding Shares']); buyPrice=parseDE(r['Cost Price']); price=parseDE(r['Current Price']);
        value=parseDE(r['Market Value']); buyCost=qty*buyPrice;
        gainEur=parseDE(r['Unrealized P/L'])||value-buyCost;
        gainPct=parseDE(r['Unrealized P/L(%)'])||(buyCost>0?gainEur/buyCost*100:0);
      } else {
        qty=parseDE(r['Qty']); buyPrice=parseDE(r['Avg Cost']); price=parseDE(r['Mkt Price']);
        value=parseDE(r['Mkt Value']); buyCost=qty*buyPrice;
        gainEur=parseDE(r["Total P/L($)"])||value-buyCost;
        gainPct=parseDE(r["Total P/L(%)"])||(buyCost>0?gainEur/buyCost*100:0);
      }
      return { name:r['Name']||r['Symbol'], isin:'', wkn:r['Symbol'], type:'Asset',
        qty, buyPrice, buyCost, price, priceDate:'', value, gainEur, gainPct };
    }
    if (isLightyear) {
      if (!r['Instrument']) return null;
      const qty=parseDE(r['Quantity']), price=parseDE(r['Current price']), value=parseDE(r['Value']);
      const buyPrice=parseDE(r['Average price']), buyCost=qty*buyPrice;
      return { name:r['Instrument'], isin:r['ISIN']||'', wkn:'', type:'Asset',
        qty, buyPrice, buyCost, price, priceDate:'', value,
        gainEur:value-buyCost, gainPct:buyCost>0?(value-buyCost)/buyCost*100:0 };
    }

    return readColumns(cells);
  }

  /** Any other file: whatever the column names (or the column mapper) say. */
  function readColumns(cells) {
    const text = k => (columns[k] === undefined ? '' : cells[columns[k]] ?? '').trim();
    // Some banks put ISIN and WKN or ticker into one cell.
    const identifiers = text('isin').split(/[\s/|]+/).filter(Boolean);
    const isin = identifiers.find(v => ISIN.test(v.toUpperCase())) || (columns.wkn === undefined && identifiers.length > 1 ? '' : identifiers[0]) || '';
    const wkn = text('wkn') || identifiers.find(v => v !== isin) || '';
    const name = text('name') || wkn || isin;
    const count = text('qty'), qty = parseDE(count);
    // Totals and cash have no quantity. One that is not a number stays visible, so it can be corrected.
    if (!name || !count || count === headers[columns.qty] || (!qty && /^[\d.,\s-]+$/.test(count))) return null;
    const amount = {}, code = {};
    for (const k of ['value', 'price', 'buyCost', 'buyPrice']) { amount[k] = parseDE(text(k)); code[k] = amount[k] ? currencyOf(k, cells) : ''; }
    // The value says what the position is in; amounts in another currency are left out and follow from the rest.
    const agrees = amountsAgree({ qty, price: amount.price, value: amount.value });
    const named = [code.value, code.buyCost, code.price, code.buyPrice].find(Boolean) || '';
    const currency = code.value || !named ? code.value : agrees ? named : '';
    for (const k of ['price', 'buyCost', 'buyPrice']) if (amount.value && code[k] !== currency && (code[k] || (k === 'price' && !agrees))) amount[k] = 0;
    const { price } = amount;
    const buyCost = amount.buyCost || qty * amount.buyPrice, buyPrice = amount.buyPrice || buyCost / qty;
    const value = amount.value || qty * price;
    const gainEur = buyCost ? value - buyCost : parseDE(text('gain'));
    return { name, isin, wkn, type: 'Asset', qty, buyPrice, buyCost, price, priceDate: '', value, gainEur,
      gainPct: buyCost > 0 ? gainEur / buyCost * 100 : parseDE(text('gainPct')), currency };
  }
}

/**
 * Spreadsheet-safe cell: quoted, and a leading = + - @ or tab/CR is
 * neutralised with a quote prefix so Excel/Sheets never evaluate a
 * holding name as a formula (CSV injection).
 */
function csvCell(v) {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}

/**
 * Holdings from the manual entry form: { name, symbol, isin, qty, buyPrice, price } with prices in EUR.
 * The picked symbol stays the holding's quote symbol, so live prices come from the same listing.
 */
export function manualHoldings(rows) {
  return (rows || []).slice(0, MAX_ROWS).map(r => {
    const qty = Number(r.qty) || 0, price = Number(r.price) || 0, buyPrice = Number(r.buyPrice) || 0;
    const value = qty * price, buyCost = qty * buyPrice;
    const holding = sanitizeHolding({ name: r.name, isin: r.isin, wkn: r.symbol, type: 'Asset', qty, buyPrice, buyCost, price,
      priceDate: '', value, gainEur: buyCost ? value - buyCost : 0, gainPct: buyCost ? (value - buyCost) / buyCost * 100 : 0 });
    const quoteSymbol = String(r.symbol || '').trim().toUpperCase();
    return holding && quoteSymbol && validQuoteSymbol(quoteSymbol) ? { ...holding, quoteSymbol } : holding;
  }).filter(Boolean);
}

/** At least `min` decimals, more (up to 8) only for small amounts that need them, such as 0.00042 BTC. */
const plain = (n, min) => {
  const v = Number(n) || 0, short = v.toFixed(min);
  return Math.abs(v - Number(short)) < 1e-9 ? short : v.toFixed(8).replace(/0+$/, '');
};

/** The portfolio as CSV lines, header first. */
export function portfolioCSVLines(holdings) {
  const headers = ['Name', 'ISIN', 'WKN', 'Anzahl', 'Kaufkurs', 'Kaufwert', 'Kurs', 'Kurswert', 'Gewinn/Verlust (EUR)', 'Gewinn/Verlust (%)'];
  const lines = [headers.join(',')];

  holdings.forEach(h => {
    const row = [
      csvCell(h.name),
      csvCell(h.isin),
      csvCell(h.wkn || h.symbol),
      plain(h.qty, 4),
      Math.abs(h.buyPrice || 0) < 1 ? plain(h.buyPrice, 2) : (h.buyPrice || 0).toFixed(2),
      (h.buyCost || 0).toFixed(2),
      Math.abs(h.price || 0) < 1 ? plain(h.price, 2) : (h.price || 0).toFixed(2),
      (h.value || 0).toFixed(2),
      (h.gainEur || 0).toFixed(2),
      (h.gainPct || 0).toFixed(2),
    ];
    lines.push(row.join(','));
  });

  return lines;
}

export function exportPortfolioCSV(holdings) {
  if (!holdings || !holdings.length) return;
  downloadCSV(`Celex-Portfolio-${new Date().toISOString().slice(0, 10)}.csv`, portfolioCSVLines(holdings));
}

/**
 * The broker template as a ready CSV file: header row plus one example row
 * marked as such, so the column format (decimal comma, ISIN) is visible.
 * Semicolon-separated so spreadsheet apps with German locale split it.
 */
export const TEMPLATE_EXAMPLE_NAME = 'Beispielzeile – vor dem Import ersetzen';
/** The same marker in the English template (public/en/help/import-portfolio-csv/). */
export const TEMPLATE_EXAMPLE_NAME_EN = 'Example row – replace before importing';

export function templateCSVLines(header) {
  const cols = String(header || '').split(',').map(c => c.trim()).filter(Boolean);
  const example = cols.map(c => {
    const k = c.toLowerCase();
    if (/^(name|bezeichnung|description|produkt|titel|instrument)/.test(k)) return TEMPLATE_EXAMPLE_NAME;
    if (k === 'isin') return 'IE00B4L5Y983';
    if (k === 'wkn') return 'A0RPWH';
    if (/symbol|ticker/.test(k)) return 'EUNL';
    if (/anzahl|stück|stk|bestand|menge|quantity|qty|shares|units/.test(k)) return '10';
    if (/gain|gewinn|erfolg/.test(k)) return '200,00';
    if (/wert|value|cost basis money|^cost basis$/.test(k)) return /cost/.test(k) ? '800,00' : '1000,00';
    if (/kauf|einstand|cost|buy|open/.test(k)) return '80,00';
    if (/kurs|price|preis|traded/.test(k)) return '100,00';
    if (/währung|currency/.test(k)) return 'EUR';
    return '';
  });
  const cell = v => (/[;"\r\n]|^[=+\-@]/.test(v) ? csvCell(v) : v);
  return [cols.map(cell).join(';'), example.map(cell).join(';')];
}

/** Download rows (arrays of cells) or prebuilt lines as a UTF-8 CSV file. The byte order mark makes Excel read the umlauts right. */
export function downloadCSV(filename, lines) {
  const content = lines.map(l => Array.isArray(l) ? l.map(c => typeof c === 'number' ? c.toFixed(2) : csvCell(c)).join(',') : l).join('\n');
  const blob = new Blob([content.startsWith('\uFEFF') ? content : '\uFEFF' + content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
