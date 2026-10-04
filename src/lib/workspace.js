import { rememberChange, UNDO_KEYS, clearUndo } from './undo';
const PREFIX = 'celex_workspace_v1:';
const sessionValues = new Map();
function namespace(scope, storage = localStorage) {
  if (scope === 'demo') return 'demo';
  try { return 'personal:' + (JSON.parse(storage.getItem('celex_accounts_v1'))?.active || 'default'); }
  catch { return 'personal:default'; }
}
export function sessionPersonal(storage = localStorage) {
  return Object.fromEntries(sessionValues.get(namespace('personal', storage)) || []);
}
export function clearWorkspaceSession() { sessionValues.clear(); }

export function readWorkspace(scope, key, fallback) {
  try {
    const storageKey = PREFIX + scope + ':' + key;
    const raw = sessionValues.get(namespace(scope))?.get(storageKey) ?? localStorage.getItem(storageKey);
    return raw == null ? fallback : JSON.parse(raw);
  } catch { return fallback; }
}

export function writeWorkspace(scope, key, value) {
  const storageKey = PREFIX + scope + ':' + key;
  let after;
  try { after = JSON.stringify(value); } catch { return false; }
  const account = namespace(scope), memory = sessionValues.get(account) || new Map();
  let persisted = false, before;
  try {
    before = memory.get(storageKey) ?? localStorage.getItem(storageKey);
    localStorage.setItem(storageKey, after);
    memory.delete(storageKey);
    persisted = true;
  } catch { memory.set(storageKey, after); }
  sessionValues.set(account, memory);
  if (typeof window !== 'undefined') {
    if (UNDO_KEYS.has(key)) {
      if (persisted) rememberChange(scope, storageKey, before, after);
      else clearUndo();
    }
    window.dispatchEvent(new CustomEvent('celex-workspace-change', { detail: { scope, key } }));
  }
  return persisted;
}
