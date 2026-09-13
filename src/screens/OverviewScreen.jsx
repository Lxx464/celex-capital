import { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { useLang } from '../context/LangCtx';
import { useFmt } from '../context/CurrencyCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { classifyAsset } from '../lib/assetClass';
import { toSegments } from '../lib/useInsights';
import { sortHoldings, dirClass, signedPct, weightOf } from '../lib/portfolio';
import { safe } from '../lib/utils';
import PerformanceChart from '../components/PerformanceChart';

export default function OverviewScreen({ onNavigate }) {
  const t = useLang();
  const fmt = useFmt();
  const { holdings, metrics } = usePortfolio();

  const top = useMemo(() => sortHoldings(holdings, 'value', 'desc').slice(0, 5), [holdings]);

  const classSegments = useMemo(() => {
    const map = {};
    (holdings || []).forEach(h => {
      const cls = classifyAsset(h);
      map[cls] = (map[cls] || 0) + safe(h.value);
    });
    return toSegments(map, k => t(k));
  }, [holdings, t]);

  return (
    <>
      <section className="cx-panel">
        <header className="cx-panel__head">
          <h2 className="cx-panel__title">{t('perf_title')}</h2>
          <button className="cx-btn cx-btn--ghost" onClick={() => onNavigate('history')}>
            {t('nav_history')} <ArrowRight size={12} strokeWidth={2} />
          </button>
        </header>
        <div className="cx-panel__body">
          <PerformanceChart holdings={holdings} />
        </div>
      </section>

      <div className="u-grid-2">
        <section className="cx-panel">
          <header className="cx-panel__head">
            <h2 className="cx-panel__title">{t('top_positions')}</h2>
            <button className="cx-btn cx-btn--ghost" onClick={() => onNavigate('positions')}>
              {t('show_all')} <ArrowRight size={12} strokeWidth={2} />
            </button>
          </header>
          <div className="cx-panel__body cx-panel__body--flush u-scroll-x">
            <table className="cx-table">
              <thead>
                <tr>
                  <th>{t('col_pos')}</th>
                  <th className="is-num">{t('col_value')}</th>
                  <th className="is-num">{t('weight')}</th>
                  <th className="is-num">{t('total_return')}</th>
                </tr>
              </thead>
              <tbody>
                {top.map(h => (
                  <tr key={h.isin || h.name}>
                    <td className="cx-table__primary">{h.name}</td>
                    <td className="is-num num" data-private>{fmt(safe(h.value))}</td>
                    <td className="is-num num u-ink-3">{weightOf(h, metrics.totalValue).toFixed(1)}%</td>
                    <td className={`is-num num ${dirClass(h.gainPct)}`}>{signedPct(h.gainPct)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="cx-panel">
          <header className="cx-panel__head">
            <h2 className="cx-panel__title">{t('asset_alloc')}</h2>
            <button className="cx-btn cx-btn--ghost" onClick={() => onNavigate('allocation')}>
              {t('view_details')} <ArrowRight size={12} strokeWidth={2} />
            </button>
          </header>
          <div className="cx-panel__body u-stack">
            <div className="chart-stack">
              {classSegments.map(seg => (
                <span
                  key={seg.key}
                  className="chart-stack__seg"
                  style={{ flex: `${Math.max(seg.pct, 0.5)} 0 0`, background: seg.color }}
                  title={`${seg.label} ${seg.pct.toFixed(1)}%`}
                />
              ))}
            </div>
            <ul className="chart-legend s-overview__legend">
              {classSegments.map(seg => (
                <li key={seg.key} className="chart-legend__item">
                  <span className="chart-legend__swatch" style={{ background: seg.color }} />
                  {seg.label}
                  <span className="chart-legend__value">{seg.pct.toFixed(1)}%</span>
                  <span className="chart-legend__value" data-private>{fmt(seg.val)}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </>
  );
}
