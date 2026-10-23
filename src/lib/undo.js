// Session-only, bounded history. Never retain another account's financial data.
const histories = new Map();
export const UNDO_KEYS = new Set(['transactions', 'cash.opening', 'allocation.targets', 'constituents', 'savings.plans', 'savings.goals', 'history.customBenchmark', 'broker.profiles']);
export function rememberChange(scope, key, before, after) {
  if (before === after) return;
  const history = histories.get(scope) || [];
  history.push({ key, before, after });
  while (history.length > 20 || (history.length > 1 && history.reduce((sum, item) => sum + (item.before?.length || 0) + item.after.length, 0) > 2_000_000)) history.shift();
  histories.set(scope, history);
  window.dispatchEvent(new Event('celex-undo-change'));
}
export function undoCount(scope) { return histories.get(scope)?.length || 0; }
export function clearUndo() { histories.clear(); window.dispatchEvent(new Event('celex-undo-change')); }
export function undoChange(scope, storage = localStorage) {
  const history = histories.get(scope), entry = history?.at(-1);
  if (!entry) return false;
  // Do not overwrite a newer change made outside this history.
  if (storage.getItem(entry.key) !== entry.after) throw Error('undo_conflict');
  if (entry.before === null) storage.removeItem(entry.key);
  else storage.setItem(entry.key, entry.before);
  history.pop();
  if (entry.key === 'port_v2' || entry.key === 'celex_workspace_v1:demo:holdings') window.dispatchEvent(new Event('celex-holdings-restore'));
  if (entry.key === 'celex_journal_v1') window.dispatchEvent(new Event('celex-journal-restore'));
  window.dispatchEvent(new Event('celex-workspace-change'));
  window.dispatchEvent(new Event('celex-undo-change'));
  return true;
}
