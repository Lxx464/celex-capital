const KEYS = ['port_v2', 'port_synced', 'port_snapshot_backup', 'port_snapshot_stamp', 'port_journal_backup'];

/** Positions in a stored portfolio; 0 for a missing, empty or damaged one. */
const countRows = json => {
  try { const rows = JSON.parse(json || 'null'); return Array.isArray(rows) ? rows.length : 0; } catch { return 0; }
};

/**
 * The portfolio kept from before the last import, or null when there is none
 * to go back to. A first import has nothing before it: restoring "nothing"
 * would delete the portfolio.
 */
export function readSnapshot(storage = localStorage) {
  const json = storage.getItem('port_snapshot_backup');
  const count = countRows(json);
  return count ? { json, count, stamp: storage.getItem('port_snapshot_stamp') || '' } : null;
}

// localStorage has no transaction support. Restore every previous key on failure.
export function persistPortfolioImport(rows, stamp, storage = localStorage) {
  const previous = new Map(KEYS.map(key => [key, storage.getItem(key)]));
  try {
    if (countRows(previous.get('port_v2'))) {
      storage.setItem('port_snapshot_backup', previous.get('port_v2'));
      storage.setItem('port_snapshot_stamp', previous.get('port_synced') || '');
      storage.setItem('port_journal_backup', storage.getItem('celex_journal_v1') || JSON.stringify({ snapshots: [], events: [], flowsConfirmed: false }));
    } else {
      ['port_snapshot_backup', 'port_snapshot_stamp', 'port_journal_backup'].forEach(key => storage.removeItem(key));
    }
    storage.setItem('port_v2', JSON.stringify(rows));
    storage.setItem('port_synced', stamp);
  } catch (error) {
    KEYS.forEach(key => { try { storage.removeItem(key); } catch {} });
    previous.forEach((value, key) => { try { if (value !== null) storage.setItem(key, value); } catch {} });
    throw error;
  }
}
