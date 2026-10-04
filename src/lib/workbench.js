import { holdingKey } from './analysis';
import { classifyAsset } from './assetClass';
import { ASSET_CLASSES } from './allocationTargets';

export const calendarDate = date => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date + 'T00:00:00Z')) && new Date(date + 'T00:00:00Z').toISOString().slice(0, 10) === date;
export const validPlans = plans => Array.isArray(plans) && plans.length <= 100 && new Set(plans.map(p => p?.id)).size === plans.length && plans.every(p => p && typeof p.id === 'string' && p.id.length <= 100 && typeof p.name === 'string' && p.name.trim() && p.name.length <= 100 && ['deposit', 'buy'].includes(p.type) && Number.isInteger(p.day) && p.day >= 1 && p.day <= 31 && calendarDate(p.start) && Number.isFinite(p.amount) && p.amount > 0 && p.amount <= 1e9 && Number.isFinite(p.fee) && p.fee >= 0 && p.fee <= 1e6 && typeof p.isin === 'string' && p.isin.length <= 100);
export function savingsSchedule(plans, from, end, initialCash) {
  const begin = new Date(from + 'T00:00:00Z'), stop = new Date(end + 'T00:00:00Z');
  const events = [];
  for (let offset = 0; offset < 12; offset++) {
    const month = new Date(Date.UTC(begin.getUTCFullYear(), begin.getUTCMonth() + offset, 1));
    if (month > stop) break;
    plans.forEach(p => {
      const lastDay = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0)).getUTCDate();
      const date = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth(), Math.min(p.day, lastDay))).toISOString().slice(0, 10);
      if (date >= from && date >= p.start && date <= end) events.push({ ...p, date });
    });
  }
  events.sort((a, b) => a.date.localeCompare(b.date) || (a.type === b.type ? a.id.localeCompare(b.id) : a.type === 'deposit' ? -1 : 1));
  let cash = initialCash, minimum = initialCash;
  const timeline = events.map(e => {
    const delta = (e.type === 'deposit' ? e.amount : -e.amount) - e.fee;
    if (cash !== null) { cash += delta; minimum = Math.min(minimum, cash); }
    return { ...e, delta, cash };
  });
  return { events: timeline, cash, shortfall: minimum === null ? null : Math.max(0, -minimum) };
}
export function rebalancePreview(holdings, deltas, cash, fee) {
  let fees = 0, remainingCash = cash;
  const keys = new Set();
  let valid = Number.isFinite(cash) && cash >= 0 && Number.isFinite(fee) && fee >= 0;
  const next = holdings.map(h => {
    const key = holdingKey(h), delta = Number(deltas[key] || 0);
    if (keys.has(key) || !Number.isFinite(delta) || !Number.isFinite(h.price) || h.price <= 0 || h.qty + delta < -0.000001) valid = false;
    keys.add(key);
    if (delta) { remainingCash -= delta * h.price + fee; fees += fee; }
    return { ...h, qty: Math.max(0, h.qty + delta), value: Math.max(0, h.qty + delta) * h.price };
  });
  const value = next.reduce((s, h) => s + h.value, 0);
  valid = valid && next.every(h => Number.isFinite(h.value) && Number.isFinite(h.qty)) && Number.isFinite(value) && Number.isFinite(remainingCash) && Number.isFinite(fees);
  const allocation = ASSET_CLASSES.map(key => ({ key, pct: value > 0 ? next.filter(h => classifyAsset(h) === key).reduce((s, h) => s + h.value, 0) / value * 100 : 0 }));
  return { valid, affordable: valid && remainingCash >= -0.005, holdings: next, cash: remainingCash, fees, value, allocation };
}
export function visitSnapshot(holdings, rows, issues, at = new Date().toISOString()) {
  return { at, positions: holdings.map(h => ({ key: holdingKey(h), name: h.name, qty: h.qty, value: h.value })), transactions: rows.map(r => ({ id: r.id, fingerprint: JSON.stringify([r.date, r.type, r.isin, r.quantity, r.amount, r.fee, r.currency]) })), issues: issues.map(i => JSON.stringify([i.type, i.detail])) };
}
export function visitChanges(previous, current) {
  if (!previous) return null;
  const old = new Map(previous.positions.map(h => [h.key, h]));
  const positions = current.positions.filter(h => !old.has(h.key) || old.get(h.key).name !== h.name || Math.abs(old.get(h.key).qty - h.qty) > 1e-6 || Math.abs(old.get(h.key).value - h.value) > 0.01);
  const currentKeys = new Set(current.positions.map(h => h.key));
  const oldTransactions = new Map(previous.transactions.map(r => [r.id, r.fingerprint]));
  const oldIssues = new Set(previous.issues);
  const removed = previous.positions.filter(h => !currentKeys.has(h.key));
  const transactions = current.transactions.filter(r => oldTransactions.get(r.id) !== r.fingerprint);
  const issues = current.issues.filter(i => !oldIssues.has(i));
  return { positions, removed, transactions, issues };
}
export const validVisit = saved => saved && typeof saved.at === 'string' && Number.isFinite(Date.parse(saved.at)) && Array.isArray(saved.positions) && saved.positions.length <= 2000 && saved.positions.every(h => h && typeof h.key === 'string' && typeof h.name === 'string' && Number.isFinite(h.qty) && Number.isFinite(h.value)) && Array.isArray(saved.transactions) && saved.transactions.length <= 5000 && saved.transactions.every(r => r && typeof r.id === 'string' && typeof r.fingerprint === 'string') && Array.isArray(saved.issues) && saved.issues.every(i => typeof i === 'string');
