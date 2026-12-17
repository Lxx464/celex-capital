import { useContext, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, ArrowDown } from 'lucide-react';
import { LangCtx, useLang } from '../../context/LangCtx';
import { DEMO_HOLDINGS, DEMO_DIVIDENDS } from '../../data/demoData';
import { portfolioMetrics, signed, direction } from '../../lib/portfolio';
import { fmtEur, fmtPercent } from '../../lib/numfmt';
import { dividendMonths, allocationByClass } from '../../lib/landingData';
import { DeltaTag } from '../../shell/KpiBar';

/**
 * Start-page anatomy: the real screens of the app, cut down to one window
 * and filled with the demo portfolio. Choosing a feature on the left lights
 * up its part of the window; clicking a part of the window chooses it too.
 * Sample data only — it never reads the visitor's own holdings.
 */
const LOCALE = { de: 'de-DE', en: 'en-US', zh: 'zh-CN' };
const CLASS_COLOR = { asset_etf: 'var(--cat-1)', asset_stock: 'var(--cat-2)', asset_crypto: 'var(--cat-3)' };
const FEATURES = [
  { key: 'overview', screen: 'overview' },
  { key: 'positions', screen: 'positions' },
  { key: 'allocation', screen: 'allocation' },
  { key: 'dividends', screen: 'dividends' },
  { key: 'privacy', screen: null },
];

