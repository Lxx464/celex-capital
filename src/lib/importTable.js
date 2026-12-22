import { splitCSV } from './csv';

/**
 * Which column of an import file means what. Brokers name the same thing in
 * many ways ("Stück/Nominale", "Bewertungskurs", "Marktwert"), so every header
 * is brought to one plain form first and then looked up here. The column
 * mapper starts from the same answer, and what the user picks there goes
 * through the same readers.
 */

/** "Stück/Nom. (EUR)" becomes "stuck/nom eur": lower case, no accents, no brackets or dots. */
export const plainHeader = h => String(h ?? '').replace(/^\uFEFF/, '').toLowerCase()
  .replace(/ß/g, 'ss').replace(/ø/g, 'o').replace(/€/g, ' eur ').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[_.:*()[\]"']+/g, ' ').replace(/\beuro\b/g, 'eur').replace(/\s*([/&])\s*/g, '$1').replace(/\s+/g, ' ').trim();

const EURO = /(?:^| )(?:in )?eur$/;
const withoutEuro = plain => plain.replace(EURO, '').trim();

// Best name first: with "Kurs" and "Akt. Kurs" in one file, "Akt. Kurs" is the price.
const names = list => list.split('|');
const POSITION_NAMES = {
  name: names('name|bezeichnung|wertpapier|wertpapiername|wertpapierbezeichnung|name des wertpapiers|titel|titel/fonds|instrument|instrumentenname|produkt|produktname|product|product name|holding|holding name|security|security name|security description|company|company name|fund|fund name|asset|asset name|description|beschreibung'),
  isin: names('isin|isin code|isin-code|isin-nr|isin nummer|symbol/isin|ticker/isin|wkn/isin|isin/wkn|isin/symbol'),
  wkn: names('wkn|symbol|ticker|ticker symbol|ticker-symbol|kurzel|valor|valorennummer'),
  qty: names('anzahl|quantity|qty|stuck|stk|stuckzahl|stucke|menge|units|share|shares|no of shares|number of shares|bestand|aktueller bestand|gesamtbestand|depotbestand|stuck/nominale|stuck/nominal|stuck/nom|stk/nom|stk/nominale|anzahl/nominale|bestand/nominale|stuck bzw nominale|nominale/stuck|nominal/stuck|nominale|nominal|nom|nennwert|position|holding quantity|aantal|amount'),
  price: names('aktueller kurs|akt kurs|kurs aktuell|current price|bewertungskurs|marktkurs|marktkurs pro stuck|marktpreis|market price|mark price|aktueller preis|letzter kurs|letzter preis|last price|last traded|last|schlusskurs|closing price|close price|closing|kurs|kurs je stuck|kurs pro stuck|share price|price|quote|unit price|nav|preis'),
  buyPrice: names('kaufkurs|einstandskurs|einstandskurs pro stuck|einstandskurs je stuck|o kaufkurs|o einstandskurs|durchschnittlicher kaufkurs|durchschnittlicher einstandskurs|mittlerer kaufkurs|durchschnittskurs|einstandspreis|kaufpreis|o kaufpreis|durchschnittlicher kaufpreis|durchschnittspreis|o kurs|o preis|einkaufskurs|einkaufspreis|anschaffungskurs|anschaffungspreis|buy price|average buy price|avg buy price|open price|average open price|avg open price|average price|avg price|average cost price|average cost basis|average cost|avg cost|cost/share|cost per share|cost price|unit cost|purchase price'),
  buyCost: names('kaufwert|einstandswert|kaufsumme|kaufbetrag|einstandssumme|einstandsbetrag|gesamter einstand|anschaffungswert|anschaffungskosten|investiert|investierter betrag|cost basis total|cost basis|total cost basis|total cost|cost|invested|invested amount|invested value|book cost|book value'),
  value: names('kurswert|marktwert|aktueller wert|aktueller kurswert|aktueller marktwert|wert aktuell|market value|current value|mark value|position value|positionswert|holding value|depotwert|bestandswert|gesamtwert|total value|wert|value|gegenwert|gesamt|equity'),
  gain: names('erfolg|erfolg absolut|gewinn|gewinn absolut|absoluter gewinn|gewinn/verlust|gewinn/verlust absolut|g/v|gain/loss|gain/loss $|unrealized p&l|unrealized p/l|unrealized gain/loss|gesamtergebnis|kursgewinn'),
  gainPct: names('erfolg %|gewinn/verlust %|rendite|rendite %|erfolg relativ|gewinn relativ|relativer gewinn|gain/loss %|unrealized p&l%|unrealized p&l %|unrealized p/l %|p&l%|p&l %|return %'),
};
const BOOKING_NAMES = {
  date: names('datetime|date/time|ausfuhrungsdatum|ausfuhrung datum|ausfuhrungstag|trade date|tradedate|execution date|executed at|handelstag|handelsdatum|schlusstag|transaction date|transactiondate|filled time|run date|date|datum|buchungstag|buchungsdatum|buchtag|time|zeitpunkt|activity date|process date|erstellt datum|valuta|settlement date'),
  time: names('ausfuhrung zeit|uhrzeit|zeit|time|tijd|erstellt zeit'),
  kind: names('type|typ|transaction type|transactiontype|transaktionstyp|transaktionsart|art|buchungsart|umsatzart|geschaftsart|action|aktion|vorgang|side|buy/sell|kauf/verkauf|richtung|direction|transaktion|transaction|order type|trans code|buchungsinformationen|transactietype|orderart'),
  category: names('category|assettype|asset type'),
  status: names('status|order status|orderstatus|state|zustand'),
  name: names('name|holdingname|holding name|wertpapiername|wertpapierbezeichnung|wertpapier|bezeichnung|instrument|produkt|product|security name|security|company name|company|titel|asset|description|beschreibung|holding|opmerking'),
  isin: names('isin|isin code|instrument isin|symbol/isin|isin/wkn|identifier'),
  wkn: names('symbol|ticker|ticker symbol|ticker-symbol|instrument symbol|wkn'),
  qty: names('anzahl ausgefuhrt|ausgefuhrte menge|ausgefuhrte anzahl|ausgefuhrte stuckzahl|filled quantity|filled qty|filled|executed quantity|filled shares|shares|no of shares|number of shares|stuck|stk|stucke|stuckzahl|anzahl|menge|quantity|qty|units|stuck/nominale|stuck/nominal|stuck/nom|stk/nom|nominale|nominal|nom|aantal'),
  price: names('ausfuhrung kurs|ausfuhrungskurs|ausfuhrungspreis|execution price|fill price|average price|avg price|trade price|tradeprice|price|price/share|price per share|unit price|kurs|kurs je stuck|kurs pro stuck|preis|preis je stuck|stuckpreis'),
  amount: names('bruttobetrag|gross amount|kurswert|trade money|trademoney|value|wert|amount|betrag|total|total amount|gesamtbetrag|gesamt|volumen|gegenwert|proceeds|waarde netto|waarde'),
  fee: names('fee|fees|gebuhr|gebuhren|provision|kosten|commission|ibcommission|entgelt'),
};
export const POSITION_FIELDS = ['name', 'isin', 'wkn', 'qty', 'buyPrice', 'buyCost', 'price', 'value'];
export const BOOKING_FIELDS = ['date', 'kind', 'name', 'isin', 'qty', 'price', 'amount', 'fee', 'status'];

export const ISIN = /^[A-Z]{2}[A-Z0-9]{9}[0-9]$/;

function columnsOf(headers, table) {
  const plain = headers.map(plainHeader), taken = new Set(), columns = {};
  for (const [field, aliases] of Object.entries(table)) {
    const hits = aliases.flatMap(alias => plain.flatMap((h, i) => (!taken.has(i) && withoutEuro(h) === alias ? [i] : [])));
    // "Wert" next to "Wert in EUR": the euro column is the one to read.
    const index = hits.find(i => EURO.test(plain[i])) ?? hits[0];
    if (index === undefined) continue;
    columns[field] = index;
    taken.add(index);
    // "Bruttobetrag" is empty in some files whenever it equals "Wert".
    if (field === 'amount' && hits.length > 1) columns.amount2 = hits.find(i => i !== index);
  }
  return columns;
}

/** Columns of a list of holdings: { field: index }, only the fields that were found. */
export function positionColumns(headers) {
  const columns = columnsOf(headers, POSITION_NAMES);
  // DEGIRO calls the number of shares "Amount"; everywhere else that is money.
  if (columns.qty !== undefined && plainHeader(headers[columns.qty]) === 'amount' && columns.price === undefined) delete columns.qty;
  return columns;
}

/** Columns of a list of bookings (purchases, sales, dividends …). */
export const bookingColumns = headers => columnsOf(headers, BOOKING_NAMES);

/** Enough to read positions: what it is, how many, and at least one amount. */
export const readablePositions = c => c.qty !== undefined && [c.name, c.isin, c.wkn].some(i => i !== undefined)
  && [c.price, c.value, c.buyPrice, c.buyCost].some(i => i !== undefined);

/** Enough to work out positions. Without a type column the sign of the quantity has to say it. */
export const readableBookings = c => c.date !== undefined && c.qty !== undefined && [c.name, c.isin, c.wkn].some(i => i !== undefined)
  && (c.price !== undefined || c.amount !== undefined);

const DELIMITERS = [';', '\t', ',', '|'];
export const textLines = text => text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim());

