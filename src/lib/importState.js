const KEYS = ['port_v2', 'port_synced', 'port_snapshot_backup', 'port_snapshot_stamp', 'port_journal_backup'];

// localStorage has no transaction support. Restore every previous key on failure.
export function persistPortfolioImport(rows, stamp, storage = localStorage) {
  const previous = new Map(KEYS.map(key => [key, storage.getItem(key)]));
  try {
    storage.setItem('port_snapshot_backup', previous.get('port_v2') || 'null');
    storage.setItem('port_snapshot_stamp', previous.get('port_synced') || '');
    storage.setItem('port_journal_backup', storage.getItem('celex_journal_v1') || JSON.stringify({ snapshots: [], events: [], flowsConfirmed: false }));
    storage.setItem('port_v2', JSON.stringify(rows));
    storage.setItem('port_synced', stamp);
  } catch (error) {
    KEYS.forEach(key => { try { storage.removeItem(key); } catch {} });
    previous.forEach((value, key) => { try { if (value !== null) storage.setItem(key, value); } catch {} });
    throw error;
  }
}