export default function ProductAnatomy({ onLoadDemo, onStart }) {
  const t = useLang();
  const lang = useContext(LangCtx);
  const [active, setActive] = useState('overview');
  const activeFeature = FEATURES.find(f => f.key === active);
  const shortLabel = f => t(f.screen ? 'nav_' + f.screen : 'privacy_mode');
  const listRef = useRef(null);

  const data = useMemo(() => {
    const metrics = portfolioMetrics(DEMO_HOLDINGS);
    const rows = [...DEMO_HOLDINGS].sort((a, b) => b.value - a.value);
    return { metrics, rows, classes: allocationByClass(DEMO_HOLDINGS), div: dividendMonths(DEMO_DIVIDENDS) };
  }, []);
  const { metrics, rows, classes, div } = data;
  const monthName = i => new Intl.DateTimeFormat(LOCALE[lang] || 'de-DE', { month: 'narrow', timeZone: 'UTC' }).format(Date.UTC(2026, i, 1));

  const onListKey = event => {
    const items = [...(listRef.current?.querySelectorAll('.anatomy__pick') || [])];
    const index = items.indexOf(document.activeElement);
    if (index < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
    const move = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    const dest = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1
      : move ? (index + move + items.length) % items.length : null;
    if (dest === null) return;
    event.preventDefault();
    items[dest].focus();
    items[dest].click();
  };

  // A part of the window: a pointer shortcut for the list on the left,
  // which stays the accessible control.
  const part = key => ({
    className: `anatomy__part anatomy__part--${key}${active === key ? ' is-active' : ''}`,
    'data-part': key,
    onClick: () => setActive(key),
  });
  // Text and action of one feature; shown under its pick on wide screens,
  // under the row of picks on narrow ones (CSS hides the other copy).
  const detail = feature => (
    <>
      <p>{t(`anatomy_${feature.key}_desc`)}</p>
      {feature.screen
        ? <button type="button" className="anatomy__open" onClick={() => onLoadDemo(feature.screen)}>{t('tour_open')} <ArrowUpRight size={13} /></button>
        : <button type="button" className="anatomy__open" onClick={onStart}>{t('landing_start')} <ArrowDown size={13} /></button>}
    </>
  );
  const marker = n => <span className="anatomy__marker num" aria-hidden="true">{String(n).padStart(2, '0')}</span>;

  return (
    <section className="anatomy" aria-labelledby="anatomy-title" data-active={active}>
      <header className="anatomy__head">
        <h2 id="anatomy-title">{t('anatomy_title')}</h2>
        <p>{t('anatomy_desc')}</p>
      </header>

      <div className="anatomy__body">
        <ol ref={listRef} className="anatomy__list" onKeyDown={onListKey}>
          {FEATURES.map((f, i) => {
            const on = active === f.key;
            return (
              <li key={f.key} className={`anatomy__item${on ? ' is-active' : ''}`}>
                <button
                  type="button"
                  className="anatomy__pick"
                  aria-pressed={on}
                  aria-controls="anatomy-window"
                  onClick={() => setActive(f.key)}
                >
                  <span className="anatomy__num num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  <span className="anatomy__name">{t(`anatomy_${f.key}_title`)}</span>
                  <span className="anatomy__short">{shortLabel(f)}</span>
                </button>
                <div className="anatomy__detail" hidden={!on}>{on && detail(f)}</div>
              </li>
            );
          })}
        </ol>

        <figure
          id="anatomy-window"
          className={`anatomy__window${active === 'privacy' ? ' privacy-on' : ''}`}
          aria-label={t('anatomy_window')}
        >
          <div className="anatomy__chrome">
            <span className="anatomy__dots" aria-hidden="true"><i /><i /><i /></span>
            <span className="anatomy__crumb">{shortLabel(activeFeature)}</span>
            <span className="anatomy__sample">{t('landing_sample')}</span>
          </div>

          <div {...part('overview')}>
            {marker(1)}
            <div className="kpibar anatomy__kpis">
              <div className="kpibar__cell">
                <span className="kpibar__label">{t('ux_value')}</span>
                <span className="kpibar__value num" data-private>{fmtEur(metrics.totalValue)}</span>
              </div>
              <div className="kpibar__cell">
                <span className="kpibar__label">{t('invested')}</span>
                <span className="kpibar__value num" data-private>{fmtEur(metrics.totalCost)}</span>
              </div>
              <div className="kpibar__cell">
                <span className="kpibar__label">{t('gain_loss')}</span>
                <span className="kpibar__row">
                  <span className={`kpibar__value num is-${direction(metrics.totalGainEur)}`} data-private>{signed(metrics.totalGainEur, fmtEur)}</span>
                  <DeltaTag value={metrics.totalGainPct} />
                </span>
              </div>
              <div className="kpibar__cell anatomy__kpi-count">
                <span className="kpibar__label">{t('nav_positions')}</span>
                <span className="kpibar__value num">{metrics.count}</span>
              </div>
            </div>
          </div>

          <div className="anatomy__grid">
            <div {...part('positions')}>
              {marker(2)}
              <table className="cx-table anatomy__table">
                <thead>
                  <tr>
                    <th scope="col">{t('col_pos')}</th>
                    <th scope="col" className="is-num">{t('col_value')}</th>
                    <th scope="col" className="is-num">{t('weight')}</th>
                    <th scope="col" className="is-num">{t('gain_loss')}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, 5).map(h => (
                    <tr key={h.isin}>
                      <td className="anatomy__pos">{h.name}</td>
                      <td className="is-num num" data-private>{fmtEur(h.value)}</td>
                      <td className="is-num num">{fmtPercent((h.value / metrics.totalValue) * 100, 1)}</td>
                      <td className="is-num"><DeltaTag value={h.gainPct} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="anatomy__side">
              <div {...part('allocation')}>
                {marker(3)}
                <p className="anatomy__label">{t('asset_alloc')}</p>
                <div className="anatomy__stack" aria-hidden="true">
                  {classes.map(c => <i key={c.key} style={{ flexGrow: c.pct, background: CLASS_COLOR[c.key] }} />)}
                </div>
                <ul className="anatomy__legend">
                  {classes.map(c => (
                    <li key={c.key}>
                      <i style={{ background: CLASS_COLOR[c.key] }} aria-hidden="true" />
                      <span>{t(c.key)}</span>
                      <span className="num">{fmtPercent(c.pct, 1)}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div {...part('dividends')}>
                {marker(4)}
                <p className="anatomy__label">{t('tour_dividends_year')} <span className="num" data-private>{fmtEur(div.year)}</span></p>
                <div className="anatomy__bars" aria-hidden="true">
                  {div.months.map((v, i) => (
                    <span key={i}>
                      <i style={{ height: `${div.peak > 0 ? Math.max(4, (v / div.peak) * 100) : 4}%` }} />
                      <b>{monthName(i)}</b>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <span className="anatomy__privacy-mark" aria-hidden="true">{marker(5)}</span>
        </figure>
        <div className="anatomy__note" aria-live="polite">
          {detail(activeFeature)}
        </div>
      </div>
    </section>
  );
}
