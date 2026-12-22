export const JOURNAL_KEY = 'celex_journal_v1';
export const EVENT_TYPES = ['deposit', 'withdrawal', 'dividend', 'dividend_reinvested', 'dividend_retained'];
export const EMPTY_JOURNAL = { snapshots: [], events: [], flowsConfirmed: false };
export const MAX_RECORDS = 5000;
const amount = n => Number.isFinite(n) && n >= 0 && n <= 1e12;
export const dateEnd = date => Date.parse(date + 'T23:59:59.999Z');
export const todayISO = () => new Date().toISOString().slice(0, 10);
export function validDate(date) {
  return typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(dateEnd(date)) && new Date(dateEnd(date)).toISOString().slice(0, 10) === date && date <= todayISO();
}
export function importDate(stamp) {
  const match = typeof stamp === 'string' && stamp.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})(?=\D|$)/);
  const date = match ? `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}` : null;
  return date && validDate(date) ? date : null;
}
export function sanitizeJournal(input) {
  if (!input || !Array.isArray(input.snapshots) || !Array.isArray(input.events)) return EMPTY_JOURNAL;
  const snapshots = input.snapshots.filter(s => s && typeof s.id === 'string' && validDate(s.date) && amount(s.value)).map(s => ({
    id: s.id.slice(0, 100), date: s.date, value: s.value,
    source: ['csv', 'quotes', 'manual'].includes(s.source) ? s.source : 'manual',
    ...(s.cashIncluded === true ? { cashIncluded: true, ...(amount(s.cashValue) ? { cashValue: s.cashValue } : {}) } : {}),
    holdings: Array.isArray(s.holdings) ? s.holdings.slice(0, 1000).filter(h => h && amount(h.value) && amount(h.qty)).map(h => ({ name: String(h.name || '').slice(0, 200), isin: String(h.isin || '').slice(0, 20), qty: h.qty, value: h.value, ...(amount(h.nativePrice) && h.nativePrice > 0 && amount(h.fxRate) && h.fxRate > 0 ? { nativePrice: h.nativePrice, fxRate: h.fxRate, currency: String(h.currency || '').slice(0, 5) } : {}) })) : [],
  }));
  const events = input.events.filter(e => e && typeof e.id === 'string' && validDate(e.date) && EVENT_TYPES.includes(e.type) && amount(e.amount) && e.amount > 0).map(e => ({ id: e.id.slice(0, 100), date: e.date, type: e.type, amount: e.amount }));
  return { snapshots: [...new Map(snapshots.map(s => [s.date, s])).values()].sort((a, b) => a.date.localeCompare(b.date)), events: [...new Map(events.map(e => [e.id, e])).values()].sort((a, b) => a.date.localeCompare(b.date)), flowsConfirmed: input.flowsConfirmed === true };
}

/** Reconciliation + Modified Dietz estimate, never a manufactured TWR. */
export function reconcileJournal(journal) {
  const snapshots = journal.snapshots;
  if (snapshots.length < 2) return null;
  const first = snapshots[0], last = snapshots.at(-1);
  const start = dateEnd(first.date), end = dateEnd(last.date);
  const events = journal.events.filter(e => e.date > first.date && e.date <= last.date);
  let deposits = 0, withdrawals = 0, paidDividends = 0, reinvestedDividends = 0, weightedFlows = 0;
  events.forEach(e => {
    if (e.type === 'deposit') deposits += e.amount;
    if (e.type === 'withdrawal') withdrawals += e.amount;
    if (e.type === 'dividend') paidDividends += e.amount;
    if (['dividend_reinvested', 'dividend_retained'].includes(e.type)) reinvestedDividends += e.amount;
    const flow = e.type === 'deposit' ? e.amount : e.type === 'withdrawal' ? -e.amount : 0;
    weightedFlows += flow * (end - dateEnd(e.date)) / (end - start);
  });
  const netFlows = deposits - withdrawals;
  const marketGain = last.value - first.value - netFlows - reinvestedDividends;
  const dividends = paidDividends + reinvestedDividends;
  const totalGain = marketGain + dividends;
  const denominator = first.value + weightedFlows;
  const matchingBasis = snapshots.every(s => !!s.cashIncluded === !!first.cashIncluded);
  return { first, last, deposits, withdrawals, netFlows, marketGain, dividends, totalGain, matchingBasis, returnPct: journal.flowsConfirmed && matchingBasis && denominator > 0 ? totalGain / denominator * 100 : null };
}

/** Sample journal that ends at the value of the shown sample portfolio. */
export function makeDemoJournal(total = 28193) {
  const share = amount => Math.round(amount * total / 28193);
  const date = days => new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
  return { snapshots: [{ id: 'demo-start', date: date(90), value: share(24000), source: 'manual', holdings: [] }, { id: 'demo-mid', date: date(45), value: share(26000), source: 'manual', holdings: [] }, { id: 'demo-end', date: date(0), value: total, source: 'manual', holdings: [] }], events: [{ id: 'demo-deposit', date: date(60), type: 'deposit', amount: share(2000) }, { id: 'demo-dividend', date: date(30), type: 'dividend', amount: share(120) }], flowsConfirmed: true };
}