/**
 * The first line that names columns `readable` accepts. Banks put the account
 * number, the owner and a date above the table; "Name";"Max Muster" must not
 * be taken for the header.
 */
export function findHeader(lines, readable) {
  for (let at = 0; at < Math.min(lines.length, 60); at++) {
    for (const delimiter of DELIMITERS) {
      if (!lines[at].includes(delimiter)) continue;
      const headers = splitCSV(lines[at], delimiter);
      if (headers.length > 2 && readable(headers)) return { at, delimiter, headers };
    }
  }
  return null;
}

/** The table of a file nothing is known about, for the column mapper: the header is the first line of the longest regular block. */
export function guessTable(text) {
  const lines = textLines(text);
  let best = null;
  for (const delimiter of DELIMITERS) {
    const cells = lines.slice(0, 500).map(l => splitCSV(l, delimiter));
    const counts = new Map();
    cells.forEach(c => { if (c.length > 1) counts.set(c.length, (counts.get(c.length) || 0) + 1); });
    for (const [width, rows] of counts) {
      if (rows < 2 || (best && best.score >= (rows - 1) * width)) continue;
      best = { score: (rows - 1) * width, delimiter, at: cells.findIndex(c => c.length === width) };
    }
  }
  if (!best) return null;
  const known = findHeader(lines, h => readablePositions(positionColumns(h)) || readableBookings(bookingColumns(h)));
  const { at, delimiter } = known || best;
  return tableAt(lines, at, delimiter);
}

