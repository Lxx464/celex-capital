import { test, expect } from '@playwright/test';
import { goalProgress, validGoals } from '../src/lib/savingsGoals.js';
import { rememberChange, undoChange, undoCount, clearUndo } from '../src/lib/undo.js';
import { validatePersonal } from '../src/lib/fullBackup.js';

const goal = { id: 'g', name: 'Reserve', target: 1200, saved: 200, date: '2027-01-31' };
test('savings goals validate real dates and calculate contribution dates without speculative returns', () => {
  expect(validGoals([goal])).toBe(true);
  expect(validGoals([{ ...goal, date: '2027-02-30' }])).toBe(false);
  expect(validGoals([goal, goal])).toBe(false);
  expect(goalProgress(goal, '2026-10-31')).toMatchObject({ payments: 4, monthly: 250, remaining: 1000 });
  expect(goalProgress({ ...goal, date: '2026-11-29' }, '2026-10-31').payments).toBe(1);
  expect(goalProgress({ ...goal, date: '2026-11-30' }, '2026-10-31').payments).toBe(2);
  expect(goalProgress(goal, '2027-02-01').monthly).toBeNull();
  expect(goalProgress({ ...goal, saved: 1300 }, '2027-02-01').monthly).toBe(0);
  const key = 'celex_workspace_v1:personal:savings.goals';
  expect(validatePersonal({ [key]: JSON.stringify([goal]) })[key]).toBe(JSON.stringify([goal]));
  expect(() => validatePersonal({ [key]: JSON.stringify([{ ...goal, target: -1 }]) })).toThrow('backup_invalid');
});
test('undo is bounded, scope isolated, rejects conflicts and failed writes preserve history', () => {
  globalThis.window = { dispatchEvent() {} };
  const data = new Map(), storage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: k => data.delete(k) };
  clearUndo();
  for (let i = 0; i < 25; i++) { data.set('a', String(i + 1)); rememberChange('personal', 'a', String(i), String(i + 1)); }
  expect(undoCount('personal')).toBe(20); expect(undoCount('demo')).toBe(0);
  expect(undoChange('personal', storage)).toBe(true); expect(data.get('a')).toBe('24');
  data.set('a', 'other'); expect(() => undoChange('personal', storage)).toThrow('undo_conflict'); expect(undoCount('personal')).toBe(19);
  data.set('a', '24'); expect(() => undoChange('personal', { ...storage, setItem() { throw Error('quota'); } })).toThrow('quota'); expect(undoCount('personal')).toBe(19);
  clearUndo(); data.set('new', 'x'); rememberChange('personal', 'new', null, 'x'); undoChange('personal', storage); expect(data.has('new')).toBe(false);
  delete globalThis.window;
});
