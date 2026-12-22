import { sanitizeHolding } from './csv';

/**
 * Client-side PDF statement parser (Trade Republic & Scalable Capital).
 * 100% in-browser without third-party servers or heavy npm dependencies.
 * Uses native Web Streams (DecompressionStream) to unpack FlateDecode streams.
 */

function unescapePdfString(s) {
  if (!s) return '';
  return s
    .replace(/\\([()\\])/g, '$1')
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\b/g, '\b')
    .replace(/\\f/g, '\f')
    .replace(/\\([0-7]{1,3})/g, (_, oct) => String.fromCharCode(parseInt(oct, 8)));
}

export function extractTokensFromContent(streamContent) {
  if (!streamContent) return [];
  const tokens = [];
  // (string) Tj, ' or "  and  [(string) num (string)] TJ, in the order of the page:
  // a table row only makes sense with its cells next to each other.
  const showText = /\[((?:[^\]()\\]|\\.|\((?:[^)\\]|\\.)*\))+)\]\s*TJ|\(([^)]*(?:\\.[^)]*)*)\)\s*(?:Tj|'|")/g;
  let m;
  while ((m = showText.exec(streamContent)) !== null) {
    const parts = m[1] === undefined ? [m[2]] : [...m[1].matchAll(/\(([^)]*(?:\\.[^)]*)*)\)/g)].map(part => part[1]);
    const text = parts.map(unescapePdfString).join('').trim();
    if (text) tokens.push(text);
  }
  return tokens;
}

/**
 * Unpacks bytes. A damaged stream rejects the writes as well as the read; the
 * read reports it, so the write results are ignored (left unhandled they
 * would bring up the crash notice).
 */
async function inflate(format, bytes) {
  const ds = new DecompressionStream(format);
  const writer = ds.writable.getWriter();
  writer.write(bytes).catch(() => {});
  writer.close().catch(() => {});
  return new TextDecoder('latin1').decode(await new Response(ds.readable).arrayBuffer());
}

export async function decompressStreamBytes(uint8Array) {
  // Try standard zlib deflate first
  try {
    return await inflate('deflate', uint8Array);
  } catch {
    // Fallback: raw deflate (strip 2 bytes zlib header and 4 bytes adler checksum)
    try {
      return await inflate('deflate-raw', uint8Array.length > 6 ? uint8Array.subarray(2, uint8Array.length - 4) : uint8Array);
    } catch {
      return '';
    }
  }
}

export async function extractPdfText(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  const textDecoder = new TextDecoder('latin1');
  const rawString = textDecoder.decode(bytes);

  const streamMarker = 'stream';
  const endStreamMarker = 'endstream';
  const tokens = [];
  let outside = '';

  let pos = 0;
  while (true) {
    const streamIdx = rawString.indexOf(streamMarker, pos);
    if (streamIdx === -1) break;

    // Check where stream content starts (after \r\n or \n)
    let contentStart = streamIdx + streamMarker.length;
    if (bytes[contentStart] === 0x0D && bytes[contentStart + 1] === 0x0A) {
      contentStart += 2;
    } else if (bytes[contentStart] === 0x0A || bytes[contentStart] === 0x0D) {
      contentStart += 1;
    }

    const endIdx = rawString.indexOf(endStreamMarker, contentStart);
    if (endIdx === -1) break;

    // One line break before endstream belongs to the syntax. More of them can
    // be padding or the last bytes of compressed data, so both are tried.
    let lineEnd = endIdx;
    if (bytes[lineEnd - 1] === 0x0A) lineEnd--;
    if (bytes[lineEnd - 1] === 0x0D) lineEnd--;
    lineEnd = Math.max(contentStart, lineEnd);
    let streamEnd = endIdx;
    while (streamEnd > contentStart && (bytes[streamEnd - 1] === 0x0A || bytes[streamEnd - 1] === 0x0D || bytes[streamEnd - 1] === 0x20)) {
      streamEnd--;
    }

    // Determine if compressed by checking preceding dictionary
    const dictStart = Math.max(0, streamIdx - 500);
    const dictSlice = rawString.slice(dictStart, streamIdx);
    const isFlate = /\/Filter\s*(\[\s*\/FlateDecode\s*\]|\/FlateDecode)/i.test(dictSlice);

    const streamBytes = bytes.subarray(contentStart, streamEnd);

    let decompressed = '';
    if (isFlate) {
      for (const end of new Set([lineEnd, streamEnd, endIdx])) {
        decompressed = await decompressStreamBytes(bytes.subarray(contentStart, end));
        if (decompressed) break;
      }
    } else {
      decompressed = textDecoder.decode(streamBytes);
    }

    if (decompressed) {
      tokens.push(...extractTokensFromContent(decompressed));
    }

    outside += rawString.slice(pos, streamIdx) + '\n';
    pos = endIdx + endStreamMarker.length;
  }

  // Also extract plain tokens outside streams. Reading the streams again would
  // give the text of an uncompressed file twice.
  tokens.push(...extractTokensFromContent(outside + rawString.slice(pos)));

  return tokens.join('\n');
}

