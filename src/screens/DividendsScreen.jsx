import { fmtPercent } from '../lib/numfmt';
import { Coins } from 'lucide-react';
import { useState, useMemo } from 'react';
import { useLang } from '../context/LangCtx';
import { useFmt, useMoneyMarks } from '../context/CurrencyCtx';
import { ChartScale, ChartGrid } from '../ui/ChartAxis';
import { usePortfolio } from '../context/PortfolioCtx';
import { useDividends } from '../hooks/useDividends';
import { usePrivacy } from '../context/PrivacyCtx';
import { safe } from '../lib/utils';

import EmptyState from '../ui/EmptyState';
import DataState from '../components/DataState';
import { useWorkspaceState } from '../hooks/useWorkspaceState';
import SkeletonPanel from '../ui/Skeleton';
import DividendTaxSummary, { dividendRecords } from '../components/DividendTaxSummary';
import { validTransactions } from '../lib/analysis';
import '../styles/06-screens/dividends.css';

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

const SEQ = ['var(--seq-0)', 'var(--seq-1)', 'var(--seq-2)', 'var(--seq-3)', 'var(--seq-4)'];

function seqStep(value, max) {
  if (!value) return SEQ[0];
  const idx = Math.min(SEQ.length - 1, Math.max(1, Math.ceil((value / max) * (SEQ.length - 1))));
  return SEQ[idx];
}

