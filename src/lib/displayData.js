export const LOCALES = { de: 'de-DE', en: 'en-GB', zh: 'zh-CN' };
export function quoteState(holding, now = Date.now()) {
  if (!holding.quoteQuality) return 'csv';
  if (holding.quoteQuality === 'fresh' && (!Number.isFinite(holding.quoteFetchedAt) || now - holding.quoteFetchedAt >= 180000 || now < holding.quoteFetchedAt)) return 'cached';
  return ['fresh', 'cached', 'stale'].includes(holding.quoteQuality) ? holding.quoteQuality : 'csv';
}
export function dataBasis(holdings, now = Date.now()) {
  return holdings.reduce((result, holding) => { result[quoteState(holding, now)]++; return result; }, { csv: 0, fresh: 0, cached: 0, stale: 0 });
}
export function displayTime(value, lang) {
  if (!Number.isFinite(value) || value <= 0) return '—';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '—';
  return new Intl.DateTimeFormat(LOCALES[lang] || LOCALES.en, { dateStyle: 'short', timeStyle: 'short', hour12: false }).format(date);
}
