import { fmtPercent } from '../lib/numfmt';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Button, Switch } from '@heroui/react';
import { Dialog } from '../ui/Overlay';
import { useLang } from '../context/LangCtx';
import { useFmt } from '../context/CurrencyCtx';
import { usePrivacy } from '../context/PrivacyCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { reconcileJournal } from '../lib/journal';
import { validTransactions } from '../lib/analysis';
import { useWorkspaceState } from '../hooks/useWorkspaceState';

export default function PortfolioReport() {
  const t = useLang(), fmt = useFmt();
  const { holdings, journal, isDemo } = usePortfolio();
  const { isPrivacyMode } = usePrivacy();
  const [open, setOpen] = useState(false), [anonymous, setAnonymous] = useState(true);
  const [start, setStart] = useState(''), [end, setEnd] = useState('');
  const from = start || journal.snapshots[0]?.date || new Date().toISOString().slice(0, 10);
  const to = end || journal.snapshots.at(-1)?.date || from;
  const snapshots = journal.snapshots.filter(s => s.date >= from && s.date <= to);
  const [transactions] = useWorkspaceState('transactions', [], validTransactions);
  const summary = reconcileJournal({ ...journal, snapshots }, transactions);
  const money = n => isPrivacyMode ? '••••' : fmt(n);
  const content = <article className="portfolio-report"><h1>{t('report_title')}</h1><p>CELEX · {isDemo ? t('quote_sample') : t('history_recorded')}</p><p>{from} — {to}</p><p>{t('report_basis')}</p>{summary ? <dl className="analysis-stats">{[[summary.byPositions ? 'journal_net_trades' : 'journal_net_flows', summary.netFlows], ['journal_total_gain', summary.totalGain]].map(([key, value]) => <div key={key}><dt>{t(key)}</dt><dd data-private>{money(value)}</dd></div>)}<div><dt>{t('journal_return')}</dt><dd data-private>{summary.returnPct === null ? '—' : isPrivacyMode ? '••••' : fmtPercent(summary.returnPct, 2)}</dd></div></dl> : <p>{t('change_missing')}</p>}<p>{t('journal_method')}</p><h2>{t('history_recorded')}</h2><table className="cx-table"><thead><tr><th>{t('journal_date')}</th><th>{t('journal_value')}</th><th>{t('history_source')}</th></tr></thead><tbody>{snapshots.map(s => <tr key={s.date}><td>{s.date}</td><td data-private>{money(s.value)}</td><td>{t('report_' + s.source)}</td></tr>)}</tbody></table><h2>{t('report_current')}</h2><p>{t('report_current_note')}</p><table className="cx-table"><thead><tr><th>{t('col_pos')}</th><th>{t('col_value')}</th><th>{t('history_source')}</th></tr></thead><tbody>{holdings.map((h, i) => <tr key={h.isin || h.name}><td>{anonymous ? t('report_position', { n: i + 1 }) : h.name}</td><td data-private>{money(h.value)}</td><td>{t('quote_' + (isDemo ? 'sample' : h.quoteQuality || 'csv'))}</td></tr>)}</tbody></table><p>{t('report_footer')}</p></article>;
  const print = () => {
    document.documentElement.classList.add('printing-report');
    const cleanup = () => document.documentElement.classList.remove('printing-report');
    window.addEventListener('afterprint', cleanup, { once: true });
    try { window.print(); } finally { cleanup(); }
  };
  return <><div className="workspace-toolbar"><Button variant="secondary" onPress={() => setOpen(true)}>{t('report_open')}</Button></div><Dialog open={open} onClose={() => setOpen(false)} title={t('report_title')}><div className="u-stack"><p>{t('report_hint')}</p><div className="review-fields"><label>{t('change_start')}<input aria-describedby="input-help" className="cx-input" type="date" value={from} onChange={e => setStart(e.target.value)} /></label><label>{t('change_end')}<input aria-describedby="input-help" className="cx-input" type="date" value={to} onChange={e => setEnd(e.target.value)} /></label></div><div className="journal-confirm"><span>{t('report_anonymous')}</span><Switch aria-label={t('report_anonymous')} isSelected={anonymous} onChange={setAnonymous}><Switch.Content><Switch.Control><Switch.Thumb /></Switch.Control></Switch.Content></Switch></div>{content}<Button variant="primary" isDisabled={from > to} onPress={print}>{t('report_print')}</Button></div></Dialog>{open && createPortal(<div className="celex-print-report">{content}</div>, document.body)}</>;
}
