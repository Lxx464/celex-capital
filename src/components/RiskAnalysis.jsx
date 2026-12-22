import { fmtNum, fmtPercent } from '../lib/numfmt';
import { useState } from 'react';
import { Button } from '@heroui/react';
import { useLang } from '../context/LangCtx';
import { useFmt } from '../context/CurrencyCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { useWorkspaceState } from '../hooks/useWorkspaceState';
import { concentration } from '../lib/analysis';
import { splitCSV, validateImportFile } from '../lib/csv';
import { validDate } from '../lib/journal';
import { readTextFile } from '../lib/fileText';

export default function RiskAnalysis() {
  const t = useLang(), fmt = useFmt();
  const { holdings } = usePortfolio();
  const [parts, setParts, storageError] = useWorkspaceState('constituents', [], v => Array.isArray(v));
  const [error, setError] = useState(false);
  const risk = concentration(holdings, parts);
  const load = async file => {
    if (!file) return;
    try {
      if (validateImportFile(file)) throw Error();
      const lines = (await readTextFile(file)).trim().split(/\r?\n/);
      if (lines.shift().replace(/^\uFEFF/, '') !== 'fund,isin,weight,date' || lines.length > 5000 || !lines.length) throw Error();
      const candidate = lines.map(line => { const [fund, isin, weight, date] = splitCSV(line, ','); return { fund, isin, weight: Number(weight), date }; });
      const totals = new Map(), identities = new Set();
      candidate.forEach(r => {
        const key = r.fund + ':' + r.isin;
        if (!r.fund || !r.isin || r.fund.length > 100 || r.isin.length > 20 || !validDate(r.date) || !Number.isFinite(r.weight) || r.weight <= 0 || r.weight > 100 || identities.has(key)) throw Error();
        identities.add(key); totals.set(r.fund, (totals.get(r.fund) || 0) + r.weight);
      });
      if ([...totals.values()].some(n => n > 100.001)) throw Error();
      setParts(candidate); setError(false);
    } catch { setError(true); }
  };
  return <section className="cx-panel"><header className="cx-panel__head"><h2 className="cx-panel__title">{t('risk_title')}</h2><span>{t('risk_coverage', { pct: fmtNum(risk.coverage, 1) })}</span></header><div className="cx-panel__body u-stack">
    <p>{t('risk_largest', { pct: fmtNum(risk.largest, 1) })}</p><p className="u-ink-2">{t('risk_hint')}</p>
    {storageError && <p role="alert">{t('journal_storage_error')}</p>}
    <details><summary>{t('risk_data')}</summary><p>{t('risk_schema')}</p><code className="analysis-code">fund,isin,weight,date<br />IE00B4L5Y983,US0378331005,4.2,2026-01-02</code><label>{t('risk_import')}<input className="cx-input" type="file" accept=".csv" onChange={e => { load(e.target.files[0]); e.target.value = ''; }} /></label>{!!parts.length && <><p>{t('risk_dates')}: {[...new Set(parts.map(r => r.date))].join(', ')}</p><Button variant="secondary" onPress={() => setParts([])}>{t('risk_reset')}</Button></>}{error && <p role="alert">{t('risk_invalid')}</p>}</details>
    <div className="u-scroll-x"><table className="cx-table"><thead><tr><th>{t('col_pos')}</th><th>{t('risk_sources')}</th><th>{t('weight')}</th><th>{t('col_value')}</th></tr></thead><tbody>{risk.rows.map(r => <tr key={r.key}><td>{r.key}</td><td>{r.sources.join(' · ')}</td><td>{fmtPercent(r.pct, 2)}</td><td data-private>{fmt(r.value)}</td></tr>)}</tbody></table></div>
  </div></section>;
}
