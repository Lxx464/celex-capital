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

  // 1) Match (string) Tj or ' or "
  const tjRegex = /\(([^)]*(?:\\.[^)]*)*)\)\s*(?:Tj|'|")/g;
  let m;
  while ((m = tjRegex.exec(streamContent)) !== null) {
    const unesc = unescapePdfString(m[1]).trim();
    if (unesc) tokens.push(unesc);
  }

  // 2) Match [(string) num (string)] TJ
  const arrayTjRegex = /\[([^\]]+)\]\s*TJ/g;
  while ((m = arrayTjRegex.exec(streamContent)) !== null) {
    const inner = m[1];
    const innerStrRegex = /\(([^)]*(?:\\.[^)]*)*)\)/g;
    let s;
    const parts = [];
    while ((s = innerStrRegex.exec(inner)) !== null) {
      parts.push(unescapePdfString(s[1]));
    }
    const combined = parts.join('').trim();
    if (combined) tokens.push(combined);
  }

  return tokens;
}

export async function decompressStreamBytes(uint8Array) {
  // Try standard zlib deflate first
  try {
    const ds = new DecompressionStream('deflate');
    const writer = ds.writable.getWriter();
    writer.write(uint8Array);
    writer.close();
    const buffer = await new Response(ds.readable).arrayBuffer();
    return new TextDecoder('latin1').decode(buffer);
  } catch {
    // Fallback: raw deflate (strip 2 bytes zlib header and 4 bytes adler checksum)
    try {
      const dsRaw = new DecompressionStream('deflate-raw');
      const writerRaw = dsRaw.writable.getWriter();
      const sliced = uint8Array.length > 6 ? uint8Array.subarray(2, uint8Array.length - 4) : uint8Array;
      writerRaw.write(sliced);
      writerRaw.close();
      const buffer = await new Response(dsRaw.readable).arrayBuffer();
      return new TextDecoder('latin1').decode(buffer);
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

    // Trim trailing whitespace/\r/\n before endstream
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
      decompressed = await decompressStreamBytes(streamBytes);
    } else {
      decompressed = textDecoder.decode(streamBytes);
    }

    if (decompressed) {
      tokens.push(...extractTokensFromContent(decompressed));
    }

    pos = endIdx + endStreamMarker.length;
  }

  // Also extract plain tokens from the raw string outside streams
  tokens.push(...extractTokensFromContent(rawString));

  return tokens.join('\n');
}

export function parseGermanNumber(str) {
  if (!str) return 0;
  const cleaned = str.replace(/\./g, '').replace(',', '.').replace(/[^\d.-]/g, '');
  const val = parseFloat(cleaned);
  return Number.isFinite(val) ? val : 0;
}

const ISIN_REGEX = /\b([A-Z]{2}[A-Z0-9]{9}[0-9])\b/;

export function parseWertpapierabrechnung(fullText) {
  if (!fullText) return null;

  const isinMatch = fullText.match(ISIN_REGEX);
  if (!isinMatch) return null;
  const isin = isinMatch[1];

  const isSell = /\bverkauf\b|verkaufsabrechnung/i.test(fullText);
  const isBuy = /\b(kauf|kaufabrechnung|sparplan|reinvest(?:ierung)?)\b/i.test(fullText) && !isSell;
  if (isSell || !isBuy) return null; // We only import buy/holdings

  // Quantity / Shares
  let qty = 0;
  const sharesMatch =
    fullText.match(/(?:Anzahl|Stück|Stk\.?|Nominale|Ausgeführt|Menge)[:\s]*([0-9]+(?:[.,][0-9]+)?)/i) ||
    fullText.match(/([0-9]+(?:[.,][0-9]+)?)\s*(?:Stk\.?|Stück|STK|Anteile)/i);
  if (sharesMatch) {
    qty = parseGermanNumber(sharesMatch[1]);
  }

  // Price / Kaufkurs
  let buyPrice = 0;
  const priceMatch = fullText.match(/(?:Ausführungskurs|Kurs|Preis|Preise|zu)[:\s]*([0-9]+(?:[.,][0-9]+)?)\s*(?:EUR|€)?/i);
  if (priceMatch) {
    buyPrice = parseGermanNumber(priceMatch[1]);
  }

  // Name
  let name = '';
  const nameMatch = fullText.match(/(?:Gattungsbezeichnung|Wertpapierbezeichnung|Bezeichnung|Name)[:\s]+([^\n\r]+)/i);
  if (nameMatch) {
    name = nameMatch[1].trim();
  } else {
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
