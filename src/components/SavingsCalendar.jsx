import { useState } from 'react';
import { Button } from '@heroui/react';
import { useLang } from '../context/LangCtx';
import { useFmt } from '../context/CurrencyCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { useWorkspaceState } from '../hooks/useWorkspaceState';
import { cashBalance } from '../lib/accounts';
import { savingsSchedule, validPlans } from '../lib/workbench';
import { todayISO } from '../lib/journal';
import { useFormDraft } from '../hooks/useFormDraft';

export default function SavingsCalendar() {
  const t = useLang(), fmt = useFmt();
  const { holdings, cashState } = usePortfolio();
  const [plans, setPlans, storageError] = useWorkspaceState('savings.plans', [], validPlans);
  const [month, setMonth] = useState(todayISO().slice(0, 7));
  const [name, setName] = useState(''), [type, setType] = useState('deposit'), [day, setDay] = useState(1), [amount, setAmount] = useState(''), [fee, setFee] = useState(0), [start, setStart] = useState(todayISO()), [isin, setIsin] = useState('');
  const [, resetDraft] = useFormDraft([name, type, day, amount, fee, start, isin]);
  const now = new Date(todayISO() + 'T00:00:00Z');
  const months = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + i, 1)).toISOString().slice(0, 7));
  const end = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).toISOString().slice(0, 10);
  const result = savingsSchedule(plans, todayISO(), end, cashBalance(cashState.opening, cashState.rows));
  const visible = result.events.filter(e => e.date.startsWith(month));
  const save = e => { e.preventDefault(); const plan = { id: crypto.randomUUID(), name: name.trim(), type, day: Number(day), amount: Number(amount), fee: Number(fee), start, isin }; if (validPlans([...plans, plan])) { setPlans(old => [...old, plan]); setName(''); setAmount(''); resetDraft(['', type, day, '', fee, start, isin]); } };
  return <section className="cx-panel"><header className="cx-panel__head"><h2 className="cx-panel__title">{t('savings_title')}</h2></header><div className="cx-panel__body u-stack"><p className="u-ink-2">{t('savings_hint')}</p><label>{t('savings_month')}<select className="cx-input" value={month} onChange={e => setMonth(e.target.value)}>{months.map(m => <option key={m}>{m}</option>)}</select></label><dl className="analysis-stats"><div><dt>{t('savings_end_cash')}</dt><dd data-private>{result.cash === null ? '—' : fmt(result.cash)}</dd></div><div><dt>{t('savings_shortfall')}</dt><dd data-private>{result.shortfall === null ? '—' : fmt(result.shortfall)}</dd></div></dl>{cashState.opening === null && <p>{t('savings_unknown_cash')}</p>}<div className="u-scroll-x"><table className="cx-table"><thead><tr><th>{t('journal_date')}</th><th>{t('savings_name')}</th><th>{t('journal_amount')}</th><th>{t('cash_title')}</th></tr></thead><tbody>{visible.map(e => <tr key={e.id + e.date}><td>{e.date}</td><td>{e.name} · {t('tx_' + e.type)}</td><td data-private>{fmt(e.delta)}</td><td data-private>{e.cash === null ? '—' : fmt(e.cash)}</td></tr>)}</tbody></table></div><details><summary>{t('savings_manage')}</summary><form className="review-fields" onSubmit={save}><label>{t('savings_name')}<input className="cx-input" required maxLength={100} value={name} onChange={e => setName(e.target.value)} /></label><label>{t('journal_type')}<select className="cx-input" value={type} onChange={e => setType(e.target.value)}><option value="deposit">{t('tx_deposit')}</option><option value="buy">{t('tx_buy')}</option></select></label><label>{t('savings_day')}<input aria-describedby="input-help" className="cx-input" required type="number" min="1" max="31" value={day} onChange={e => setDay(e.target.value)} /></label><label>{t('savings_start')}<input aria-describedby="input-help" className="cx-input" required type="date" value={start} onChange={e => setStart(e.target.value)} /></label><label>{t('journal_amount_eur')}<input aria-describedby="input-help" className="cx-input" data-private required type="number" min="0.01" max="1000000000" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} /></label><label>{t('savings_fee')}<input aria-describedby="input-help" className="cx-input" data-private required type="number" min="0" max="1000000" step="0.01" value={fee} onChange={e => setFee(e.target.value)} /></label>{type === 'buy' && <label>{t('col_pos')}<select className="cx-input" value={isin} onChange={e => setIsin(e.target.value)}><option value="">{t('fees_unassigned')}</option>{holdings.map(h => <option key={h.isin || h.name} value={h.isin || h.name}>{h.name}</option>)}</select></label>}<Button type="submit" variant="secondary" isDisabled={plans.length >= 100}>{t('savings_add')}</Button></form><ul className="u-stack">{plans.map(p => <li key={p.id}>{p.name} · {t('tx_' + p.type)} · {p.day}<Button variant="ghost" aria-label={t('delete') + ' ' + p.name} onPress={() => setPlans(old => old.filter(n => n.id !== p.id))}>{t('delete')}</Button></li>)}</ul></details>{storageError && <p role="alert">{t('journal_storage_error')}</p>}</div></section>;
}
