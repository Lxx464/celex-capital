import { detectNumberFormat, parseNumber, sanitizeHolding } from './csv';
import { bookingColumns, currencyReader, findHeader, ISIN, plainHeader, readableBookings, tableAt, textLines } from './importTable';
import { fileCurrency } from './importCurrency';

/**
 * Positions worked out from a list of bookings. Trade Republic and Scalable
 * Capital export every purchase and sale, but no list of what is in the
 * account now. The sum of the bookings is that list.
 *
 * Nothing is guessed: a position whose bookings do not add up (more sold than
 * bought, a merger, a booking nobody can read) is left out and named, so it
 * can be entered by hand.
 */

const MAX_BOOKINGS = 50000;

// Checked in this order: "Verkauf" contains "kauf", "Depotübertrag Eingang" is no purchase.
const KINDS = [
  ['sell', /verkauf|\bsell\b|\bsold\b|\bsale\b|verkoop|\bvente\b|\bvendita\b|\bventa\b|^[sv]$/],
  ['split', /split/],
  ['buy', /kauf|\bbuy\b|\bbought\b|purchase|sparplan|savings? ?plan|aankoop|\bkoop\b|\bachat\b|\bacquisto\b|\bcompra\b|round ?up|zeichnung|^[bk]$/],
  ['removal', /redemption|maturity|tilgung|\btilg\b|ruckzahlung|falligkeit|exercise|expir|verfall|ausbuchung/],
  ['transfer', /security transfer|depotubertrag|wertpapierubertrag|umbuchung|einbuchung|einlieferung|auslieferung|transfer|ubertrag|delivery|lieferung/],
  ['cash', /dividend|ausschutt|distribution|interest|zins|coupon|kupon|deposit|einzahl|withdraw|auszahl|\bfees?\b|gebuhr|entgelt|\btax|steuer|earnings|\bcard\b|payment|\bcash\b|top-?up|storting|onttrekking|bonus|saveback|rebate|cashback/],
];
const kindOf = text => KINDS.find(([, re]) => re.test(text))?.[0] || 'other';
// Only "executed" counts. An order that is open, cancelled or expired never became a position.
const NOT_EXECUTED = /cancel|storn|gestrichen|abgelehnt|reject|expired|verfallen|abgelaufen|geloscht|pending|offen|\bopen\b|vorgemerkt|nicht ausgefuhrt|deaktiviert|fehlgeschlagen|failed/;

// Yahoo lists these under the same ticker in euros. Others share it with a stock or another coin.
const CRYPTO = new Set('BTC ETH XRP ADA SOL DOGE DOT LTC BCH LINK XLM AVAX ATOM TRX ETC ALGO SHIB AAVE EOS XTZ FIL'.split(' '));
const TYPES = { fund: 'ETF', stock: 'Stock', crypto: 'Crypto', bond: 'Bond', derivative: 'Derivative' };

const isTradeRepublic = plain => ['datetime', 'category', 'asset class', 'shares', 'symbol'].every(h => plain.includes(h));
const isScalable = plain => ['status', 'reference', 'assettype', 'shares', 'isin'].every(h => plain.includes(h));

/** "02.03.2026 09:01", "2026-03-02T09:01:00Z", "20260302" … as a sortable text. `monthFirst` reads 03/02 as March 2. */
function sortableDate(date, time, monthFirst) {
  const text = `${date} ${/\d:\d/.test(date) ? '' : time}`.trim();
  const iso = text.match(/^(\d{4})-?(\d{2})-?(\d{2})/), local = text.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{2})\b/);
  if (!iso && !local) return '';
  const [y, m, d] = iso ? iso.slice(1) : monthFirst ? [local[3], local[1], local[2]] : [local[3], local[2], local[1]];
  if (+m < 1 || +m > 12 || +d < 1 || +d > 31) return '';
  // Older exports write midnight for every booking: that is no time of day.
  const clock = text.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/)?.map(part => part || '00');
  return `${y.length === 2 ? '20' + y : y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}${clock && clock.slice(1).some(Number) ? `T${clock[1].padStart(2, '0')}:${clock[2]}:${clock[3]}` : ''}`;
}

