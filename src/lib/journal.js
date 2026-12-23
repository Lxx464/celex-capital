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

const byKey = holdings => holdings.reduce((map, h) => {
  const key = h.isin || h.name, row = map.get(key) || { qty: 0, value: 0 };
  return map.set(key, { qty: row.qty + h.qty, value: row.value + h.value });
}, new Map());

/** A 10:1 or 3:2 split multiplies the quantity and leaves the value about where it was. Nobody paid for it. */
function isSplit(before, after) {
  const quantity = Math.log(after.qty / before.qty), ratio = Math.exp(Math.abs(quantity));
  const halves = ratio * 2;
  return halves > 2.5 && Math.abs(halves - Math.round(halves)) < 0.002 && Math.abs(Math.log(after.value / before.value)) < 0.25 * Math.abs(quantity);
}

/**
 * What was paid for shares (positive) or received for them (negative) between
 * two recorded states. Recorded trades name the amount if they explain the
 * whole change in quantity; otherwise the new shares count at their price in
 * the later state.
 */
function tradesBetween(first, last, transactions) {
  const before = byKey(first.holdings), after = byKey(last.holdings), flows = [];
  for (const key of new Set([...before.keys(), ...after.keys()])) {
    const old = before.get(key) || { qty: 0, value: 0 }, now = after.get(key) || { qty: 0, value: 0 };
    const change = now.qty - old.qty;
    if (Math.abs(change) < 1e-9) continue;
    const trades = transactions.filter(r => r.isin === key && ['buy', 'sell'].includes(r.type) && r.date > first.date && r.date <= last.date);
    if (Math.abs(trades.reduce((sum, r) => sum + (r.type === 'buy' ? r.quantity : -r.quantity), 0) - change) < 1e-6) {
      flows.push(...trades.map(r => ({ date: r.date, amount: r.type === 'buy' ? r.amount + r.fee : r.fee - r.amount })));
    } else if (!(old.qty && now.qty && isSplit(old, now))) {
      flows.push({ date: last.date, amount: change * (now.qty ? now.value / now.qty : old.value / old.qty) });
    }
  }
  return flows;
}

/**
 * Reconciliation + Modified Dietz estimate, never a manufactured TWR.
 *
 * Without a cash account the recorded value is that of the securities alone.
 * Then money flows in with a purchase, not with a deposit, and the recorded
 * positions show every purchase. Counting deposits instead reported a
 * purchase nobody had also entered as a deposit as profit.
 */
export function reconcileJournal(journal, transactions = []) {
  const snapshots = journal.snapshots;
  if (snapshots.length < 2) return null;
  const first = snapshots[0], last = snapshots.at(-1);
  const start = dateEnd(first.date), end = dateEnd(last.date);
  let deposits = 0, withdrawals = 0, paidDividends = 0, reinvestedDividends = 0, weightedFlows = 0, byPositions = false;
  const flow = (amount, date) => {
    if (amount > 0) deposits += amount; else withdrawals -= amount;
    weightedFlows += amount * (end - dateEnd(date)) / (end - start);
  };
  snapshots.slice(1).forEach((state, i) => {
    const previous = snapshots[i];
    const events = journal.events.filter(e => e.date > previous.date && e.date <= state.date);
    const positions = !previous.cashIncluded && !state.cashIncluded && previous.holdings?.length > 0 && state.holdings?.length > 0;
    if (positions) { byPositions = true; tradesBetween(previous, state, transactions).forEach(f => flow(f.amount, f.date)); }
    events.forEach(e => {
      if (e.type === 'deposit' && !positions) flow(e.amount, e.date);
      if (e.type === 'withdrawal' && !positions) flow(-e.amount, e.date);
      // Kept as cash it is not part of the securities' value; reinvested it is one of the purchases above.
      if (e.type === 'dividend' || (e.type === 'dividend_retained' && positions)) paidDividends += e.amount;
      else if (['dividend_reinvested', 'dividend_retained'].includes(e.type)) {
        reinvestedDividends += e.amount;
        if (positions) flow(-e.amount, e.date);
      }
    });
  });
  const netFlows = deposits - withdrawals;
  const marketGain = last.value - first.value - netFlows - reinvestedDividends;
  const dividends = paidDividends + reinvestedDividends;
  const totalGain = marketGain + dividends;
  const denominator = first.value + weightedFlows;
  const matchingBasis = snapshots.every(s => !!s.cashIncluded === !!first.cashIncluded);
  return { first, last, deposits, withdrawals, netFlows, marketGain, dividends, totalGain, matchingBasis, byPositions, returnPct: journal.flowsConfirmed && matchingBasis && denominator > 0 ? totalGain / denominator * 100 : null };
}

/** Sample journal that ends at the value of the shown sample portfolio. */
export function makeDemoJournal(total = 28193) {
  const share = amount => Math.round(amount * total / 28193);
  const date = days => new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
  return { snapshots: [{ id: 'demo-start', date: date(90), value: share(24000), source: 'manual', holdings: [] }, { id: 'demo-mid', date: date(45), value: share(26000), source: 'manual', holdings: [] }, { id: 'demo-end', date: date(0), value: total, source: 'manual', holdings: [] }], events: [{ id: 'demo-deposit', date: date(60), type: 'deposit', amount: share(2000) }, { id: 'demo-dividend', date: date(30), type: 'dividend', amount: share(120) }], flowsConfirmed: true };
}
