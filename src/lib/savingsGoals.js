import { calendarDate } from './workbench';
export function validGoals(goals) {
  return Array.isArray(goals) && goals.length <= 50 && new Set(goals.map(g => g?.id)).size === goals.length && goals.every(g => g && typeof g.id === 'string' && g.id.length <= 100 && typeof g.name === 'string' && g.name.trim() && g.name.length <= 100 && calendarDate(g.date) && Number.isFinite(g.target) && g.target > 0 && g.target <= 1e12 && Number.isFinite(g.saved) && g.saved >= 0 && g.saved <= 1e12);
}
// Contributions today and on the same day each following month, clamped at month-end.
export function goalProgress(goal, today) {
  const start = new Date(today + 'T00:00:00Z'), end = new Date(goal.date + 'T00:00:00Z');
  let months = Math.max(0, (end.getUTCFullYear() - start.getUTCFullYear()) * 12 + end.getUTCMonth() - start.getUTCMonth());
  const lastDay = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + months + 1, 0)).getUTCDate();
  if (Math.min(start.getUTCDate(), lastDay) > end.getUTCDate()) months--;
  const payments = end < start ? 0 : Math.max(0, months + 1);
  const remaining = Math.max(0, goal.target - goal.saved);
  return { progress: Math.min(100, goal.saved / goal.target * 100), remaining, payments, monthly: remaining === 0 ? 0 : payments ? remaining / payments : null };
}
