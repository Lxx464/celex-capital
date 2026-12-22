/**
 * Which currency the amounts of an import file are in, and the conversion to
 * euros. Celex stores every amount in euros. Until v133 a purchase price of
 * 150 USD was stored as 150 euros while the live quote was converted, so the
 * gain of every US broker file was wrong.
 */

const CODE = /^(?:[A-Z]{3}|GBp|GBX)$/;
const CURRENCY_COLUMN = /^(currency|currency\s?primary|ccy|währung|waehrung|币种|货币)$/i;
const SYMBOLS = { $: 'USD', '€': 'EUR', '£': 'GBP' };
/** Offered in the preview besides whatever the file itself names. */
export const IMPORT_CURRENCIES = ['EUR', 'USD', 'GBP', 'CHF', 'HKD', 'JPY', 'CAD', 'AUD', 'SEK', 'NOK', 'DKK', 'PLN', 'CNY', 'SGD'];

/** Positions of the currency columns. None when the headers say that amounts are in euros. */
export function currencyColumns(headers) {
  if (headers.some(h => /\bEUR\b|€/.test(h))) return [];
  return headers.flatMap((h, i) => CURRENCY_COLUMN.test(h.trim()) ? [i] : []);
}

/** Currency of one row: a code, '' when the row does not say, null when it contradicts itself. */
export function rowCurrency(cells, columns) {
  const named = new Set(columns.map(i => (cells[i] || '').trim()).filter(c => CODE.test(c)));
  if (named.size) return named.size === 1 ? [...named][0] : null;
  const signs = new Set(cells.flatMap(c => /\d/.test(c) ? c.match(/[$€£]/g) || [] : []));
  return signs.size > 1 ? null : SYMBOLS[[...signs][0]] || '';
}

/**
 * A bank file can name the trading currency next to a value in euros. Then
 * quantity × price is not the value and the column does not speak for both.
 */
export const amountsAgree = h => !(h.qty > 0 && h.price > 0 && h.value > 0) || Math.abs(h.value / (h.qty * h.price) - 1) < 0.02;

/**
 * Currencies of a file for the preview: `rows` per holding, `codes` in use and
 * the `suggestion`: a code, 'file' for several, '' when the user has to say.
 */
export function fileCurrency(rows, brokerDefault = 'EUR') {
  if (rows.includes(null)) return { rows: [], codes: [], suggestion: '' };
  const filled = rows.map(c => c || brokerDefault);
  if (filled.includes('')) return { rows: [], codes: [], suggestion: '' };
  const codes = [...new Set(filled)];
  return { rows: filled, codes, suggestion: codes.length > 1 ? 'file' : codes[0] || 'EUR' };
}

/** The holding with all amounts times `rate` (euros per unit). Percentages stay. */
export function convertHolding(h, rate) {
  if (rate === 1) return h;
  return { ...h, ...Object.fromEntries(['price', 'buyPrice', 'buyCost', 'value', 'gainEur'].map(k => [k, (h[k] || 0) * rate])) };
}
