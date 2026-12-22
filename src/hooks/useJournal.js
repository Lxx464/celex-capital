import { useState, useEffect, useCallback, useRef } from 'react';
import { JOURNAL_KEY, EMPTY_JOURNAL, MAX_RECORDS, sanitizeJournal, makeDemoJournal, todayISO, importDate } from '../lib/journal';
import { cashBalance } from '../lib/accounts';
import { rememberChange } from '../lib/undo';
import { demoDepot } from '../data/demoDepots';

function read() {
  try { return sanitizeJournal(JSON.parse(localStorage.getItem(JOURNAL_KEY))); } catch { return EMPTY_JOURNAL; }
}

const demoJournal = id => makeDemoJournal(demoDepot(id).holdings.reduce((sum, h) => sum + h.value, 0));

export function useJournal(rawHoldings, holdings, isDemo, updatedTimestamp, status, syncedAt, cashState, depotId) {
  const [personal, setPersonal] = useState(read);
  const [demo, setDemo] = useState(() => demoJournal(depotId));
  const demoOf = useRef(depotId);
  useEffect(() => { if (demoOf.current !== depotId) { demoOf.current = depotId; setDemo(demoJournal(depotId)); } }, [depotId]);
  const [storageError, setStorageError] = useState(false);
  const [limitError, setLimitError] = useState(false);
  const lastRaw = useRef(null);
  const update = useCallback((next, recordUndo = true) => {
    if (isDemo) { setDemo(previous => sanitizeJournal(typeof next === 'function' ? next(previous) : next)); return; }
    setPersonal(previous => {
      const candidate = typeof next === 'function' ? next(previous) : next;
      if (candidate === previous) return previous;
      // Never silently discard old financial records to make room for new ones.
      const states = new Set(candidate.snapshots.map(s => s.date)).size;
      const events = new Set(candidate.events.map(e => e.id)).size;
      if ((states > MAX_RECORDS && states > previous.snapshots.length) || (events > MAX_RECORDS && events > previous.events.length)) { setLimitError(true); return previous; }
      setLimitError(false);
      const result = sanitizeJournal(candidate);
      try { const before = localStorage.getItem(JOURNAL_KEY), after = JSON.stringify(result); localStorage.setItem(JOURNAL_KEY, after); if (recordUndo) rememberChange('personal', JOURNAL_KEY, before, after); setStorageError(false); }
      catch { setStorageError(true); }
      return result;
    });
  }, [isDemo]);
  useEffect(() => {
    const sync = () => { setPersonal(read()); setStorageError(false); setLimitError(false); };
    window.addEventListener('celex-journal-restore', sync);
    return () => window.removeEventListener('celex-journal-restore', sync);
  }, []);

  // Capture actual observed portfolio states, at most one auto-record per day.
  // Imports use CSV values; only complete successful quotes replace them.
  useEffect(() => {
    if (isDemo || !rawHoldings?.length) return;
    const rawChanged = lastRaw.current !== rawHoldings;
    lastRaw.current = rawHoldings;
    const list = !rawChanged && status === 'ok' && updatedTimestamp ? holdings : rawHoldings;
    const source = list === holdings ? 'quotes' : 'csv';
    const importedDate = importDate(syncedAt);
    const date = source === 'quotes' ? todayISO() : importedDate || todayISO();
    const snapshot = { id: 'auto-' + date, date, source, value: list.reduce((sum, h) => sum + (Number.isFinite(h.value) ? h.value : 0), 0), holdings: list.map(h => ({ name: h.name, isin: h.isin, qty: h.qty, value: h.value, nativePrice: h.nativePrice, fxRate: h.fxRate, currency: h.liveCurrency })) };
    const cash = cashBalance(cashState?.opening, cashState?.rows || [], date);
    if (cash !== null && cash < 0) return;
    if (cash !== null) { snapshot.value += cash; snapshot.cashIncluded = true; snapshot.cashValue = cash; }
    update(previous => {
      const old = previous.snapshots.find(s => s.id === snapshot.id);
      const day = previous.snapshots.find(s => s.date === snapshot.date);
      if (day?.source === 'manual') return previous;
      const identity = list => JSON.stringify(list.map(h => [String(h.isin || h.name || ''), h.qty]).sort((a, b) => a[0].localeCompare(b[0])));
      // Reopening an old CSV is not a new historical valuation.
      if (source === 'csv' && !importedDate && previous.snapshots.some(s => s.date !== date && identity(s.holdings) === identity(snapshot.holdings))) return previous;
      const samePositions = old && identity(old.holdings) === identity(snapshot.holdings);
      // A failed request must not overwrite a successful quote snapshot.
      if (old?.source === 'quotes' && source === 'csv' && samePositions) return previous;
      if (old && JSON.stringify(old) === JSON.stringify(snapshot)) return previous;
      return { ...previous, snapshots: [...previous.snapshots.filter(s => s.date !== snapshot.date), snapshot], flowsConfirmed: previous.flowsConfirmed && !!samePositions };
    }, false);
  }, [rawHoldings, holdings, isDemo, updatedTimestamp, status, syncedAt, update, cashState]);
  const reset = useCallback(() => { setPersonal(EMPTY_JOURNAL); setDemo(demoJournal(depotId)); setStorageError(false); setLimitError(false); try { localStorage.removeItem(JOURNAL_KEY); } catch {} }, [depotId]);
  const restorePersonalJournal = useCallback(value => {
    const result = sanitizeJournal(value);
    localStorage.setItem(JOURNAL_KEY, JSON.stringify(result));
    setPersonal(result);
  }, []);
  return { journal: isDemo ? demo : personal, updateJournal: update, journalStorageError: !isDemo && storageError, journalLimitReached: !isDemo && limitError, resetJournal: reset, restorePersonalJournal };
}
