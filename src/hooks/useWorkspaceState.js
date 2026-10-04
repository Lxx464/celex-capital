import { useState, useEffect, useContext, useRef, useCallback } from 'react';
import { PortfolioCtx } from '../context/PortfolioCtx';
import { readWorkspace, writeWorkspace } from '../lib/workspace';

/** Preferences only. Sample and personal workspaces never share keys. */
export function useWorkspaceState(key, fallback, validate = () => true) {
  const portfolio = useContext(PortfolioCtx);
  const scope = portfolio?.isDemo ? 'demo' : 'personal';
  const options = useRef({ fallback, validate });
  options.current = { fallback, validate };
  const read = useCallback(() => {
    const { fallback: initial, validate: valid } = options.current;
    const value = readWorkspace(scope, key, initial);
    return valid(value) ? value : initial;
  }, [scope, key]);
  const [stored, setStored] = useState(() => ({ scope, key, value: read() }));
  const [storageError, setStorageError] = useState(false);
  const value = stored.scope === scope && stored.key === key ? stored.value : read();
  const valueRef = useRef(value);
  valueRef.current = value;
  useEffect(() => {
    const sync = event => { if (event?.detail && (event.detail.scope !== scope || event.detail.key !== key)) return; const next = read(); setStored(old => old.scope === scope && old.key === key && JSON.stringify(old.value) === JSON.stringify(next) ? old : { scope, key, value: next }); };
    sync();
    window.addEventListener('celex-workspace-change', sync);
    return () => window.removeEventListener('celex-workspace-change', sync);
  }, [scope, key, read]);
  const setValue = useCallback(next => {
    const value = typeof next === 'function' ? next(valueRef.current) : next;
    if (!options.current.validate(value)) return;
    valueRef.current = value;
    const persisted = writeWorkspace(scope, key, value);
    setStorageError(!persisted);
    window.dispatchEvent(new CustomEvent('celex-save-result', { detail: { key, persisted } }));
    setStored({ scope, key, value });
  }, [scope, key]);
  return [value, setValue, storageError];
}
