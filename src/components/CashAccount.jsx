import { useState } from 'react';
import { Button } from '@heroui/react';
import { useLang } from '../context/LangCtx';
import { useFmt } from '../context/CurrencyCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { useWorkspaceState } from '../hooks/useWorkspaceState';
import { cashBalance, validCash } from '../lib/accounts';
import { todayISO, validDate } from '../lib/journal';
import { transactionFlows } from '../lib/analysis';
import EmptyState from '../ui/EmptyState';
import MetricLabel from './MetricLabel';
import { useFormDraft } from '../hooks/useFormDraft';
import { NumberField } from '../ui/NumberInput';

export default function CashAccount() {
  const t = useLang(), fmt = useFmt();
  const { metrics, cashState, updateJournal } = usePortfolio();
  const [opening, setOpening, error] = useWorkspaceState('cash.opening', null, validCash);
  const [date, setDate] = useState(opening?.date || todayISO()), [amount, setAmount] = useState(opening?.amount ?? 0);
  const [, resetDraft] = useFormDraft([date, String(amount)]);
  const balance = cashBalance(opening, cashState.rows);
  const saveOpening = value => {
    resetDraft();
    setOpening(value);
    updateJournal(old => ({ ...old, flowsConfirmed: false, events: old.events.map(e => {
      if (!e.id.startsWith('tx-') || !['dividend', 'dividend_retained'].includes(e.type)) return e;
      return transactionFlows(cashState.rows, value).find(flow => flow.id === e.id) || e;
    }) }));
  };
  return <section id="cash-panel" className="cx-panel"><header className="cx-panel__head"><h2 className="cx-panel__title">{t('cash_title')}</h2><span className="num" data-private>{balance === null ? '—' : fmt(balance)}</span></header><div className="cx-panel__body u-stack"><p className="u-ink-2">{t('cash_hint')}</p>{!opening && <EmptyState compact title={t('blank_cash')} hint={t('blank_cash_hint')} actionLabel={t('blank_cash_action')} actionIcon={null} onAction={() => document.querySelector('#cash-panel input[data-number]').focus()} />}<dl className="analysis-stats"><div><dt>{t('cash_securities')}</dt><dd data-private>{fmt(metrics.totalValue)}</dd></div><div><dt><MetricLabel label="cash_total" explanation="cash_explain" /></dt><dd data-private>{balance === null ? '—' : fmt(metrics.totalValue + balance)}</dd></div></dl>
    <form className="review-fields" onSubmit={e => { e.preventDefault(); if (validDate(date) && Number.isFinite(Number(amount)) && Number(amount) >= 0) saveOpening({ date, amount: Number(amount) }); }}><label>{t('cash_date')}<input aria-describedby="input-help" className="cx-input" type="date" value={date} max={todayISO()} required onChange={e => setDate(e.target.value)} /></label><label>{t('cash_opening')}<NumberField aria-describedby="input-help" className="cx-input" data-private min="0" max="1000000000000" step="0.01" value={amount} required onValue={setAmount} /></label><Button type="submit" variant="secondary">{t('cash_save')}</Button></form>{opening && <Button variant="ghost" onPress={() => saveOpening(null)}>{t('cash_reset')}</Button>}{balance !== null && balance < 0 && <p role="alert">{t('issue_negative_cash')}</p>}{error && <p role="alert">{t('journal_storage_error')}</p>}
  </div></section>;
}