export function tableAt(lines, at, delimiter) {
  const headers = splitCSV(lines[at], delimiter).map(h => h.replace(/^\uFEFF/, ''));
  const rows = lines.slice(at + 1).map(l => splitCSV(l, delimiter)).filter(c => c.length > 1);
  return { at, delimiter, headers, rows };
}

/** Recognises the same export next month: the column names, without the data. */
export function tableSignature(headers) {
  let hash = 2166136261;
  for (const char of headers.map(plainHeader).join('|')) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return `${headers.length}-${(hash >>> 0).toString(16)}`;
}

const CURRENCY_NAME = /^(currency|currencyprimary|currency primary|ccy|wahrung|waehrung|buchungswahrung|kontowahrung|transaktionswahrung|币种|货币)$/;
const CURRENCY_AFTER = /^(currency\b.*|.*wahrung|ccy)$/;
const CODE = /^(?:[A-Z]{3}|GBp|GBX)$/;
const SIGNS = { $: 'USD', '€': 'EUR', '£': 'GBP' };

/**
 * Which currency each amount column is in, as far as the file says: a function
 * of (field, cells) that returns a code or ''. The header itself ("Wert in
 * EUR"), a currency column right behind the amount (ING, DEGIRO), the cell
 * ("USD 234,00") and last the one currency column of the file.
 */
export function currencyReader(headers, rows, columns) {
  const plain = headers.map(plainHeader);
  const sample = rows.slice(0, 200);
  const codesIn = i => { const filled = sample.map(r => (r[i] || '').trim()).filter(Boolean); return filled.length > 0 && filled.every(c => CODE.test(c)); };
  const general = plain.flatMap((h, i) => (CURRENCY_NAME.test(h) ? [i] : []));
  const behind = {};
  for (const [field, i] of Object.entries(columns)) {
    const next = plain[i + 1];
    if (next !== undefined && (next === '' || CURRENCY_AFTER.test(next)) && codesIn(i + 1)) behind[field] = i + 1;
  }
  // One currency column behind one of several amounts speaks for all of them.
  const amounts = ['price', 'value', 'buyPrice', 'buyCost', 'amount', 'amount2'].filter(f => columns[f] !== undefined);
  const paired = amounts.filter(f => behind[f] !== undefined).length > 1;
  return (field, cells) => {
    const i = columns[field];
    if (i === undefined) return '';
    if (EURO.test(plain[i])) return 'EUR';
    const code = at => { const c = (cells[at] || '').trim(); return CODE.test(c) ? c : ''; };
    if (paired && behind[field] !== undefined) return code(behind[field]);
    const cell = cells[i] || '';
    const written = cell.match(/^([A-Z]{3})\s?[-\d]|\d\s?([A-Z]{3})$/);
    if (written) return written[1] || written[2];
    const sign = cell.match(/[$€£]/);
    if (sign) return SIGNS[sign[0]];
    const own = general.length === 1 ? general[0] : behind[field];
    return own === undefined ? '' : code(own);
  };
}
