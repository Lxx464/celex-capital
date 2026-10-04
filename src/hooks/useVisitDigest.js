import { useMemo, useEffect } from 'react';
import { readWorkspace, writeWorkspace } from '../lib/workspace';
import { visitSnapshot, visitChanges, validVisit } from '../lib/workbench';
import { dataIssues, cashBalance } from '../lib/accounts';

export function useVisitDigest(isDemo, accountId, holdings, cashState, journal) {
  const scope = isDemo ? 'demo' : 'personal';
  const previous = useMemo(() => {
    const saved = readWorkspace(scope, 'visits.last', null);
    return validVisit(saved) ? saved : null;
  }, [scope, accountId]);
  const issues = dataIssues(isDemo ? (holdings || []).map(h => ({ ...h, quoteFetchedAt: Date.now() })) : holdings || [], cashState.rows, journal, cashBalance(cashState.opening, cashState.rows));
  const fingerprint = JSON.stringify(visitSnapshot(holdings || [], cashState.rows, issues, ''));
  useEffect(() => {
    if (!holdings?.length) return;
    const save = () => writeWorkspace(scope, 'visits.last', { ...JSON.parse(fingerprint), at: new Date().toISOString() });
    save();
    window.addEventListener('pagehide', save);
    return () => window.removeEventListener('pagehide', save);
  }, [scope, accountId, fingerprint, holdings?.length]);
  return { previous, changes: visitChanges(previous, JSON.parse(fingerprint)), unresolved: issues.length };
}
