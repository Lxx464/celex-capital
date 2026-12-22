import { fmtNum, fmtPercent } from '../lib/numfmt';
import { useState, useEffect } from 'react';
import { Button } from '@heroui/react';
import { usePortfolio } from '../context/PortfolioCtx';
import { useLang } from '../context/LangCtx';
import { useFmt } from '../context/CurrencyCtx';
import { useWorkspaceState } from '../hooks/useWorkspaceState';
import { ASSET_CLASSES, validTargets, targetAllocation } from '../lib/allocationTargets';
import { classifyAsset } from '../lib/assetClass';
import { signed } from '../lib/portfolio';
import { NumberField } from '../ui/NumberInput';

const DEFAULT = { asset_stock: 50, asset_etf: 40, asset_crypto: 10 };
export default function AllocationTargets() {
  const t = useLang(), fmt = useFmt();
  const { holdings } = usePortfolio();
  const [targets, setTargets] = useWorkspaceState('allocation.targets', null, value => value === null || validTargets(value));
  const [draft, setDraft] = useState(() => targets || DEFAULT);
  useEffect(() => { setDraft(targets || DEFAULT); }, [targets]);
  const total = ASSET_CLASSES.reduce((sum, key) => sum + (Number(draft[key]) || 0), 0);
  const valid = validTargets(draft);
  const rows = targetAllocation(holdings || [], targets || DEFAULT, classifyAsset);
  return <section className="cx-panel s-targets" aria-labelledby="targets-title">
    <header className="cx-panel__head"><h2 className="cx-panel__title" id="targets-title">{t('targets_title')}</h2><span className="cx-tag">{t(targets ? 'targets_active' : 'targets_inactive')}</span></header>
    <div className="cx-panel__body u-stack">
      <p className="workspace-note">{t(targets ? 'targets_note' : 'targets_inactive_note')}</p>
      <form className="targets-form" onSubmit={e => { e.preventDefault(); if (valid) setTargets({ ...draft }); }}>
        <div className="targets-form__fields">{ASSET_CLASSES.map(key => <label key={key}>{t(key)}<div className="targets-form__input"><NumberField aria-describedby="input-help" className="cx-input" min="0" max="100" step="0.1" value={draft[key]} onValue={value => setDraft(d => ({ ...d, [key]: value === '' ? '' : Number(value) }))} required /><span>%</span></div></label>)}</div>
        <div className="workspace-toolbar"><span className={valid ? 'workspace-note' : 'workspace-error'} role="status">{t('targets_sum')}: {fmtPercent(total, 1)} · {t('targets_require_100')}</span><div className="u-row"><Button type="submit" className="cx-btn" isDisabled={!valid}>{t('targets_save')}</Button><Button className="cx-btn cx-btn--ghost" isDisabled={!targets} onPress={() => setTargets(null)}>{t('targets_reset')}</Button></div></div>
      </form>
    </div>
    {targets && <div className="u-scroll-x"><table className="cx-table"><thead><tr><th>{t('asset_alloc')}</th><th className="is-num">{t('targets_actual')}</th><th className="is-num">{t('targets_target')}</th><th className="is-num">{t('targets_deviation')}</th><th className="is-num">{t('targets_adjustment')}</th></tr></thead><tbody>{rows.map(row => <tr key={row.key}><td>{t(row.key)}</td><td className="is-num num">{fmtPercent(row.actual, 1)}</td><td className="is-num num">{fmtPercent(row.target, 1)}</td><td className={`is-num num${Math.abs(row.delta) > 5 ? ' targets-warning' : ''}`}>{signed(row.delta, v => fmtNum(v, 1))} {t('targets_pp')}</td><td className="is-num num" data-private>{signed(row.adjustment, fmt)}</td></tr>)}</tbody></table></div>}
  </section>;
}
