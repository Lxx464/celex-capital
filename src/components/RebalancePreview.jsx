import { fmtPercent } from '../lib/numfmt';
import { useState } from 'react';
import { Button } from '@heroui/react';
import { useLang } from '../context/LangCtx';
import { useFmt } from '../context/CurrencyCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { useWorkspaceState } from '../hooks/useWorkspaceState';
import { cashBalance } from '../lib/accounts';
import { rebalancePreview } from '../lib/workbench';
import { holdingKey } from '../lib/analysis';
import { validTargets } from '../lib/allocationTargets';
import { NumberField } from '../ui/NumberInput';

export default function RebalancePreview() {
  const t = useLang(), fmt = useFmt();
  const { holdings, cashState } = usePortfolio();
  const [deltas, setDeltas] = useState({}), [cashOverride, setCashOverride] = useState(null), [fee, setFee] = useState(0);
  const [targets] = useWorkspaceState('allocation.targets', null, v => v === null || validTargets(v));
  const cash = cashOverride ?? cashBalance(cashState.opening, cashState.rows) ?? 0;
  const result = rebalancePreview(holdings, deltas, Number(cash), Number(fee));
  return <section className="cx-panel"><header className="cx-panel__head"><h2 className="cx-panel__title">{t('rebalance_title')}</h2></header><div className="cx-panel__body u-stack"><p className="u-ink-2">{t('rebalance_hint')}</p><div className="review-fields"><label>{t('rebalance_budget')}<NumberField aria-describedby="input-help" className="cx-input" data-private min="0" step="0.01" value={cash} onValue={setCashOverride} /></label><label>{t('rebalance_fee')}<NumberField aria-describedby="input-help" className="cx-input" data-private min="0" step="0.01" value={fee} onValue={setFee} /></label></div><details><summary>{t('rebalance_trades')}</summary><div className="u-stack">{holdings.map(h => <label key={holdingKey(h)}>{h.name} · {t('rebalance_quantity')}<NumberField aria-describedby="input-help" className="cx-input" data-private aria-label={h.name + ' · ' + t('rebalance_quantity')} min={-h.qty} step="any" placeholder="0" value={deltas[holdingKey(h)] ?? ''} onValue={value => setDeltas(old => ({ ...old, [holdingKey(h)]: value }))} /></label>)}</div></details><dl className="analysis-stats">{[['rebalance_cash', result.cash], ['transactions_fees', result.fees], ['rebalance_value', result.value]].map(([label, value]) => <div key={label}><dt>{t(label)}</dt><dd data-private>{Number.isFinite(value) ? fmt(value) : '—'}</dd></div>)}</dl>{!result.valid && <p role="alert">{t('rebalance_invalid')}</p>}{result.valid && !result.affordable && <p role="alert">{t('rebalance_unfunded')}</p>}<div className="u-scroll-x"><table className="cx-table"><thead><tr><th>{t('asset_alloc')}</th><th>{t('rebalance_after')}</th><th>{t('targets_target')}</th></tr></thead><tbody>{result.allocation.map(r => <tr key={r.key}><td>{t(r.key)}</td><td>{fmtPercent(r.pct, 2)}</td><td>{targets ? fmtPercent(targets[r.key], 2) : '—'}</td></tr>)}</tbody></table></div><Button variant="secondary" onPress={() => { setDeltas({}); setCashOverride(null); setFee(0); }}>{t('rebalance_reset')}</Button></div></section>;
}
