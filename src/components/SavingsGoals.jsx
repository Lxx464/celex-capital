import { useState } from 'react';
import { Button } from '@heroui/react';
import { useLang } from '../context/LangCtx';
import { useFmt } from '../context/CurrencyCtx';
import { useWorkspaceState } from '../hooks/useWorkspaceState';
import { goalProgress, validGoals } from '../lib/savingsGoals';
import { todayISO } from '../lib/journal';
import NumberInput from '../ui/NumberInput';
import EmptyState from '../ui/EmptyState';
import { useFormDraft } from '../hooks/useFormDraft';

export default function SavingsGoals() {
  const t = useLang(), fmt = useFmt();
  const [goals, setGoals, error] = useWorkspaceState('savings.goals', [], validGoals);
  const [name, setName] = useState(''), [target, setTarget] = useState(''), [saved, setSaved] = useState('0'), [date, setDate] = useState(todayISO());
  const [, resetDraft] = useFormDraft([name, target, saved, date]);
  const save = e => { e.preventDefault(); const goal = { id: crypto.randomUUID(), name: name.trim(), target: Number(target), saved: Number(saved), date }; if (validGoals([...goals, goal])) { setGoals(old => [...old, goal]); setName(''); setTarget(''); setSaved('0'); resetDraft(['', '', '0', date]); } };
  return <section className="cx-panel s-goals"><header className="cx-panel__head"><h2 className="cx-panel__title">{t('goals_title')}</h2></header><div className="cx-panel__body u-stack">
    <p className="workspace-note">{t('goals_hint')}</p>
    {!goals.length && <EmptyState compact title={t('blank_goals')} hint={t('blank_goals_hint')} actionLabel={t('next_goal')} actionIcon={null} onAction={() => { const form = document.getElementById('goal-form'); form.parentElement.open = true; form.querySelector('input').focus(); }} />}
    {goals.map(goal => { const result = goalProgress(goal, todayISO()); return <article className="u-stack" key={goal.id}><h3>{goal.name}</h3><label>{t('goals_saved')}<NumberInput aria-describedby="input-help" className="cx-input" data-private aria-label={goal.name + ' · ' + t('goals_saved')} min="0" max="1000000000000" step="0.01" value={goal.saved} valid={v => v >= 0 && v <= 1e12} onValue={saved => setGoals(old => old.map(g => g.id === goal.id ? { ...g, saved } : g))} /></label><progress data-private max="100" value={result.progress} aria-label={goal.name + ' · ' + t('goals_progress')} /><dl className="analysis-stats"><div><dt>{t('goals_target')}</dt><dd data-private>{fmt(goal.target)}</dd></div><div><dt>{t('goals_monthly')}</dt><dd data-private>{result.monthly === null ? t('goals_overdue') : fmt(result.monthly)}</dd></div><div><dt>{t('goals_date')}</dt><dd>{goal.date}</dd></div></dl><Button variant="ghost" aria-label={t('delete') + ' ' + goal.name} onPress={() => setGoals(old => old.filter(g => g.id !== goal.id))}>{t('delete')}</Button></article>; })}
    <details><summary>{t('goals_add')}</summary><form id="goal-form" className="review-fields" onSubmit={save}>
      <label>{t('goals_name')}<input className="cx-input" required maxLength={100} value={name} onChange={e => setName(e.target.value)} /></label>
      <label>{t('goals_target')}<input aria-describedby="input-help" className="cx-input" data-private required type="number" min="0.01" max="1000000000000" step="0.01" value={target} onChange={e => setTarget(e.target.value)} /></label>
      <label>{t('goals_saved')}<input aria-describedby="input-help" className="cx-input" data-private required type="number" min="0" max="1000000000000" step="0.01" value={saved} onChange={e => setSaved(e.target.value)} /></label>
      <label>{t('goals_date')}<input aria-describedby="input-help" className="cx-input" required type="date" min={todayISO()} value={date} onChange={e => setDate(e.target.value)} /></label>
      <Button variant="secondary" type="submit" isDisabled={goals.length >= 50}>{t('goals_save')}</Button>
    </form></details>{error && <p role="alert">{t('journal_storage_error')}</p>}
  </div></section>;
}
