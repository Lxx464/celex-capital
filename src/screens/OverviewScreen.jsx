import { fmtPercent } from '../lib/numfmt';
import { useMemo, useContext, useState } from 'react';
import { ArrowRight, Share2 } from 'lucide-react';
import { useLang, LangCtx } from '../context/LangCtx';
import { useFmt } from '../context/CurrencyCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { classifyAsset } from '../lib/assetClass';
import { toSegments } from '../hooks/useInsights';
import { sortHoldings, dirClass, signed, signedPct, weightOf } from '../lib/portfolio';
import { safe } from '../lib/utils';
import PerformanceChart from '../components/PerformanceChart';
import LocalNotices from '../components/LocalNotices';
import VisitDigest from '../components/VisitDigest';
import Donut from '../ui/Donut';
import TweenNum from '../ui/TweenNum';
import { DeltaTag } from '../shell/KpiBar';
import { useTween, useChangeFlash, useRelativeTime, flashClass } from '../lib/motion';
import ShareCardModal from '../overlays/ShareCardModal';

const LOCALE = { de: 'de-DE', en: 'en-GB', zh: 'zh-CN' };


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
  const [shareOpen, setShareOpen] = useState(false);
  // The hero shows the real figure at once (no count-up from zero): the
  // value is what the user came for, so it must not arrive late.
  const netWorth = useTween(metrics.totalValue, 240);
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
      <header className="s-overview__greet cx-reveal" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h2 className="s-overview__hello">{greeting}</h2>
          <p className="s-overview__date">
            <span>{today}</span>
            {syncedAt && !isDemo && <span className="s-overview__sync">{t('last_sync')} {syncedAt}</span>}
          </p>
        </div>
        <button
          type="button"
          className="cx-btn cx-btn--ghost"
          onClick={() => setShareOpen(true)}
          title={t('share_card')}
        >
          <Share2 size={13} strokeWidth={2} />
          {t('share_card')}
        </button>
      </header>

      <section className="cx-panel s-overview__hero cx-reveal">
        <div className="s-overview__hero-main">
          <span className="s-overview__eyebrow">
            {t('ux_value')}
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

      <LocalNotices />
      <VisitDigest />
      <div className="u-grid-2 cx-reveal">
        <section className="cx-panel">
          <header className="cx-panel__head">
            <h2 className="cx-panel__title">{t('top_positions')}</h2>
            <button className="cx-btn cx-btn--ghost" onClick={() => onNavigate('positions')}>
              {t('show_all')} <ArrowRight size={12} strokeWidth={2} />
            </button>
          </header>
          <div className="cx-panel__body cx-panel__body--flush u-scroll-x" role="region" aria-label={t('top_positions')} tabIndex={0}>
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
                    <td className="is-num num u-ink-3">{fmtPercent(weightOf(h, metrics.totalValue), 1)}</td>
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
                  title={`${seg.label} ${fmtPercent(seg.pct, 1)}`}
                />
              ))}
            </div>
            <ul className="chart-legend s-overview__legend">
              {classSegments.map(seg => (
                <li key={seg.key} className="chart-legend__item">
                  <span className="chart-legend__swatch" style={{ background: seg.color }} />
                  {seg.label}
                  <span className="chart-legend__value">{fmtPercent(seg.pct, 1)}</span>
                  <span className="chart-legend__value" data-private>{fmt(seg.val)}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
      <ShareCardModal open={shareOpen} onClose={() => setShareOpen(false)} />
    </>
  );
}
