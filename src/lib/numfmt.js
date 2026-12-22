// One place for how numbers are written on screen. The separators follow the
// UI language (App.jsx calls setNumberLocale on every render):
//   de       28.193,00 €   +32,42 %   (DS-v2 §3: decimal comma, narrow space before %)
//   en / zh  €28,193.00    +32.42%
// Form fields (type=number), CSV export and SVG coordinates must keep a dot and
// therefore do not use this module.

let locale = 'en-US';

/** Narrow no-break space: the gap before % in German, never a line break. */
const NARROW_SPACE = ' ';

export function setNumberLocale(lang) {
  locale = lang === 'de' ? 'de-DE' : 'en-US';
}

export const isGermanNumbers = () => locale === 'de-DE';

const cache = new Map();
function formatter(digits, grouping) {
  const key = `${locale}|${digits}|${grouping}`;
  let f = cache.get(key);
  if (!f) {
    f = new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: grouping });
    cache.set(key, f);
  }
  return f;
}

/** A plain number with a fixed number of decimals, like toFixed but with the language's separators. */
export function fmtNum(n, digits = 2, { grouping = false } = {}) {
  return formatter(digits, grouping).format(Number.isFinite(Number(n)) ? Number(n) : 0);
}

/** A quantity: two decimals, more only when it has them (0,0042 BTC must not read 0,00). */
export function fmtQty(n) {
  const v = Number.isFinite(Number(n)) ? Number(n) : 0;
  return new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 8, useGrouping: false }).format(v);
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
  return new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
}