/** Whether 03/02 is March 2: some day is past the 12th, or only that way the bookings are in order. */
function readsMonthFirst(dates) {
  const slashed = dates.filter(d => /^\d{1,2}\/\d{1,2}\//.test(d));
  if (slashed.some(d => +d.split('/')[1] > 12)) return true;
  if (!slashed.length || slashed.some(d => +d.split('/')[0] > 12)) return false;
  const inOrder = monthFirst => {
    const at = slashed.map(d => sortableDate(d, '', monthFirst));
    return at.every((d, i) => !i || at[i - 1] <= d) || at.every((d, i) => !i || at[i - 1] >= d);
  };
  return !inOrder(false) && inOrder(true);
}

/** The file as bookings, oldest first, or null when it is no list this can read. */
function readBookings(text, mapping) {
  const lines = textLines(text);
  const found = mapping || findHeader(lines, h => readableBookings(bookingColumns(h)));
  if (!found) return null;
  const { headers, rows } = tableAt(lines, found.at, found.delimiter);
  const columns = mapping?.columns || bookingColumns(headers);
  const plain = headers.map(plainHeader);
  const tradeRepublic = !mapping && isTradeRepublic(plain), scalable = !mapping && isScalable(plain);
  const numberFormat = mapping?.numberFormat ? { format: mapping.numberFormat, ambiguous: false } : detectNumberFormat(rows.slice(0, 2000), found.delimiter);
  const { format } = numberFormat;
  if (numberFormat.ambiguous) numberFormat.reading = parseNumber(numberFormat.example, format);
  const currencyOf = currencyReader(headers, rows, columns);
  const cell = (cells, k) => (columns[k] === undefined ? '' : cells[columns[k]] ?? '').trim();
  const number = (cells, k) => parseNumber(cell(cells, k), format);
  const monthFirst = readsMonthFirst(rows.map(c => cell(c, 'date')));
  const assetClass = plain.indexOf('asset class');

  const bookings = rows.slice(0, MAX_BOOKINGS).map((cells, i) => {
    const word = plainHeader(cell(cells, 'kind')), category = plainHeader(cell(cells, 'category'));
    const signed = number(cells, 'qty'), price = Math.abs(number(cells, 'price')), fee = Math.abs(number(cells, 'fee'));
    const field = cell(cells, 'amount') || columns.amount2 === undefined ? 'amount' : 'amount2';
    const amount = Math.abs(number(cells, field));
    const identifiers = [cell(cells, 'isin'), cell(cells, 'wkn')].join(' ').split(/[\s/|]+/).filter(Boolean);
    const isin = (identifiers.find(v => ISIN.test(v.toUpperCase())) || '').toUpperCase();
    const symbol = identifiers.find(v => v.toUpperCase() !== isin) || '';
    let kind = columns.kind === undefined ? (signed < 0 ? 'sell' : 'buy') : kindOf(word);
    if (tradeRepublic) {
      // Dividends, interest and taxes name the shares they were paid for. That moves none of them.
      if (category === 'cash') kind = /private market/.test(word) ? 'other' : 'cash';   // units follow later, only the payment is booked
      else if (category === 'corporate action' && !['split', 'removal'].includes(kind)) kind = 'corporate';
    } else if (kind === 'split' || kind === 'removal') kind = 'corporate';
    else if (kind === 'other' && /corporate|kapitalma|merger|fusion|umtausch|exchange|spin/.test(word)) kind = 'corporate';
    if (scalable && category === 'cash') kind = 'cash';
    // The amount is what was paid. It only gives way to quantity × price when it includes the fee.
    const product = Math.abs(signed) * price;
    const withFee = price > 0 && amount > 0 && Math.abs(amount - product) <= fee + 0.02;
    const cost = withFee || !amount ? product : amount;
    return {
      line: found.at + 2 + i, word: cell(cells, 'kind'), kind, qty: Math.abs(signed), signed, cost,
      currency: currencyOf(cost === product && price ? 'price' : field, cells) || currencyOf(field, cells),
      at: sortableDate(cell(cells, 'date'), cell(cells, 'time'), monthFirst),
      name: cell(cells, 'name'), isin, symbol, type: TYPES[plainHeader(cells[assetClass] || '')] || 'Asset',
      done: !NOT_EXECUTED.test(plainHeader(cell(cells, 'status'))),
    };
  });
  if (bookings.length > 1 && bookings[0].at > bookings.at(-1).at) bookings.reverse();
  // Without a time of day, purchases come first: nobody sells what they do not have.
  const rank = b => (b.at.includes('T') ? 0 : { sell: 2, removal: 2 }[b.kind] || 1);
  bookings.sort((a, b) => a.at.localeCompare(b.at) || rank(a) - rank(b));
  return { bookings, tradeRepublic, numberFormat, broker: tradeRepublic ? 'Trade Republic' : scalable ? 'Scalable Capital' : '' };
}

/** A transfer out and back in (a move to another account number) changes nothing. */
function withoutRoundTrips(list) {
  const open = new Map(), drop = new Set();
  for (const b of list) {
    if (b.kind !== 'transfer' || !b.qty) continue;
    const key = b.qty.toFixed(6), other = open.get(key);
    if (other && Math.sign(other.signed) !== Math.sign(b.signed)) { drop.add(b).add(other); open.delete(key); } else open.set(key, b);
  }
  return list.filter(b => !drop.has(b));
}

/** Runs through the bookings of one security. */
function settle(list, { tradeRepublic, signedSales }) {
  const p = { qty: 0, cost: 0, price: 0, priceAt: '', most: 0, problem: null, costKnown: true, currency: '', steps: [] };
  const fail = (reason, booking) => { p.problem ||= { reason, word: booking?.word || '', date: booking?.at.slice(0, 10) || '' }; };
  const paid = [];
  // Fractions are rounded in the file, so a sold position can leave a trace.
  const same = (a, b) => Math.abs(a - b) <= Math.max(a, b, p.most) * 1e-4;
  const remove = (qty, booking) => {
    if (same(qty, p.qty)) { p.qty = 0; p.cost = 0; p.costKnown = true; }
    else if (qty > p.qty) fail('missing', booking);
    else { p.cost *= (p.qty - qty) / p.qty; p.qty -= qty; }
  };
  for (const b of withoutRoundTrips(list)) {
    if (b.kind === 'cash') { paid.push(b); continue; }
    if (b.kind === 'other') { fail('kind', b); continue; }
    if (!b.qty) { fail(b.kind === 'buy' || b.kind === 'sell' ? 'unreadable' : 'corporate', b); continue; }
    if (b.kind === 'buy' || b.kind === 'sell') {
      if (!b.cost) p.costKnown = false;
      else {
        if (p.priceAt && b.currency !== p.currency) fail('currency', b);
        p.currency = b.currency; p.price = b.cost / b.qty; p.priceAt = b.at || ' ';
      }
      // In a file that writes sales with a minus, a purchase with a minus takes one back.
      const back = signedSales && (b.kind === 'buy') === (b.signed < 0);
      if (back && (b.kind === 'sell' || p.qty < b.qty)) fail('reversal', b);
      else if (back) { p.qty -= b.qty; p.cost = Math.max(0, p.cost - b.cost); }
      else if (b.kind === 'buy') { p.qty += b.qty; p.cost += b.cost; }
      else remove(b.qty, b);
    } else if (b.kind === 'split' && p.qty > 0 && p.qty + b.signed > 0) {
      // The booking is the difference: 9 more shares for each one you had.
      p.price *= p.qty / (p.qty + b.signed);
      p.qty += b.signed;
    } else if (b.kind === 'removal' || (b.kind === 'transfer' && b.signed < 0)) remove(b.qty, b);
    // The whole position moved to a new account number and is booked in again.
    else if (b.kind === 'transfer' && p.qty > 0 && same(p.qty, b.qty)) continue;
    else if (b.kind === 'transfer' && !p.qty) { p.qty = b.qty; p.cost = 0; p.costKnown = false; }
    else fail('corporate', b);
    p.most = Math.max(p.most, p.qty);
    p.steps.push([b.at.slice(0, 10), p.most]);
  }
  // Trade Republic names the shares a dividend was paid for. More than there ever were means that the file starts too late.
  if (tradeRepublic) for (const b of paid) {
    const most = p.steps.filter(([day]) => day <= b.at.slice(0, 10)).at(-1)?.[1] || 0;
    if (b.qty > most && !same(b.qty, most)) fail('missing', b);
  }
  return p;
}

/**
 * { rows, currency, numberFormat, bookings } for the import review, or null
 * when the file is no readable list of bookings. `bookings.issues` names every
 * position that could not be worked out.
 */
export function holdingsFromBookings(text, mapping) {
  const read = readBookings(text, mapping);
  if (!read) return null;
  const { bookings, tradeRepublic, broker, numberFormat } = read;
  const executed = bookings.filter(b => b.done);
  const groups = new Map();
  let unassigned = 0;
  for (const b of executed) {
    const moves = b.kind !== 'cash' && (b.qty > 0 || ['buy', 'sell', 'corporate', 'split', 'removal'].includes(b.kind));
    const key = b.isin || b.symbol || b.name;
    if (!key) { if (moves) unassigned++; continue; }
    if (!moves && !(tradeRepublic && b.qty > 0)) continue;
    if (groups.has(key)) groups.get(key).push(b); else groups.set(key, [b]);
  }
  const signedSales = tradeRepublic || executed.some(b => b.kind === 'sell' && b.signed < 0);
  const rows = [], codes = [], issues = [];
  let closed = 0;
  for (const list of groups.values()) {
    const last = list.at(-1), p = settle(list, { tradeRepublic, signedSales });
    const name = last.name || last.symbol || last.isin;
    if (p.problem) { issues.push({ name, isin: last.isin, ...p.problem }); continue; }
    if (!(p.qty > 0)) { closed++; continue; }
    const qty = Number(p.qty.toFixed(10)), buyCost = p.costKnown ? p.cost : 0, value = qty * p.price;
    const crypto = last.type === 'Crypto' && !last.isin;
    const holding = sanitizeHolding({ name, isin: last.isin, wkn: crypto ? '' : last.symbol, type: last.type, qty, buyCost, buyPrice: buyCost / qty,
      price: p.price, priceDate: p.priceAt.trim().slice(0, 10), value, gainEur: buyCost ? value - buyCost : 0, gainPct: buyCost ? (value / buyCost - 1) * 100 : 0 });
    rows.push(crypto && CRYPTO.has(last.symbol.toUpperCase()) ? { ...holding, quoteSymbol: `${last.symbol.toUpperCase()}-EUR` } : holding);
    codes.push(p.currency);
  }
  const dated = executed.map(b => b.at.slice(0, 10)).filter(Boolean);
  return {
    rows, numberFormat, currency: fileCurrency(codes, 'EUR'),
    bookings: { broker, from: dated[0] || '', to: dated.at(-1) || '', buys: executed.filter(b => b.kind === 'buy').length, sells: executed.filter(b => b.kind === 'sell').length,
      closed, skipped: bookings.length - executed.length, unassigned, issues },
  };
}
