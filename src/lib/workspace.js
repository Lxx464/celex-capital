import { rememberChange, UNDO_KEYS } from './undo';
const PREFIX = 'celex_workspace_v1:';

export function readWorkspace(scope, key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + scope + ':' + key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch { return fallback; }
}

export function writeWorkspace(scope, key, value) {
  try {
    const storageKey = PREFIX + scope + ':' + key, after = JSON.stringify(value);
    const before = localStorage.getItem(storageKey);
    localStorage.setItem(storageKey, after);
    if (typeof window !== 'undefined') {
      if (UNDO_KEYS.has(key)) rememberChange(scope, storageKey, before, after);
      window.dispatchEvent(new Event('celex-workspace-change'));
    }
    return true;
  }
  catch { return false; }
}
