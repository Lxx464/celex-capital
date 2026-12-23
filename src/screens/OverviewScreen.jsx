import { fmtPercent } from '../lib/numfmt';
import { useMemo, useContext, useState } from 'react';
import { ArrowRight, Share2 } from 'lucide-react';
import { useLang, LangCtx } from '../context/LangCtx';
import { useFmt } from '../context/CurrencyCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { classifyAsset, CLASS_COLORS } from '../lib/assetClass';
import { toSegments } from '../hooks/useInsights';
import { sortHoldings, dirClass, hasCost, signed, signedPct, weightOf } from '../lib/portfolio';
import { safe } from '../lib/utils';
import PerformanceChart from '../components/PerformanceChart';
import BackupReminder from '../components/BackupReminder';
import LocalNotices from '../components/LocalNotices';
import VisitDigest from '../components/VisitDigest';
import Donut from '../ui/Donut';
import TweenNum from '../ui/TweenNum';
import { DeltaTag } from '../shell/KpiBar';
import { useChangeFlash, flashClass } from '../lib/motion';
import ShareCardModal from '../overlays/ShareCardModal';

const LOCALE = { de: 'de-DE', en: 'en-GB', zh: 'zh-CN' };


function greetingKey(hour) {
  if (hour < 5) return 'greet_night';
  if (hour < 12) return 'greet_morning';
  if (hour < 18) return 'greet_day';
  if (hour < 23) return 'greet_evening';
  return 'greet_night';
}

/**
 * The hero figure. It shows the real value at once (no count-up from zero):
 * that is what the user came for, so it must not arrive late. On its own, so
 * a price change ticks and flashes here without rendering the whole screen,
 * chart included, again and again.
 */
function NetWorth({ value }) {
  const fmt = useFmt();
  const dir = useChangeFlash(value);
  return <span className={`s-overview__numeral num${flashClass(dir)}`} data-private><TweenNum value={value} render={fmt} duration={240} /></span>;
}

export default function OverviewScreen({ onNavigate }) {
  const t = useLang();
  const lang = useContext(LangCtx);
  const fmt = useFmt();
  const { holdings, metrics, settledStatus, syncedAt, isDemo } = usePortfolio();
  const [shareOpen, setShareOpen] = useState(false);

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
    return toSegments(map, k => t(k), { colors: CLASS_COLORS });
  }, [holdings, t]);

  const donutSegments = classSegments.length <= 4 ? classSegments : null;

  return (
    <>
      <section className="cx-panel s-overview__hero cx-reveal" aria-label={t('ux_value')}>
        <div className="s-overview__hero-main">
          <div className="s-overview__top">
            <span className="s-overview__eyebrow">
              {t('ux_value')}
              {settledStatus === 'ok' && (
                <span className="s-overview__live">
                  <span className="s-overview__live-dot" />{t('live_lbl')}
                </span>
              )}
            </span>
            <button
              type="button"
              className="cx-btn cx-btn--ghost"
              onClick={() => setShareOpen(true)}
              title={t('share_card')}
            >
              <Share2 size={13} strokeWidth={2} />
              {t('share_card')}
            </button>
          </div>
          <NetWorth value={metrics.totalValue} />
          <div className="s-overview__deltas">
            {/* Sample prices never move, so the demo has no change of the day to show. */}
            {!isDemo && (
              <span className="s-overview__delta">
                <span className={`num ${dirClass(metrics.dayChangeEur)}`} data-private><TweenNum value={metrics.dayChangeEur} render={v => signed(v, fmt)} /></span>
                <DeltaTag value={metrics.dayChangePct} />
                <span className="s-overview__delta-lbl">{t('today_lbl')}</span>
              </span>
            )}
            <span className="s-overview__delta">
              {metrics.missingCost && !metrics.totalCost ? <span className="num">—</span> : <>
                <span className={`num ${dirClass(metrics.totalGainEur)}`} data-private><TweenNum value={metrics.totalGainEur} render={v => signed(v, fmt)} /></span>
                <DeltaTag value={metrics.totalGainPct} />
              </>}
              <span className="s-overview__delta-lbl">{t('since_cost')}</span>
            </span>
          </div>
          {metrics.missingCost > 0 && <p className="s-overview__note">{t('cost_missing_note', { count: metrics.missingCost })}</p>}
          <p className="s-overview__date">
            <span>{greeting} · {today}</span>
            {syncedAt && !isDemo && <span className="s-overview__sync">{t('last_sync')} {syncedAt}</span>}
          </p>
        </div>
        {donutSegments && donutSegments.length > 0 && (
          <div className="s-overview__hero-side">
            <Donut
              segments={donutSegments}
              size={136}
              thickness={13}
              centerLabel={t('positions_lbl')}
              centerValue={metrics.count}
              formatValue={fmt}
            />
            <ul className="chart-legend chart-legend--rows s-overview__split">
              {donutSegments.map(seg => (
                <li key={seg.key} className="chart-legend__item">
                  <span className="chart-legend__name"><span className="chart-legend__swatch" style={{ background: seg.color }} />{seg.label}</span>
                  <span className="chart-legend__value chart-legend__share">{fmtPercent(seg.pct, 1)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {!isDemo && <BackupReminder />}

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
          <div className="cx-panel__body cx-panel__body--flush u-scroll-x" role="region" aria-label={t('top_positions')} tabIndex={0}>
            <table className="cx-table">
              <thead>
                <tr>
                  <th>{t('col_pos_short')}</th>
                  <th className="is-num">{t('col_value')}</th>
                  <th className="is-num s-overview__weight">{t('weight')}</th>
                  <th className="is-num">{t('total_return')}</th>
                </tr>
              </thead>
              <tbody>
                {top.map(h => (
                  <tr key={h.isin || h.name}>
                    <td className="cx-table__primary s-overview__name" title={h.name}>{h.name}</td>
                    <td className="is-num num" data-private>{fmt(safe(h.value))}</td>
                    <td className="is-num num u-ink-3 s-overview__weight">{fmtPercent(weightOf(h, metrics.totalValue), 1)}</td>
                    {hasCost(h) ? <td className={`is-num num ${dirClass(h.gainPct)}`}>{signedPct(h.gainPct)}</td> : <td className="is-num num u-ink-3" title={t('cost_missing')}>—</td>}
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
            <ul className="chart-legend chart-legend--rows">
              {classSegments.map(seg => (
                <li key={seg.key} className="chart-legend__item">
                  <span className="chart-legend__name"><span className="chart-legend__swatch" style={{ background: seg.color }} />{seg.label}</span>
                  <span className="chart-legend__value chart-legend__share">{fmtPercent(seg.pct, 1)}</span>
                  <span className="chart-legend__value" data-private>{fmt(seg.val)}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
      <div className="u-grid-2">
        <LocalNotices />
        <VisitDigest />
      </div>
      <ShareCardModal open={shareOpen} onClose={() => setShareOpen(false)} />
    </>
  );
}
