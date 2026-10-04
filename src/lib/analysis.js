import { validDate } from './journal';
import { splitCSV } from './csv';
import { classifyAsset } from './assetClass';

export const holdingKey = h => h.isin || h.name;
export function validTransactions(rows) {
  return Array.isArray(rows) && rows.length <= 5000 && new Set(rows.map(r => r?.id)).size === rows.length && rows.every(r => r && typeof r.id === 'string' && r.id.length > 0 && r.id.length <= 97 && validDate(r.date) && ['buy', 'sell', 'deposit', 'withdrawal', 'dividend', 'fee'].includes(r.type) && r.currency === 'EUR' && typeof r.isin === 'string' && r.isin.length <= 20 && ['quantity', 'amount', 'fee'].every(k => Number.isFinite(r[k]) && r[k] >= 0 && r[k] <= 1e12) && r.amount > 0 && (r.type !== 'dividend' || r.fee <= r.amount) && (!['buy', 'sell'].includes(r.type) || (r.isin && r.quantity > 0)));
}
export function importDiff(previous, next) {
  const old = new Map((previous || []).map(h => [holdingKey(h), h]));
  const incoming = new Set(next.map(holdingKey));
  return [...next.map(h => ({ ...h, change: !old.has(holdingKey(h)) ? 'new' : ['qty', 'value', 'buyCost'].some(k => h[k] !== old.get(holdingKey(h))[k]) ? 'changed' : 'unchanged' })), ...(previous || []).filter(h => !incoming.has(holdingKey(h))).map(h => ({ ...h, change: 'removed' }))];
}

// Explicit canonical ledger: decimal dots, EUR amounts, broker reference as id.
export function parseTransactions(text) {
  const lines = text.replace(/^\uFEFF/, '').trim().split(/\r?\n/);
  const delimiter = lines[0]?.includes(';') ? ';' : ',';
  const headers = splitCSV(lines.shift(), delimiter).map(s => s.trim().toLowerCase());
  const required = ['id', 'date', 'type', 'isin', 'quantity', 'amount', 'fee', 'currency'];
  if (!required.every(k => headers.includes(k)) || lines.length > 5000 || !lines.length) throw Error('transactions_format');
  const fail = (line, field) => { throw Object.assign(Error('transactions_format'), { issues: [{ line, field, reason: field }] }); };
  const rows = lines.map((line, index) => {
    const cells = splitCSV(line, delimiter);
    const r = Object.fromEntries(headers.map((k, i) => [k, (cells[i] || '').trim()]));
    const qty = Number(r.quantity), amount = Number(r.amount), fee = Number(r.fee);
    if (cells.length !== headers.length) fail(index + 2, 'mapping');
    if (!r.id || r.id.length > 97) fail(index + 2, 'id');
    if (!validDate(r.date)) fail(index + 2, 'date');
    if (!['buy', 'sell', 'deposit', 'withdrawal', 'dividend', 'fee'].includes(r.type)) fail(index + 2, 'type');
    if (r.currency !== 'EUR') fail(index + 2, 'currency');
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1e12) fail(index + 2, 'amount');
    if (!Number.isFinite(fee) || fee < 0 || fee > 1e12 || (r.type === 'dividend' && fee > amount)) fail(index + 2, 'fee');
    if (!Number.isFinite(qty) || qty < 0 || qty > 1e12 || (['buy', 'sell'].includes(r.type) && qty <= 0)) fail(index + 2, 'quantity');
    if (['buy', 'sell'].includes(r.type) && (!r.isin || r.isin.length > 20)) fail(index + 2, 'isin');
    return { id: r.id, date: r.date, type: r.type, isin: r.isin.slice(0, 20), quantity: qty, amount, fee, currency: 'EUR' };
  });
  const seen = new Set();
  rows.forEach((row, index) => { if (seen.has(row.id)) fail(index + 2, 'id'); seen.add(row.id); });
  return rows;
}
export function transactionFlows(rows, cashOpening = null) {
  return rows.filter(r => ['deposit', 'withdrawal', 'dividend'].includes(r.type)).map(r => ({ id: 'tx-' + r.id, date: r.date, type: r.type === 'dividend' && cashOpening && r.date > cashOpening.date ? 'dividend_retained' : r.type, amount: r.type === 'dividend' ? r.amount - r.fee : r.amount })).filter(r => r.amount > 0);
}
export function concentration(holdings, constituents = []) {
  const total = holdings.reduce((s, h) => s + h.value, 0);
  const exposures = new Map();
  let covered = 0;
  const add = (key, value, source) => { const row = exposures.get(key) || { key, value: 0, sources: new Set() }; row.value += value; row.sources.add(source); exposures.set(key, row); };
  holdings.forEach(h => {
    const parts = constituents.filter(c => c.fund === holdingKey(h));
    if (parts.length) { const sum = parts.reduce((s, c) => s + c.weight, 0); covered += h.value * sum / 100; parts.forEach(c => add(c.isin, h.value * c.weight / 100, h.name)); }
    else if (classifyAsset(h) !== 'asset_etf') { covered += h.value; add(holdingKey(h), h.value, h.name); }
  });
  return { coverage: total > 0 ? covered / total * 100 : 0, rows: [...exposures.values()].map(r => ({ ...r, pct: total > 0 ? r.value / total * 100 : 0, sources: [...r.sources] })).sort((a, b) => b.value - a.value), largest: total > 0 ? Math.max(0, ...holdings.map(h => h.value)) / total * 100 : 0 };
}
export function explainChange(first, last) {
  if (!first || !last || !first.holdings.length || !last.holdings.length) return null;
  const before = new Map(first.holdings.map(h => [holdingKey(h), h]));
  let quantity = 0, price = 0, fx = 0, combined = 0;
  last.holdings.forEach(h => {
    const old = before.get(holdingKey(h));
    if (!old) { quantity += h.value; return; }
    before.delete(holdingKey(h));
    const oldPrice = old.qty > 0 ? old.value / old.qty : 0;
    const newPrice = h.qty > 0 ? h.value / h.qty : 0;
    quantity += (h.qty - old.qty) * newPrice;
    if (old.nativePrice > 0 && h.nativePrice > 0 && old.fxRate > 0 && h.fxRate > 0 && old.currency === h.currency) {
      price += old.qty * (h.nativePrice - old.nativePrice) * old.fxRate;
      fx += old.qty * h.nativePrice * (h.fxRate - old.fxRate);
    } else combined += old.qty * (newPrice - oldPrice);
  });
  before.forEach(h => { quantity -= h.value; });
  return { quantity, price, fx, combined, residual: last.value - first.value - quantity - price - fx - combined };
}