export default function DividendsScreen({ onOpenGuide }) {
  const t = useLang();
  const fmt = useFmt();
  const moneyMarks = useMoneyMarks();
  const { holdings, refresh, journal } = usePortfolio();
  const { isPrivacyMode } = usePrivacy();
  const { divData, loading, failed, totalAnnual, avgYield, monthlyDist, monthlyDetails, nextPayout } = useDividends(holdings);
  const since = new Date(); since.setUTCFullYear(since.getUTCFullYear() - 1);
  const today = new Date().toISOString().slice(0, 10);
  // The same records as the yearly table below, so both name the same money.
  const [transactions] = useWorkspaceState('transactions', [], validTransactions);
  const recorded = dividendRecords(transactions, journal.events.filter(e => e.type !== 'dividend_reinvested'))
    .filter(r => r.date >= since.toISOString().slice(0, 10) && r.date <= today).reduce((sum, r) => sum + r.net, 0);
  const payouts = <aside className="payout-summary"><dl className="analysis-stats"><div><dt>{t('expected_payouts')}</dt><dd data-private>{divData.length ? fmt(totalAnnual) : '—'}</dd></div><div><dt>{t('recorded_payouts')} · {t('last_12_months')}</dt><dd data-private>{fmt(recorded)}</dd></div></dl><p className="workspace-note">{t('payout_basis')}</p></aside>;

  const [activeMonth, setActiveMonth] = useWorkspaceState('dividends.month', null, v => v === null || (Number.isInteger(v) && v >= 0 && v < 12));
  const [hoverMonth, setHoverMonth] = useState(null);   // bars ↔ calendar
  // Hooks stay above the early returns below: React needs the same hook
  // order on every render (loading → data used to add one and crash).
  const activeDetails = activeMonth !== null ? ((monthlyDetails || [])[activeMonth] || []) : [];
  const displayedDivData = useMemo(() => {
    if (activeMonth === null) return divData;
    const names = new Set(activeDetails.map(d => d.name));
    return divData.filter(d => names.has(d.name));
  }, [divData, activeMonth, activeDetails]);

  const monthState = i => `${activeMonth === i ? ' is-active' : ''}${hoverMonth === i ? ' is-hover' : ''}`;

  if (loading && !divData.length) return <>{payouts}<SkeletonPanel variant="chart" label={`${t('nav_dividends')}: ${t('data_loading')}`} /></>;
  if (!divData.length) {
    return (
      <>{payouts}<DataState failed={failed} empty={!failed} label={t('nav_dividends')} /><EmptyState
        icon={Coins}
        title={t('empty_div_title')}
        hint={t(failed ? 'data_retry' : 'empty_div_hint')}
        actionLabel={t('empty_action_refresh')}
        onAction={refresh}
        secondaryLabel={onOpenGuide ? t('guide_title') : undefined}
        onSecondary={onOpenGuide ? () => onOpenGuide() : undefined}
      /><DividendTaxSummary /></>
    );
  }

  const max = Math.max(...monthlyDist, 1);
  const marks = moneyMarks(0, max, 3).map(m => ({ label: m.label, at: 100 - m.value / max * 100 }));

  return (
    <>
      {payouts}
      <DataState loading={loading} failed={failed} label={t('nav_dividends')} />
      <section className="cx-panel">
        <div className="s-div__kpis">
          <div className="s-div__kpi">
            <span className="kpibar__label">{t('annual_dividends')}</span>
            <span className="kpibar__value" data-private>{fmt(totalAnnual)}</span>
          </div>
          <div className="s-div__kpi">
            <span className="kpibar__label">{t('avg_yield')}</span>
            <span className="kpibar__value">{fmtPercent(avgYield, 2)}</span>
          </div>
          <div className="s-div__kpi">
            <span className="kpibar__label">{t('next_payout')}</span>
            <span className="kpibar__value">
              {nextPayout
                ? <>{t('month_' + MONTHS[nextPayout.month])} <span data-private>{fmt(nextPayout.amount)}</span></>
                : '—'}
            </span>
          </div>
        </div>
      </section>

      <div className="u-grid-2">
        <section className="cx-panel s-div__distribution">
          <header className="cx-panel__head">
            <h2 className="cx-panel__title">{t('div_monthly_distribution')}</h2>
          </header>
          <div className="cx-panel__body">
            <div className="s-div__chart">
            <ChartScale marks={marks} />
            <div className="s-div__plot">
            <ChartGrid marks={marks} />
            <div className="s-div__bars" onMouseLeave={() => setHoverMonth(null)}>
              {monthlyDist.map((v, i) => (
                <button
                  type="button"
                  aria-pressed={activeMonth === i}
                  aria-label={isPrivacyMode ? t('month_' + MONTHS[i]) : `${t('month_' + MONTHS[i])}: ${v > 0 ? fmt(v) : '—'}`}
                  key={i}
                  className={`s-div__bar-col${v > 0 ? '' : ' is-empty'}${monthState(i)}`}
                  title={isPrivacyMode ? `${t('month_' + MONTHS[i])}: ••••` : `${t('month_' + MONTHS[i])}: ${v > 0 ? fmt(v) : '—'}`}
                  onClick={() => setActiveMonth(m => m === i ? null : i)}
                  onMouseEnter={() => setHoverMonth(i)}
                  onFocus={() => setHoverMonth(i)}
                  onBlur={() => setHoverMonth(null)}
                  style={{ cursor: 'pointer' }}
                >
                  {hoverMonth === i && (
                    <span className={`s-div__tip${i >= 8 ? ' s-div__tip--left' : ''}`} role="tooltip">
                      <span className="s-div__tip-month">{t('month_' + MONTHS[i])}</span>
                      <span className="s-div__tip-val num" data-private>{v > 0 ? fmt(v) : '—'}</span>
                    </span>
                  )}
                  <span className="s-div__bar-track">
                    <span className="s-div__bar-fill" style={{ height: `${(v / max) * 100}%` }} />
                  </span>
                  <span className="s-div__bar-label">{t('month_' + MONTHS[i]).slice(0, 3)}</span>
                </button>
              ))}
            </div>
            </div>
            </div>
          </div>
        </section>

        <section className="cx-panel">
          <header className="cx-panel__head">
            <h2 className="cx-panel__title">{t('heatmap_title')}</h2>
          </header>
          <div className="cx-panel__body">
            <div className="s-div__heatmap" onMouseLeave={() => setHoverMonth(null)}>
              {monthlyDist.map((v, i) => (
                <button
                  type="button"
                  aria-pressed={activeMonth === i}
                  aria-label={t('month_' + MONTHS[i])}
                  key={i}
                  className={`s-div__cell${v > 0 ? '' : ' is-empty'}${monthState(i)}`}
                  onClick={() => setActiveMonth(m => m === i ? null : i)}
                  onMouseEnter={() => setHoverMonth(i)}
                  style={{ cursor: 'pointer' }}
                >
                  <span className="s-div__cell-month">{t('month_' + MONTHS[i]).slice(0, 3)}</span>
                  <span className="s-div__cell-value num" data-private>{v > 0 ? fmt(v) : '—'}</span>
                  <span className="s-div__cell-track">
                    <span
                      className="s-div__cell-fill"
                      style={{ width: `${(v / max) * 100}%`, background: seqStep(v, max) }}
                    />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>

      {activeMonth !== null && (
        <section className="cx-panel" style={{ marginTop: '16px' }}>
          <header className="cx-panel__head">
            <h3 className="cx-panel__title">
              {t('month_' + MONTHS[activeMonth])} · <span data-private>{fmt(monthlyDist[activeMonth])}</span> ({activeDetails.length})
            </h3>
            <button className="cx-btn" onClick={() => setActiveMonth(null)}>
              {t('alloc_clear_filter')}
            </button>
          </header>
          <div className="cx-panel__body">
            {activeDetails.length > 0 ? (
              <div className="u-stack" style={{ gap: '8px' }}>
                {activeDetails.map((item, idx) => (
                  <div key={idx} className="u-row" style={{ justifyContent: 'space-between', padding: '6px 12px', background: 'var(--bg-sunken)', borderRadius: 'var(--r-sm)' }}>
                    <span>{item.name}</span>
                    <span className="num" data-private style={{ fontWeight: 'var(--fw-bold)' }}>{fmt(item.amount)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <span className="u-ink-3">{t('no_div_payout')}</span>
            )}
          </div>
        </section>
      )}

      <section className="cx-panel">
        <header className="cx-panel__head">
          <div className="u-row" style={{ gap: '8px', alignItems: 'center' }}>
            <h2 className="cx-panel__title">{t('nav_dividends')} · {displayedDivData.length}</h2>
            {activeMonth !== null && (
              <span className="cx-tag cx-tag--signal">
                {t('month_' + MONTHS[activeMonth])}
              </span>
            )}
          </div>
          {activeMonth !== null && (
            <button className="cx-btn" onClick={() => setActiveMonth(null)}>
              {t('alloc_clear_filter')}
            </button>
          )}
        </header>
        <div className="cx-panel__body cx-panel__body--flush u-scroll-x" role="region" aria-label={t('nav_dividends')} tabIndex={0}>
          <table className="cx-table">
            <thead>
              <tr>
                <th>{t('col_pos')}</th>
                <th className="is-num">{t('col_freq')}</th>
                <th className="is-num">{t('yield_lbl')}</th>
                <th className="is-num">{t('div_annual_per_share')}</th>
                <th className="is-num">{t(activeMonth === null ? 'div_amount_annual' : 'div_amount_monthly')}</th>
              </tr>
            </thead>
            <tbody>
              {displayedDivData.map(d => (
                <tr key={d.isin || d.name}>
                  <td>
                    <span className="cx-table__primary">{d.name}</span>
                    <span className="cx-table__sub">{d.isin || d.sym || ''}</span>
                  </td>
                  <td className="is-num">{t(d.freq)}</td>
                  <td className="is-num num">{fmtPercent(safe(d.divYield) * 100, 2)}</td>
                  <td className="is-num num" data-private>{fmt(safe(d.annualDiv))}</td>
                  <td className="is-num num cx-table__primary" data-private>{fmt(activeMonth === null ? safe(d.annualTotal) : activeDetails.filter(item => item.name === d.name).reduce((sum, item) => sum + item.amount, 0))}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={4}>{t('total_row')}</td>
                <td className="is-num num" data-private>{fmt(activeMonth === null ? totalAnnual : monthlyDist[activeMonth])}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
      <DividendTaxSummary />
    </>
  );
}