export function parseGermanNumber(str) {
  if (!str) return 0;
  // A dot groups thousands, except when it can only be a decimal point ("185.50").
  const dots = /,/.test(str) || /^\D*[1-9]\d{0,2}(\.\d{3})+\D*$/.test(str);
  const cleaned = (dots ? str.replace(/\./g, '').replace(',', '.') : str).replace(/[^\d.-]/g, '');
  const val = parseFloat(cleaned);
  return Number.isFinite(val) ? val : 0;
}

// "1.234,56", "1234,56" or "12.5"
const NUM = '((?:[0-9]{1,3}(?:\\.[0-9]{3})+(?![0-9])(?:,[0-9]+)?)|(?:[0-9]+(?:[.,][0-9]+)?))';
const QTY_AFTER_LABEL = new RegExp('(?:(?:Anzahl|Nominale|Ausgeführt|Menge)[:\\s]*|(?:Stück|Stk\\.?):\\s*)' + NUM, 'i');
const QTY_BEFORE_UNIT = new RegExp(NUM + '\\s*(?:Stk\\.?|Stück|STK|Anteile)', 'i');
const PRICE = new RegExp('(?:Ausführungskurs|Kurs|Preis|Preise|zu)[:\\s]*' + NUM + '\\s*(?:EUR|€)?', 'i');

// The table row of a statement: "<name> 0,4534 Stk. 55,13 EUR 25,00 EUR", in
// English "<name> 4.827186 Pcs. 51.79 EUR 250.00 EUR". Trade Republic groups
// thousands with a space ("2 000,00"), so a figure may hold one.
const FIGURE = '([0-9]{1,3}(?:[ \\u00A0][0-9]{3})+(?:[.,][0-9]+)?|[0-9][0-9.,]*)';
const TRADE_ROW = new RegExp(FIGURE + '\\s*(Stk|Stück|Pcs?)\\b\\.?\\s+' + FIGURE + '\\s*(?:EUR|€)\\s+' + FIGURE + '\\s*(?:EUR|€)', 'gi');

const TOTAL = new RegExp('\\b(?:gesamt|total)\\s+' + FIGURE + '\\s*(?:EUR|€)', 'gi');

const readFigure = (text, english) => {
  const plain = text.replace(/[ \u00A0]/g, '');
  return Number(english ? plain.replace(/,/g, '') : plain.replace(/\./g, '').replace(',', '.'));
};

/**
 * Quantity and price of one table row. "4.827186" and "1.234" read differently
 * in German and English, and some German statements carry English figures, so
 * the row itself decides: quantity times price has to give the amount. In
 * "S&P 500 100 Stk." the 500 belongs to the name; the same check tells.
 */
function readTradeRow(match) {
  const [, qtyText, unit, priceText, amountText] = match;
  const lastGroup = qtyText.split(/[ \u00A0]/).pop();
  const english = /^p/i.test(unit);
  const readings = [english, !english].flatMap(en => [...new Set([qtyText, lastGroup])].map(text => {
    const qty = readFigure(text, en), price = readFigure(priceText, en), amount = readFigure(amountText, en);
    // The printed price is rounded, and small amounts are to the cent.
    const off = Math.abs(qty * price - amount);
    return { qty, price, amount, qtyText: text, fits: qty > 0 && price > 0 && off <= Math.max(0.011, amount * 0.005) };
  }));
  const found = readings.find(r => r.fits) || readings[0];
  return found.qty > 0 && found.price > 0 ? { ...found, start: match.index + qtyText.length - found.qtyText.length } : null;
}

