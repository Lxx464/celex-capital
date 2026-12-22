// One place for how numbers are written on screen. The separators follow the
// UI language (App.jsx calls setNumberLocale on every render):
//   de       28.193,00 €   +32,42 %   (DS-v2 §3: decimal comma, narrow space before %)
//   en / zh  €28,193.00    +32.42%
// Number fields read and show the same separators (parseInput, fmtInput). CSV
// export and SVG coordinates must keep a dot and do not use this module.

let locale = 'en-US';

/** Narrow no-break space: the gap before % in German, never a line break. */
const NARROW_SPACE = ' ';

export function setNumberLocale(lang) {
  locale = lang === 'de' ? 'de-DE' : 'en-US';
}

export const isGermanNumbers = () => locale === 'de-DE';

// Building an Intl formatter costs far more than using it, and a table of
// positions formats hundreds of figures per price refresh: keep each one.
const cache = new Map();
function cached(name, options) {
  const key = `${locale}|${name}`;
  let f = cache.get(key);
  if (!f) {
    f = new Intl.NumberFormat(locale, options);
    cache.set(key, f);
  }
  return f;
}
const formatter = (digits, grouping) =>
  cached(`${digits}|${grouping}`, { minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: grouping });

/** A plain number with a fixed number of decimals, like toFixed but with the language's separators. */
export function fmtNum(n, digits = 2, { grouping = false } = {}) {
  return formatter(digits, grouping).format(Number.isFinite(Number(n)) ? Number(n) : 0);
}

/** A quantity: two decimals, more only when it has them (0,0042 BTC must not read 0,00). */
export function fmtQty(n) {
  const v = Number.isFinite(Number(n)) ? Number(n) : 0;
  return cached('qty', { minimumFractionDigits: 2, maximumFractionDigits: 8, useGrouping: false }).format(v);
}

/** A percentage with its sign as given (no `+`), e.g. `32,42 %` or `32.42%`. */
export function fmtPercent(n, digits = 2) {
  return fmtNum(n, digits) + (isGermanNumbers() ? NARROW_SPACE + '%' : '%');
}

/** A EUR amount: `28.193,00 €` in German, `€28,193.00` otherwise. */
export function fmtEur(value) {
  const v = Number.isFinite(Number(value)) ? Number(value) : 0;
  if (isGermanNumbers()) return fmtNum(v, 2, { grouping: true }) + ' €';
  return (v < 0 ? '-' : '') + '€' + fmtNum(Math.abs(v), 2, { grouping: true });
}

/** An amount in USD with the language's separators: `30.448,44 $` or `$30,448.44`. */
export function fmtUsd(value) {
  return cached('usd', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
}

const GROUPED = { de: /^\d{1,3}(\.\d{3})+(,\d*)?$/, en: /^\d{1,3}(,\d{3})+(\.\d*)?$/ };
const PLAIN = /^(\d+([.,]\d*)?|[.,]\d+)$/;

/**
 * A number as typed into a field; NaN when it is not one. "1.200" is twelve
 * hundred in German and 1.2 in English, "1,200" the other way round. A
 * separator that cannot group thousands ("1.5", "0.125", "1234.5") is a
 * decimal separator in every language.
 */
export function parseInput(text) {
  const raw = String(text ?? '').replace(/[\s\u00A0\u202F'’€$£¥%]/g, '');
  const body = raw.replace(/^[+\-−–]/, '');
  const sign = /^[-−–]/.test(raw) ? -1 : 1;
  const [own, other] = isGermanNumbers() ? ['de', 'en'] : ['en', 'de'];
  const plain = PLAIN.test(body);
  const format = GROUPED[own].test(body) && !body.startsWith('0') ? own
    : !plain && GROUPED[other].test(body) ? other : null;
  if (format) return sign * Number(format === 'de' ? body.replace(/\./g, '').replace(',', '.') : body.replace(/,/g, ''));
  return plain ? sign * Number(body.replace(',', '.')) : NaN;
}

/** The value of a number field: the language's decimal separator, no grouping, every digit. */
export function fmtInput(value) {
  if (value === '' || value === null || value === undefined || !Number.isFinite(Number(value))) return '';
  return new Intl.NumberFormat(locale, { useGrouping: false, maximumFractionDigits: 20 }).format(Number(value));
}
