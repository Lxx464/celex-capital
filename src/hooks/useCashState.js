import { useState, useEffect } from 'react';
import { readWorkspace } from '../lib/workspace';
import { validCash } from '../lib/accounts';
import { validTransactions } from '../lib/analysis';

export function readCashState(isDemo = false) {
  const scope = isDemo ? 'demo' : 'personal';
  const opening = readWorkspace(scope, 'cash.opening', null);
  const rows = readWorkspace(scope, 'transactions', []);
  return { opening: validCash(opening) ? opening : null, rows: validTransactions(rows) ? rows : [] };
}
export function useCashState(isDemo, accountId) {
  const scope = isDemo ? 'demo' : accountId;
  const [stored, setStored] = useState(() => ({ scope, value: readCashState(isDemo) }));
  useEffect(() => {
    const sync = event => { if (event?.detail && (event.detail.scope !== (isDemo ? 'demo' : 'personal') || !['cash.opening', 'transactions'].includes(event.detail.key))) return; setStored(old => { const value = readCashState(isDemo); return old.scope === scope && JSON.stringify(old.value) === JSON.stringify(value) ? old : { scope, value }; }); };
    sync();
    window.addEventListener('celex-workspace-change', sync);
    return () => window.removeEventListener('celex-workspace-change', sync);
  }, [isDemo, scope]);
  return stored.scope === scope ? stored.value : readCashState(isDemo);
}