/**
 * The rows that make up the order. One filled in parts has a row for each part,
 * and the printed total is their sum. Without such a total the further rows
 * may repeat the first one (a second copy of the page), so only that one counts.
 */
function orderRows(rows, text) {
  if (rows.length < 2) return rows;
  const sum = rows.reduce((total, row) => total + row.amount, 0);
  const totals = [...text.matchAll(TOTAL)].flatMap(m => [readFigure(m[1], false), readFigure(m[1], true)]);
  return totals.some(total => Math.abs(total - sum) < 0.005) ? rows : rows.slice(0, 1);
}

/** The security's name stands before the quantity, on the same line or the one above. */
function nameBefore(text, end) {
  const line = text.slice(0, end).split(/[\r\n]+/).map(l => l.trim()).filter(Boolean).pop() || '';
  return line.replace(/^(?:kauf|buy|sparplan|savings plan)\s+/i, '');
}

const ISIN_REGEX = /\b([A-Z]{2}[A-Z0-9]{9}[0-9])\b/;
const SELL = /\bverkauf|\bsell\b/i;
const BUY = /\b(?:kauf|kaufabrechnung|sparplan|sparplanausführung|reinvest(?:ierung)?|buy|savings plan|saveback|round[ -]up)\b/i;

export function parseWertpapierabrechnung(fullText) {
  if (!fullText) return null;

  const isinMatch = fullText.match(ISIN_REGEX);
  if (!isinMatch) return null;
  const isin = isinMatch[1];

  if (SELL.test(fullText) || !BUY.test(fullText)) return null; // We only import buy/holdings

  let qty = 0, buyPrice = 0, name = '';
  const trades = orderRows([...fullText.matchAll(TRADE_ROW)].map(readTradeRow).filter(Boolean), fullText);
  if (trades.length) {
    qty = trades.reduce((sum, trade) => sum + trade.qty, 0);
    buyPrice = trades.length === 1 ? trades[0].price : trades.reduce((sum, trade) => sum + trade.qty * trade.price, 0) / qty;
    name = nameBefore(fullText, trades[0].start);
  } else {
    const sharesMatch = fullText.match(QTY_AFTER_LABEL) || fullText.match(QTY_BEFORE_UNIT);
    if (sharesMatch) qty = parseGermanNumber(sharesMatch[1]);
    const priceMatch = fullText.match(PRICE);
    if (priceMatch) buyPrice = parseGermanNumber(priceMatch[1]);
  }

  const nameMatch = fullText.match(/\b(?:Gattungsbezeichnung|Wertpapierbezeichnung|Bezeichnung|Name):\s*([^\n\r]+)/i);
  if (nameMatch) {
    name = nameMatch[1].trim();
  } else if (name.length <= 3) {
    // Look for lines near the ISIN
    const lines = fullText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const isinLineIdx = lines.findIndex(l => l.includes(isin));
    if (isinLineIdx > 0 && lines[isinLineIdx - 1].length > 3) {
      name = lines[isinLineIdx - 1];
    } else {
      name = isin;
    }
  }

  if (qty <= 0) return null;

  const value = qty * (buyPrice || 1);
  const buyCost = qty * buyPrice;

  return {
    name,
    isin,
    wkn: '',
    type: /etf|ucits|fund/i.test(name) ? 'ETF' : 'Asset',
    qty,
    buyPrice,
    buyCost,
    price: buyPrice,
    priceDate: '',
    value,
    gainEur: 0,
    gainPct: 0,
  };
}

export async function parsePortfolioPdf(arrayBuffer) {
  const text = await extractPdfText(arrayBuffer);
  const parsed = parseWertpapierabrechnung(text);
  if (!parsed) return [];
  const sanitized = sanitizeHolding(parsed);
  return sanitized ? [sanitized] : [];
}
