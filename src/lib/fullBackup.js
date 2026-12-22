import { sanitizeJournal, validDate } from './journal';
import { validTransactions } from './analysis';
import { DEFAULT_SETTINGS } from './settings';
import { validTargets } from './allocationTargets';
import { validPlans, validVisit } from './workbench';
import { validBenchmark } from './customBenchmark';
import { validGoals } from './savingsGoals';
import { sessionPersonal } from './workspace';
import { validCorrections } from './portfolioImport';
import { validProfiles } from './importProfiles';

export const ACCOUNTS_KEY = 'celex_accounts_v1';
const FIXED = ['port_v2', 'port_synced', 'celex_journal_v1', 'port_snapshot_backup', 'port_snapshot_stamp', 'port_journal_backup'];
export const personalKey = key => FIXED.includes(key) || key.startsWith('celex_workspace_v1:personal:');
export function capturePersonal(storage = localStorage) {
  return { ...Object.fromEntries(Object.keys(storage).filter(personalKey).map(key => [key, storage.getItem(key)])), ...sessionPersonal(storage) };
}
export function validHoldings(rows) {
  return rows === null || (Array.isArray(rows) && rows.length <= 2000 && rows.every(h => h && typeof h.name === 'string' && h.name.length <= 200 && ['qty', 'price', 'value', 'buyCost'].every(k => Number.isFinite(h[k]) && h[k] >= 0 && h[k] <= 1e12)));
}
export function validatePersonal(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data) || Object.keys(data).length > 100) throw Error('backup_invalid');
  Object.entries(data).forEach(([key, value]) => {
    if (!personalKey(key) || key.length > 200 || typeof value !== 'string' || value.length > 10 * 1024 * 1024) throw Error('backup_invalid');
    if (['port_synced', 'port_snapshot_stamp'].includes(key)) { if (value.length > 100) throw Error('backup_invalid'); return; }
    const parsed = JSON.parse(value);
    if (key === 'celex_workspace_v1:personal:import.corrections' && !validCorrections(parsed)) throw Error('backup_invalid');
    if (key === 'celex_workspace_v1:personal:import.columns' && !validProfiles(parsed)) throw Error('backup_invalid');
    if (key === 'celex_workspace_v1:personal:savings.goals' && !validGoals(parsed)) throw Error('backup_invalid');
    if (key === 'celex_workspace_v1:personal:savings.plans' && !validPlans(parsed)) throw Error('backup_invalid');
    if (key === 'celex_workspace_v1:personal:visits.last' && parsed !== null && !validVisit(parsed)) throw Error('backup_invalid');
    if (key === 'celex_workspace_v1:personal:history.customBenchmark' && parsed !== null && !validBenchmark(parsed)) throw Error('backup_invalid');
    if (key === 'celex_workspace_v1:personal:transactions' && !validTransactions(parsed)) throw Error('backup_invalid');
    if (key === 'celex_workspace_v1:personal:cash.opening' && parsed !== null && (!parsed || !validDate(parsed.date) || !Number.isFinite(parsed.amount) || parsed.amount < 0 || parsed.amount > 1e12)) throw Error('backup_invalid');
    if (key === 'celex_workspace_v1:personal:allocation.targets' && parsed !== null && !validTargets(parsed)) throw Error('backup_invalid');
    if (key === 'celex_workspace_v1:personal:constituents') {
      const totals = new Map(), pairs = new Set();
      if (!Array.isArray(parsed) || parsed.length > 5000) throw Error('backup_invalid');
      parsed.forEach(r => {
        if (!r || typeof r.fund !== 'string' || !r.fund || r.fund.length > 100 || typeof r.isin !== 'string' || !r.isin || r.isin.length > 20 || !validDate(r.date) || !Number.isFinite(r.weight) || r.weight <= 0 || r.weight > 100 || pairs.has(r.fund + ':' + r.isin)) throw Error('backup_invalid');
        pairs.add(r.fund + ':' + r.isin); totals.set(r.fund, (totals.get(r.fund) || 0) + r.weight);
      });
      if ([...totals.values()].some(sum => sum > 100.001)) throw Error('backup_invalid');
    }
    if (key === 'celex_workspace_v1:personal:broker.profiles') {
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw Error('backup_invalid');
      Object.values(parsed).forEach(p => {
        if (!p || !p.columns || typeof p.columns !== 'object' || Object.values(p.columns).some(v => typeof v !== 'string' || v.length > 100) || !['dot', 'de'].includes(p.numberFormat) || !['iso', 'de'].includes(p.dateFormat) || !['gross', 'net'].includes(p.dividendAmount) || !p.types || typeof p.types !== 'object' || Object.values(p.types).some(v => !['', 'buy', 'sell', 'deposit', 'withdrawal', 'dividend', 'fee'].includes(v))) throw Error('backup_invalid');
      });
    }
    if (['port_v2', 'port_snapshot_backup'].includes(key) && !validHoldings(parsed)) throw Error('backup_invalid');
    if (['celex_journal_v1', 'port_journal_backup'].includes(key)) {
      if (!parsed || !Array.isArray(parsed.snapshots) || !Array.isArray(parsed.events)) throw Error('backup_invalid');
      const cleaned = sanitizeJournal(parsed);
      if (cleaned.snapshots.length !== parsed.snapshots.length || cleaned.events.length !== parsed.events.length) throw Error('backup_invalid');
    }
  });
  return data;
}
export function replacePersonal(data, storage = localStorage) {
  validatePersonal(data);
  const previous = capturePersonal(storage);
  try {
    Object.keys(storage).filter(personalKey).forEach(key => storage.removeItem(key));
    Object.entries(data).forEach(([key, value]) => storage.setItem(key, value));
  } catch (error) {
    Object.keys(storage).filter(personalKey).forEach(key => storage.removeItem(key));
    Object.entries(previous).forEach(([key, value]) => storage.setItem(key, value));
    throw error;
  }
}
export function readAccounts(storage = localStorage) {
  try {
    const data = JSON.parse(storage.getItem(ACCOUNTS_KEY));
    if (data && Array.isArray(data.accounts) && data.accounts.length && data.accounts.length <= 20 && data.accounts.some(a => a.id === data.active)) return data;
  } catch {}
  return { active: 'default', accounts: [{ id: 'default', name: '', data: {} }] };
}
export function makeFullBackup(storage = localStorage) {
  const accounts = readAccounts(storage);
  return { format: 'celex-complete', version: 1, createdAt: new Date().toISOString(), accounts: accounts.accounts.map(a => ({ ...a, data: a.id === accounts.active ? capturePersonal(storage) : a.data })), active: accounts.active, settings: JSON.parse(storage.getItem('app_settings_v2') || '{}') };
}
export function validateFullBackup(data) {
  if (!data || data.format !== 'celex-complete' || data.version !== 1 || !Array.isArray(data.accounts) || !data.accounts.length || data.accounts.length > 20 || !data.accounts.some(a => a.id === data.active) || new Set(data.accounts.map(a => a.id)).size !== data.accounts.length) throw Error('backup_invalid');
  data.accounts.forEach(a => { if (typeof a.id !== 'string' || !/^[A-Za-z0-9-]{1,100}$/.test(a.id) || typeof a.name !== 'string' || a.name.length > 80) throw Error('backup_invalid'); validatePersonal(a.data); });
  const s = data.settings;
  if (!s || typeof s !== 'object' || Array.isArray(s)) throw Error('backup_invalid');
  if ((s.lang !== undefined && !['de', 'en', 'zh'].includes(s.lang)) || (s.displayCurrency !== undefined && !['EUR', 'USD'].includes(s.displayCurrency)) || (s.refreshInterval !== undefined && (!Number.isFinite(s.refreshInterval) || s.refreshInterval < 0 || s.refreshInterval > 3600))) throw Error('backup_invalid');
  if (Object.keys(s).some(k => !Object.hasOwn(DEFAULT_SETTINGS, k)) || ['showTicker', 'privacyMode'].some(k => s[k] !== undefined && typeof s[k] !== 'boolean') || (s.density !== undefined && !['compact', 'comfortable'].includes(s.density)) || (s.defaultSort !== undefined && !['value', 'return', 'gain'].includes(s.defaultSort))) throw Error('backup_invalid');
  return data;
}
export function restoreFullBackup(input, storage = localStorage) {
  const data = validateFullBackup(input), previous = makeFullBackup(storage);
  const settingsRaw = storage.getItem('app_settings_v2'), accountsRaw = storage.getItem(ACCOUNTS_KEY);
  try {
    replacePersonal(data.accounts.find(a => a.id === data.active).data, storage);
    storage.setItem(ACCOUNTS_KEY, JSON.stringify({ active: data.active, accounts: data.accounts.map(a => a.id === data.active ? { ...a, data: {} } : a) }));
    storage.setItem('app_settings_v2', JSON.stringify(data.settings));
    ['live_prices_v1', 'live_updated_at_v1', 'live_updated_ts_v1'].forEach(k => storage.removeItem(k));
  } catch (error) {
    storage.removeItem(ACCOUNTS_KEY);
    storage.removeItem('app_settings_v2');
    replacePersonal(previous.accounts.find(a => a.id === previous.active).data, storage);
    if (settingsRaw === null) storage.removeItem('app_settings_v2'); else storage.setItem('app_settings_v2', settingsRaw);
    if (accountsRaw === null) storage.removeItem(ACCOUNTS_KEY); else storage.setItem(ACCOUNTS_KEY, accountsRaw);
    throw error;
  }
}
export function downloadJSON(data, filename) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
