import { downloadJSON, makeFullBackup } from './fullBackup';

/**
 * The portfolio exists only in this browser: clearing the browser data or
 * losing the device deletes it. So the overview asks for a backup file, first
 * after a few days of use and then once a month, unless there was one.
 *
 * Both keys belong to the browser, not to one portfolio, because a backup
 * covers all of them. They are not part of the backup.
 */
const LAST_BACKUP = 'celex_backup_export_started_v1';
const REMINDER = 'celex_backup_reminder_v1';
const DAY = 86400000;
export const FIRST_REMINDER_DAYS = 3, NEXT_REMINDER_DAYS = 30;

const time = value => (Number.isFinite(value) && value > 0 ? value : null);
const read = storage => {
  try { const saved = JSON.parse(storage.getItem(REMINDER)); return { since: time(saved?.since), snoozedUntil: time(saved?.snoozedUntil) }; } catch { return { since: null, snoozedUntil: null }; }
};
const write = (storage, value) => { try { storage.setItem(REMINDER, JSON.stringify(value)); } catch { /* asks again next time */ } };

/** When the last backup was started on this device, or null. */
export function lastBackup(storage = localStorage) {
  try { return time(Number(storage.getItem(LAST_BACKUP))); } catch { return null; }
}

/** Downloads everything as one file and notes when. Throws if the data cannot be read. */
export function exportFullBackup(storage = localStorage) {
  const backup = makeFullBackup(storage), at = Date.now();
  downloadJSON(backup, `celex-complete-${new Date(at).toISOString().slice(0, 10)}.json`);
  try { storage.setItem(LAST_BACKUP, String(at)); } catch { /* the download does not need storage */ }
  return { backup, at };
}

/**
 * The first day with own data. Quotes are recorded per day in the journal, so
 * a portfolio that was here before this reminder is not treated as new.
 */
export function firstUse(journal, now) {
  const days = (journal?.snapshots || []).filter(s => s.source === 'quotes').map(s => Date.parse(s.date)).filter(Number.isFinite);
  return Math.min(now, ...days);
}

/** Notes the start once, so that the first reminder can come some days later. */
export function startReminder(journal, now = Date.now(), storage = localStorage) {
  const saved = read(storage);
  if (!saved.since) write(storage, { ...saved, since: firstUse(journal, now) });
}

export function reminderDue(journal, now = Date.now(), storage = localStorage) {
  const { since, snoozedUntil } = read(storage), last = lastBackup(storage);
  if (snoozedUntil && now < snoozedUntil) return false;
  return now >= (last ? last + NEXT_REMINDER_DAYS * DAY : (since || firstUse(journal, now)) + FIRST_REMINDER_DAYS * DAY);
}

/** "Later", and after a restore: whoever restored a backup has the file. */
export function snoozeReminder(now = Date.now(), storage = localStorage) {
  write(storage, { since: read(storage).since || now, snoozedUntil: now + NEXT_REMINDER_DAYS * DAY });
}

/** With the portfolio gone there is nothing left to back up. */
export function clearReminder(storage = localStorage) {
  [LAST_BACKUP, REMINDER].forEach(key => storage.removeItem(key));
}
