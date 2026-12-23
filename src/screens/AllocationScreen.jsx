import { fmtPercent } from '../lib/numfmt';
import { useState, useMemo } from 'react';
import { PieChart, RefreshCw, X } from 'lucide-react';
import { useLang } from '../context/LangCtx';
import { useFmt } from '../context/CurrencyCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { useInsights, toSegments } from '../hooks/useInsights';
import { classifyAsset, CLASS_COLORS } from '../lib/assetClass';
import { safe, fmtLabel } from '../lib/utils';
import Donut from '../ui/Donut';
import EmptyState from '../ui/EmptyState';
import BarList from '../ui/BarList';
import AppleSpinner from '../ui/AppleSpinner';
import AllocationTargets from '../components/AllocationTargets';
import RiskAnalysis from '../components/RiskAnalysis';
import RebalancePreview from '../components/RebalancePreview';
import { useWorkspaceState } from '../hooks/useWorkspaceState';
import '../styles/06-screens/allocation.css';

export default function AllocationScreen() {
  const t = useLang();
  const fmt = useFmt();
  const { holdings, metrics } = usePortfolio();
  const { sectors, regions, enriched, loading, refresh } = useInsights(holdings);
  const [drill, setDrill] = useWorkspaceState('allocation.drill', null, value => value === null || (value && ['class', 'sector', 'region'].includes(value.type) && typeof value.key === 'string' && value.key.length <= 100));
  const [hoverClass, setHoverClass] = useState(null);   // donut ↔ legend

  const label = key => fmtLabel(key, t);

  const classSegments = useMemo(() => {
    const map = {};
    (holdings || []).forEach(h => {
      const cls = classifyAsset(h);
      map[cls] = (map[cls] || 0) + safe(h.value);
    });
    return toSegments(map, k => t(k), { colors: CLASS_COLORS });
  }, [holdings, t]);

  const sectorSegments = useMemo(() => toSegments(sectors, label), [sectors, t]);
  const regionSegments = useMemo(() => toSegments(regions, label), [regions, t]);

  const drilldown = useMemo(() => {
    if (!drill) return null;
    const { type, key } = drill;
    const topSectors = new Set(sectorSegments.filter(s => s.key !== '__other__').map(s => s.key));
    const topRegions = new Set(regionSegments.filter(s => s.key !== '__other__').map(s => s.key));

    const list = type === 'class'
      ? enriched.filter(h => classifyAsset(h) === key)
      : type === 'sector'
        ? (key === '__other__'
            ? enriched.filter(h => h.sector && !topSectors.has(h.sector))
            : enriched.filter(h => h.sector === key))
        : (key === '__other__'
            ? enriched.filter(h => h.regionBreakdown && Object.entries(h.regionBreakdown).some(([reg, pct]) => pct > 0 && !topRegions.has(reg)))
            : enriched.filter(h => h.regionBreakdown && h.regionBreakdown[key] > 0));

    const rows = list.map(h => {
      let value = safe(h.value);
      if (type === 'region') {
        if (key === '__other__') {
          const otherPct = Object.entries(h.regionBreakdown || {}).reduce((s, [reg, pct]) => topRegions.has(reg) ? s : s + pct, 0);
          value *= otherPct;
        } else {
          value *= (h.regionBreakdown?.[key] || 0);
        }
      }
      return { h, value };
    }).filter(r => r.value > 0).sort((a, b) => b.value - a.value);

    const total = rows.reduce((s, r) => s + r.value, 0) || 1;
    return { rows, total, type, key };
  }, [drill, enriched, sectorSegments, regionSegments]);

  const select = (type) => (key) => setDrill(key ? { type, key } : null);
  const selectedFor = type => (drill && drill.type === type ? drill.key : null);

  return (
    <>
      <section className="cx-panel">
        <header className="cx-panel__head">
          <h2 className="cx-panel__title">{t('asset_alloc')}</h2>
        </header>
        <div className="cx-panel__body s-alloc__classes">
          <Donut
            segments={classSegments}
            size={168}
            centerLabel={t('alloc_lbl')}
            centerValue={fmt(metrics.totalValue)}
            formatValue={fmt}
            onSelect={select('class')}
            selectedKey={selectedFor('class')}
            hoverKey={hoverClass}
            onHover={setHoverClass}
          />
          <ul className="chart-legend chart-legend--rows s-alloc__legend" onMouseLeave={() => setHoverClass(null)}>
            {classSegments.map(seg => (
              <li
                key={seg.key}
                className={`chart-legend__item chart-legend__item--link${hoverClass === seg.key ? ' is-hover' : ''}${hoverClass && hoverClass !== seg.key ? ' is-dim' : ''}`}
                onMouseEnter={() => setHoverClass(seg.key)}
                onClick={() => select('class')(selectedFor('class') === seg.key ? null : seg.key)}
              >
                <span className="chart-legend__name"><span className="chart-legend__swatch" style={{ background: seg.color }} />{seg.label}</span>
                <span className="chart-legend__value chart-legend__share">{fmtPercent(seg.pct, 1)}</span>
                <span className="chart-legend__value" data-private>{fmt(seg.val)}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <AllocationTargets />
      <details className="workspace-details advanced-tools"><summary>{t('advanced_allocation')}</summary><div className="u-stack"><p className="workspace-note">{t('advanced_allocation_hint')}</p>
      <RebalancePreview />
      <RiskAnalysis />
      </div></details>
      <div className="u-grid-2">
        <section className="cx-panel">
          <header className="cx-panel__head">
            <h2 className="cx-panel__title">{t('sectors')}</h2>
            {loading && <AppleSpinner size={14} />}
          </header>
          <div className="cx-panel__body cx-panel__body--flush s-alloc__bars">
            {sectorSegments.length
              ? <BarList segments={sectorSegments} onSelect={select('sector')} selectedKey={selectedFor('sector')} formatValue={fmt} />
              : <EmptyState compact icon={PieChart} title={t('empty_alloc_title')} hint={t('empty_alloc_hint')} actionLabel={t('empty_action_refresh')} onAction={refresh} />}
          </div>
        </section>

        <section className="cx-panel">
          <header className="cx-panel__head">
            <h2 className="cx-panel__title">{t('regions')}</h2>
          </header>
          <div className="cx-panel__body cx-panel__body--flush s-alloc__bars">
            {regionSegments.length
              ? <BarList segments={regionSegments} onSelect={select('region')} selectedKey={selectedFor('region')} formatValue={fmt} />
              : <EmptyState compact icon={PieChart} title={t('empty_alloc_title')} hint={t('empty_alloc_hint')} actionLabel={t('empty_action_refresh')} onAction={refresh} />}
          </div>
        </section>
      </div>

      {drilldown && (
        <section className="cx-panel">
          <header className="cx-panel__head">
            <h2 className="cx-panel__title">
              {t(drilldown.type === 'sector' ? 'sectors' : drilldown.type === 'region' ? 'regions' : 'asset_alloc')}
              {' / '}
              {label(drilldown.key)}
            </h2>
            <button className="cx-btn cx-btn--ghost" onClick={() => setDrill(null)}>
              <X size={12} strokeWidth={2} /> {t('close')}
            </button>
          </header>
          <div className="cx-panel__body cx-panel__body--flush u-scroll-x" role="region" aria-label={`${t(drilldown.type === 'sector' ? 'sectors' : drilldown.type === 'region' ? 'regions' : 'asset_alloc')} / ${label(drilldown.key)}`} tabIndex={0}>
            <table className="cx-table">
              <thead>
                <tr>
                  <th>{t('col_pos')}</th>
                  <th className="is-num">{t('col_value')}</th>
                  <th className="is-num">{t('alloc_lbl')}</th>
                </tr>
              </thead>
              <tbody>
                {drilldown.rows.map(({ h, value }) => (
                  <tr key={h.isin || h.name}>
                    <td>
                      <span className="cx-table__primary">{h.name}</span>
                      <span className="cx-table__sub">{h.isin || ''}</span>
                    </td>
                    <td className="is-num num" data-private>{fmt(value)}</td>
                    <td className="is-num num cx-table__primary">{fmtPercent((value / drilldown.total) * 100, 1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <div className="s-alloc__foot">
        <span className="u-ink-3">{t('sec_note')}</span>
        <button className="cx-btn cx-btn--ghost" onClick={refresh}>
          <RefreshCw size={12} strokeWidth={2} /> {t('reload_sec')}
        </button>
      </div>
    </>
  );
}
