export const LOCALES = { de: 'de-DE', en: 'en-GB', zh: 'zh-CN' };
// A quote counts as fresh for 3 minutes. Clocks can step back a little
// (NTP correction, throttled timers), so a fetch stamped up to 5 s "in the
// future" is still fresh rather than flipping straight to cached.
export const FRESH_MS = 180000;
export const CLOCK_SKEW_MS = 5000;
export function isFresh(fetchedAt, now = Date.now()) {
  return Number.isFinite(fetchedAt) && now - fetchedAt < FRESH_MS && fetchedAt - now <= CLOCK_SKEW_MS;
}
export function quoteState(holding, now = Date.now()) {
  if (!holding.quoteQuality) return 'csv';
  if (holding.quoteQuality === 'fresh' && !isFresh(holding.quoteFetchedAt, now)) return 'cached';
  return ['fresh', 'cached', 'stale'].includes(holding.quoteQuality) ? holding.quoteQuality : 'csv';
}
export function dataBasis(holdings, now = Date.now()) {
  return holdings.reduce((result, holding) => { result[quoteState(holding, now)]++; return result; }, { csv: 0, fresh: 0, cached: 0, stale: 0 });
}
// One formatter per language: building one takes longer than all its uses in a table.
const timeFormats = new Map();
function timeFormat(locale) {
  if (!timeFormats.has(locale)) timeFormats.set(locale, new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short', hour12: false }));
  return timeFormats.get(locale);
}
export function displayTime(value, lang) {
  if (!Number.isFinite(value) || value <= 0) return '—';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '—';
  return timeFormat(LOCALES[lang] || LOCALES.en).format(date);
}
