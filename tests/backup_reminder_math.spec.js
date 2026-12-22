import { test, expect } from '@playwright/test';
import { clearReminder, firstUse, lastBackup, reminderDue, snoozeReminder, startReminder } from '../src/lib/backupReminder.js';

const DAY = 86400000, NOW = Date.UTC(2026, 11, 22, 12);
const LAST = 'celex_backup_export_started_v1', REMINDER = 'celex_backup_reminder_v1';
const storage = (values = {}) => { const map = new Map(Object.entries(values)); return { getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)), removeItem: k => map.delete(k) }; };
const EMPTY = { snapshots: [] };

test('the first reminder comes three days after the first own portfolio', () => {
  const s = storage();
  expect(reminderDue(EMPTY, NOW, s)).toBe(false);
  startReminder(EMPTY, NOW, s);
  startReminder(EMPTY, NOW + 2 * DAY, s);   // the start is noted once
  expect(reminderDue(EMPTY, NOW + 3 * DAY - 1, s)).toBe(false);
  expect(reminderDue(EMPTY, NOW + 3 * DAY, s)).toBe(true);
});

test('a portfolio that was there before is not new, the date inside an imported file does not count', () => {
  expect(reminderDue({ snapshots: [{ date: '2026-11-01', source: 'quotes' }] }, NOW, storage())).toBe(true);
  expect(reminderDue({ snapshots: [{ date: '2025-01-01', source: 'csv' }] }, NOW, storage())).toBe(false);
  expect(firstUse({ snapshots: [{ date: 'x', source: 'quotes' }] }, NOW)).toBe(NOW);
});

test('after a backup and after "later" there are thirty quiet days', () => {
  const backed = storage({ [LAST]: String(NOW), [REMINDER]: JSON.stringify({ since: NOW - 90 * DAY }) });
  expect(reminderDue(EMPTY, NOW + 29 * DAY, backed)).toBe(false);
  expect(reminderDue(EMPTY, NOW + 30 * DAY, backed)).toBe(true);
  const later = storage({ [REMINDER]: JSON.stringify({ since: NOW - 90 * DAY }) });
  snoozeReminder(NOW, later);
  expect(reminderDue(EMPTY, NOW + 29 * DAY, later)).toBe(false);
  expect(reminderDue(EMPTY, NOW + 30 * DAY, later)).toBe(true);
});

test('damaged or blocked storage never breaks the overview, deleting everything starts over', () => {
  expect(reminderDue(EMPTY, NOW, storage({ [REMINDER]: '{', [LAST]: 'abc' }))).toBe(false);
  const blocked = { getItem() { throw Error('blocked'); }, setItem() { throw Error('blocked'); } };
  expect(lastBackup(blocked)).toBe(null);
  expect(() => { startReminder(EMPTY, NOW, blocked); snoozeReminder(NOW, blocked); }).not.toThrow();
  const s = storage({ [LAST]: String(NOW), [REMINDER]: JSON.stringify({ since: NOW }) });
  clearReminder(s);
  expect([s.getItem(LAST), s.getItem(REMINDER)]).toEqual([null, null]);
});
