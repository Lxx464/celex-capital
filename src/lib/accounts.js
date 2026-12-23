import { ACCOUNTS_KEY, capturePersonal, replacePersonal } from './fullBackup';
import { validDate } from './journal';

/** Stores the account list and the open account's data together; if either fails, both stay as they were. */
function commit(next, data, storage) {
  const previous = capturePersonal(storage), accountsRaw = storage.getItem(ACCOUNTS_KEY);
  try {
    storage.setItem(ACCOUNTS_KEY, JSON.stringify(next));
    replacePersonal(data, storage);
    ['live_updated_at_v1', 'live_updated_ts_v1'].forEach(k => storage.removeItem(k));
  } catch (error) {
    replacePersonal(previous, storage);
    if (accountsRaw === null) storage.removeItem(ACCOUNTS_KEY); else storage.setItem(ACCOUNTS_KEY, accountsRaw);
    throw error;
  }
  return next;
}
export function activateAccount(state, id, storage = localStorage) {
  const target = state.accounts.find(a => a.id === id);
  if (!target) throw Error('account_invalid');
  const previous = capturePersonal(storage);
  const next = { active: id, accounts: state.accounts.map(a => a.id === id ? { ...a, data: {} } : a.id === state.active ? { ...a, data: previous } : a) };
  return commit(next, id === state.active ? previous : target.data, storage);
}
export function renameAccount(state, id, name, storage = localStorage) {
  const clean = name.trim();
  if (!clean || clean.length > 80 || !state.accounts.some(a => a.id === id)) throw Error('account_invalid');
  const next = { ...state, accounts: state.accounts.map(a => a.id === id ? { ...a, name: clean } : a) };
  storage.setItem(ACCOUNTS_KEY, JSON.stringify(next));
  return next;
}
/** Deletes one account with everything in it. The last one stays: emptying that is "delete all data" in the settings. */
export function deleteAccount(state, id, storage = localStorage) {
  const rest = state.accounts.filter(a => a.id !== id);
  if (!rest.length || rest.length === state.accounts.length) throw Error('account_invalid');
  if (id !== state.active) {
    const next = { ...state, accounts: rest };
    storage.setItem(ACCOUNTS_KEY, JSON.stringify(next));
    return next;
  }
  const [target] = rest;
  return commit({ active: target.id, accounts: rest.map(a => a.id === target.id ? { ...a, data: {} } : a) }, target.data, storage);
}
/** The positions stored in an account that is not open. */
export function accountHoldings(account) {
  try { const rows = JSON.parse(account.data.port_v2 || 'null'); return Array.isArray(rows) ? rows : []; } catch { return []; }
}
export function validCash(value) { return value === null || (value && validDate(value.date) && Number.isFinite(value.amount) && value.amount >= 0 && value.amount <= 1e12); }
export function cashBalance(opening, rows, date = new Date().toISOString().slice(0, 10)) {
  if (!opening || opening.date > date) return null;
  return rows.filter(r => r.date > opening.date && r.date <= date).reduce((sum, r) => {
    const sign = ['sell', 'deposit', 'dividend'].includes(r.type) ? 1 : -1;
    return sum + sign * r.amount - r.fee;
  }, opening.amount);
}
export function feeAnalysis(rows, from, to, isin = '') {
  const filtered = rows.filter(r => r.date >= from && r.date <= to && (!isin || r.isin === isin));
  const groups = new Map();
  filtered.forEach(r => { const fee = r.fee + (r.type === 'fee' ? r.amount : 0); groups.set(r.isin || '', (groups.get(r.isin || '') || 0) + fee); });
  const tradingVolume = filtered.filter(r => ['buy', 'sell'].includes(r.type)).reduce((s, r) => s + r.amount, 0);
  const total = [...groups.values()].reduce((a, b) => a + b, 0);
  return { total, tradingVolume, feePct: tradingVolume > 0 ? total / tradingVolume * 100 : null, groups: [...groups].sort((a, b) => b[1] - a[1]) };
}
export function dataIssues(holdings, rows, journal, cash) {
  const issues = [], keys = new Set(), fingerprints = new Set();
  holdings.forEach(h => {
    const key = h.isin || h.name;
    if (keys.has(key)) issues.push({ type: 'duplicate_position', detail: h.name });
    keys.add(key);
    if (!h.price || !h.quoteFetchedAt || h.quoteQuality === 'stale') issues.push({ type: 'missing_quote', detail: h.name });
    if (Math.abs(h.qty * h.price - h.value) > 0.02) issues.push({ type: 'value_mismatch', detail: h.name });
  });
  rows.forEach(r => {
    const key = JSON.stringify([r.date, r.type, r.isin, r.quantity, r.amount, r.fee]);
    if (fingerprints.has(key)) issues.push({ type: 'possible_duplicate', detail: r.id });
    fingerprints.add(key);
  });
  const manual = journal.events.filter(e => !e.id.startsWith('tx-'));
  journal.events.filter(e => e.id.startsWith('tx-')).forEach(e => { if (manual.some(m => m.date === e.date && m.type === e.type && m.amount === e.amount)) issues.push({ type: 'flow_duplicate', detail: e.date }); });
  if (cash !== null && cash < 0) issues.push({ type: 'negative_cash', detail: '' });
  if (journal.snapshots.length > 1 && !journal.flowsConfirmed) issues.push({ type: 'unconfirmed_flows', detail: '' });
  const first = journal.snapshots.find(s => s.holdings.length), last = [...journal.snapshots].reverse().find(s => s.holdings.length);
  if (first && last && first.date < last.date) {
    const trades = rows.filter(r => ['buy', 'sell'].includes(r.type) && r.date > first.date && r.date <= last.date);
    [...new Set(trades.map(r => r.isin))].forEach(isin => {
      const initial = first.holdings.find(h => h.isin === isin)?.qty || 0;
      const final = last.holdings.find(h => h.isin === isin)?.qty || 0;
      const delta = trades.filter(r => r.isin === isin).reduce((s, r) => s + (r.type === 'buy' ? r.quantity : -r.quantity), 0);
      if (Math.abs(initial + delta - final) > 0.000001) issues.push({ type: 'quantity_mismatch', detail: isin });
    });
  }
  return issues;
}
