import { fmtPercent } from '../lib/numfmt';
import { useLang } from '../context/LangCtx';
import { useFmt } from '../context/CurrencyCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { feeAnalysis } from '../lib/accounts';
import { todayISO } from '../lib/journal';
import { useWorkspaceState } from '../hooks/useWorkspaceState';
import MetricLabel from './MetricLabel';

export default function FeeAnalysis() {
  const t = useLang(), fmt = useFmt();
  const { cashState } = usePortfolio();
  const [from, setFrom] = useWorkspaceState('fees.from', '', v => typeof v === 'string'), [to, setTo] = useWorkspaceState('fees.to', todayISO(), v => typeof v === 'string'), [isin, setIsin] = useWorkspaceState('fees.isin', '', v => typeof v === 'string');
  const start = from || cashState.rows.map(r => r.date).sort()[0] || todayISO();
  const result = feeAnalysis(cashState.rows, start, to, isin);
  return <section className="cx-panel"><header className="cx-panel__head"><h2 className="cx-panel__title">{t('fees_title')}</h2><span className="num" data-private>{fmt(result.total)}</span></header><div className="cx-panel__body u-stack"><p className="u-ink-2">{t('fees_hint')}</p><p className="workspace-note">{t('fees_basis')}</p><div className="review-fields"><label>{t('change_start')}<input aria-describedby="input-help" className="cx-input" type="date" value={start} onChange={e => setFrom(e.target.value)} /></label><label>{t('change_end')}<input aria-describedby="input-help" className="cx-input" type="date" value={to} onChange={e => setTo(e.target.value)} /></label><label>{t('col_pos')}<select className="cx-input" value={isin} onChange={e => setIsin(e.target.value)}><option value="">{t('fees_all')}</option>{[...new Set(cashState.rows.map(r => r.isin).filter(Boolean))].map(key => <option key={key}>{key}</option>)}</select></label></div>{start > to ? <p role="alert">{t('fees_dates')}</p> : <><dl className="analysis-stats"><div><dt>{t('fees_volume')}</dt><dd data-private>{fmt(result.tradingVolume)}</dd></div><div><dt><MetricLabel label="fees_ratio" explanation="fees_basis" /></dt><dd data-private>{result.feePct === null ? '—' : fmtPercent(result.feePct, 2)}</dd></div></dl><div className="u-scroll-x"><table className="cx-table"><thead><tr><th>{t('col_pos')}</th><th>{t('transactions_fees')}</th></tr></thead><tbody>{result.groups.map(([key, value]) => <tr key={key}><td>{key || t('fees_unassigned')}</td><td data-private>{fmt(value)}</td></tr>)}</tbody></table></div></>}</div></section>;
}
