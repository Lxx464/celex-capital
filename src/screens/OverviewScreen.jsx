import { useMemo, useContext, useEffect, useState, lazy, Suspense } from 'react';
import { ArrowRight, Sparkles, Layers } from 'lucide-react';
import { useLang, LangCtx } from '../context/LangCtx';
import { useFmt } from '../context/CurrencyCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { classifyAsset } from '../lib/assetClass';
import { toSegments } from '../hooks/useInsights';
import { sortHoldings, dirClass, signed, signedPct, weightOf } from '../lib/portfolio';
import { safe } from '../lib/utils';
import PerformanceChart from '../components/PerformanceChart';
import Donut from '../ui/Donut';
import TweenNum from '../ui/TweenNum';
import { DeltaTag } from '../shell/KpiBar';
import { useTween, useChangeFlash, useRelativeTime, flashClass } from '../lib/motion';

const DemoUniverse = lazy(() => import('../components/DemoUniverse'));

const LOCALE = { de: 'de-DE', en: 'en-GB', zh: 'zh-CN' };

let revealedKey = null;   // which portfolio the hero has already counted up for

function greetingKey(hour) {
  if (hour < 5) return 'greet_night';
  if (hour < 12) return 'greet_morning';
  if (hour < 18) return 'greet_day';
  if (hour < 23) return 'greet_evening';
  return 'greet_night';
}

export default function OverviewScreen({ onNavigate }) {
  const t = useLang();
  const lang = useContext(LangCtx);
  const fmt = useFmt();
  const { holdings, metrics, status, syncedAt, isDemo, updatedTimestamp } = usePortfolio();
  const [demoTab, setDemoTab] = useState('3d');

  // The hero numeral counts up from zero the first time a portfolio
  // appears (import or demo) and ticks on every later price update.
  // Switching screens and back must not replay the count-up, so the
  // reveal is remembered per portfolio for the life of the page.
  const revealKey = isDemo ? 'demo' : (syncedAt || 'own');
  const fromZero = revealedKey !== revealKey;
  useEffect(() => { revealedKey = revealKey; }, [revealKey]);
  const netWorth = useTween(metrics.totalValue, 720, { fromZero });
  const netDir = useChangeFlash(metrics.totalValue);
  const ago = useRelativeTime(updatedTimestamp);

  const today = useMemo(() => new Date().toLocaleDateString(LOCALE[lang] || 'de-DE', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  }), [lang]);
  const greeting = t(greetingKey(new Date().getHours()));

  const top = useMemo(() => sortHoldings(holdings, 'value', 'desc').slice(0, 5), [holdings]);

  const classSegments = useMemo(() => {
    const map = {};
    (holdings || []).forEach(h => {
      const cls = classifyAsset(h);
      map[cls] = (map[cls] || 0) + safe(h.value);
    });
    return toSegments(map, k => t(k));
  }, [holdings, t]);

  const donutSegments = classSegments.length <= 4 ? classSegments : null;

  return (
    <>
      <header className="s-overview__greet cx-reveal">
        <div>
          <h2 className="s-overview__hello">{greeting}</h2>
          <p className="s-overview__date">
            <span>{today}</span>
            {syncedAt && !isDemo && <span className="s-overview__sync">{t('last_sync')} {syncedAt}</span>}
          </p>
        </div>
      </header>

      {isDemo && (
        <div className="cx-demo-switcher cx-reveal">
          <div className="cx-demo-switcher__info">
            <span className="cx-demo-switcher__title">
              <Sparkles size={14} style={{ color: 'var(--signal)' }} />
              <span>{t('demo_universe_title')}</span>
            </span>
            <span className="cx-badge cx-badge--warn">{t('demo_banner')}</span>
          </div>
          <div className="cx-demo-switcher__tabs" role="tablist">
            <button
              className={`cx-demo-switcher__tab${demoTab === '3d' ? ' is-active' : ''}`}
              onClick={() => setDemoTab('3d')}
              aria-selected={demoTab === '3d'}
            >
              <Sparkles size={12} strokeWidth={2} />
              <span>{t('demo_view_3d')}</span>
            </button>
            <button
              className={`cx-demo-switcher__tab${demoTab === 'classic' ? ' is-active' : ''}`}
              onClick={() => setDemoTab('classic')}
              aria-selected={demoTab === 'classic'}
            >
              <Layers size={12} strokeWidth={2} />
              <span>{t('demo_view_classic')}</span>
            </button>
          </div>
        </div>
      )}

      {isDemo && demoTab === '3d' ? (
        <Suspense fallback={<div className="cx-panel" style={{ height: 480, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span className="cx-spinner" /></div>}>
          <DemoUniverse
            holdings={holdings}
            metrics={metrics}
            onNavigate={onNavigate}
          />
        </Suspense>
      ) : (
        <section className="cx-panel s-overview__hero cx-reveal">
          <div className="s-overview__hero-main">
            <span className="s-overview__eyebrow">
              {t('net_worth_lbl')}
              {status === 'ok' && (
                <span className="s-overview__live">
                  <span className="s-overview__live-dot" />{t('live_lbl')}
                  {ago && <span className="s-overview__ago">{ago}</span>}
                </span>
              )}
            </span>
            <span className={`s-overview__numeral num${flashClass(netDir)}`} data-private>{fmt(netWorth)}</span>
            <div className="s-overview__deltas">
              <span className="s-overview__delta">
                <span className={`num ${dirClass(metrics.dayChangeEur)}`} data-private><TweenNum value={metrics.dayChangeEur} render={v => signed(v, fmt)} /></span>
                <DeltaTag value={metrics.dayChangePct} />
                <span className="s-overview__delta-lbl">{t('today_lbl')}</span>
              </span>
              <span className="s-overview__delta">
                <span className={`num ${dirClass(metrics.totalGainEur)}`} data-private><TweenNum value={metrics.totalGainEur} render={v => signed(v, fmt)} /></span>
                <DeltaTag value={metrics.totalGainPct} />
                <span className="s-overview__delta-lbl">{t('since_cost')}</span>
              </span>
            </div>
          </div>
          {donutSegments && donutSegments.length > 0 && (
            <div className="s-overview__hero-side">
              <Donut
                segments={donutSegments}
                size={128}
                thickness={12}
                centerLabel={t('positions_lbl')}
                centerValue={metrics.count}
                formatValue={fmt}
              />
            </div>
          )}
        </section>
      )}

      <section className="cx-panel cx-reveal">
        <header className="cx-panel__head">
          <h2 className="cx-panel__title">{t('perf_title')}</h2>
          <button className="cx-btn cx-btn--ghost" onClick={() => onNavigate('history')}>
            {t('nav_history')} <ArrowRight size={12} strokeWidth={2} />
          </button>
        </header>
        <div className="cx-panel__body">
          <PerformanceChart holdings={holdings} embedded />
        </div>
      </section>

      <div className="u-grid-2 cx-reveal">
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
                  <th>{t('col_pos_short')}</th>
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
