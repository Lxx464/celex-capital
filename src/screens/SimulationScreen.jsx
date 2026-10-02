import { useState, useMemo, useEffect } from 'react';
import { useLang } from '../context/LangCtx';
import { useFmt, useCurrency } from '../context/CurrencyCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { safe } from '../lib/utils';
import { latestEurUsd } from '../lib/market';
import { Slider } from 'primereact/slider';
import { Switch } from '@heroui/react';
import TweenNum from '../ui/TweenNum';

const W = 600, H = 220;

/** Slider plus an exact numeric field — a terminal never hides the number. */
function Control({ label, value, onChange, min, max, step, suffix }) {
  const [str, setStr] = useState(() => String(value));

  useEffect(() => {
    setStr(String(value));
  }, [value]);

  return (
    <div className="s-sim__control">
      <div className="s-sim__control-head">
        <span className="row__label">{label}</span>
        <span className="u-row s-sim__field">
          <input
            className="cx-input cx-input--num"
            type="number"
            value={str}
            min={min}
            max={max}
            step={step}
            onChange={e => {
              const raw = e.target.value;
              setStr(raw);
              const v = Number(raw);
              if (raw !== '' && !Number.isNaN(v)) {
                onChange(Math.min(max, Math.max(min, v)));
              }
            }}
            onBlur={() => setStr(String(value))}
          />
          <span className="u-ink-3 s-sim__suffix">{suffix}</span>
        </span>
      </div>
      <Slider
        aria-label={label}
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={e => onChange(e.value)}
        pt={{
          root: { className: 's-sim__slider' },
          range: { className: 's-sim__slider-range' },
          handle: { className: 's-sim__slider-handle' },
        }}
      />
    </div>
  );
}

export default function SimulationScreen() {
  const t = useLang();
  const fmt = useFmt();
  const currency = useCurrency();
  const currSymbol = currency === 'USD' ? '$' : currency === 'GBP' ? '£' : '€';
  const { holdings } = usePortfolio();

  const initialValue = useMemo(
    () => (holdings || []).reduce((s, h) => s + safe(h.value), 0),
    [holdings]
  );

  const [monthly, setMonthly] = useState(500);
  const [divYield, setDivYield] = useState(3.5);
  const [growth, setGrowth] = useState(6);
  const [years, setYears] = useState(25);
  const [reinvest, setReinvest] = useState(true);
  const [hoverYear, setHoverYear] = useState(null);

  const { points, finalWealth, finalContributions, finalDividends } = useMemo(() => {
    // Normalize monthly contribution to base EUR if display currency is USD
    const monthlyEur = (currency === 'USD' && latestEurUsd > 0) ? (monthly / latestEurUsd) : monthly;
    let value = initialValue;
    let invested = initialValue;
    let dividends = 0;
    const pts = [{ year: 0, wealth: value, contributions: invested }];
    const rCap = growth / 100;
    const rDiv = divYield / 100;

    for (let y = 1; y <= years; y++) {
      for (let m = 0; m < 12; m++) {
        invested += monthlyEur;
        value += monthlyEur;
        value *= 1 + rCap / 12;
        const payout = value * (rDiv / 12);
        dividends += payout;
        if (reinvest) value += payout;
      }
      pts.push({ year: y, wealth: value, contributions: invested });
    }
    return { points: pts, finalWealth: value, finalContributions: invested, finalDividends: dividends };
  }, [initialValue, monthly, divYield, growth, years, reinvest, currency]);

  // Both series are euro amounts, so they share one axis.
  const maxVal = Math.max(...points.map(p => p.wealth), 1);
  const x = yr => (yr / years) * W;
  const y = v => H - (v / maxVal) * (H - 16) - 8;

  const wealthLine = points.map(p => `${x(p.year).toFixed(1)},${y(p.wealth).toFixed(1)}`).join(' ');
  const contribLine = points.map(p => `${x(p.year).toFixed(1)},${y(p.contributions).toFixed(1)}`).join(' ');

  return (
    <>
      <section className="cx-panel">
        <div className="s-div__kpis">
          <div className="s-div__kpi">
            <span className="kpibar__label">{t('sim_wealth')}</span>
            <span className="kpibar__value" data-private><TweenNum value={finalWealth} render={fmt} duration={240} /></span>
          </div>
          <div className="s-div__kpi">
            <span className="kpibar__label">{t('sim_contributions')}</span>
            <span className="kpibar__value" data-private><TweenNum value={finalContributions} render={fmt} duration={240} /></span>
          </div>
          <div className="s-div__kpi">
            <span className="kpibar__label">{t('sim_dividends')}</span>
            <span className="kpibar__value" data-private><TweenNum value={finalDividends} render={fmt} duration={240} /></span>
          </div>
        </div>
      </section>

      <div className="u-grid-2 s-sim__grid">
        <section className="cx-panel">
          <header className="cx-panel__head">
            <h2 className="cx-panel__title">{t('sim_projection')} · {years} {t('years_short')}</h2>
          </header>
          <div className="cx-panel__body">
            <div className="chart-plot">
              <svg
                className="s-sim__chart"
                viewBox={`0 0 ${W} ${H}`}
                preserveAspectRatio="none"
                role="img"
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const yr = Math.round(((e.clientX - rect.left) / rect.width) * years);
                  setHoverYear(Math.max(0, Math.min(years, yr)));
                }}
                onMouseLeave={() => setHoverYear(null)}
                onTouchMove={(e) => {
                  if (!e.touches?.[0]) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const yr = Math.round(((e.touches[0].clientX - rect.left) / rect.width) * years);
                  setHoverYear(Math.max(0, Math.min(years, yr)));
                }}
                onTouchEnd={() => setHoverYear(null)}
              >
                <polyline points={contribLine} fill="none" stroke="var(--ink-3)" strokeWidth="2" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
                <polyline points={wealthLine} fill="none" stroke="var(--ink-1)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
              </svg>
              {hoverYear !== null && points[hoverYear] && (() => {
                const pt = points[hoverYear];
                const px = `${(x(pt.year) / W * 100).toFixed(3)}%`;
                return (
                  <>
                    <div className="chart-crosshair" style={{ left: px }} />
                    <div className="chart-marker chart-marker--bench" style={{ left: px, top: `${(y(pt.contributions) / H * 100).toFixed(3)}%` }} />
                    <div className="chart-marker" style={{ left: px, top: `${(y(pt.wealth) / H * 100).toFixed(3)}%`, '--marker': 'var(--ink-1)' }} />
                    <div className={`chart-tooltip${pt.year > years / 2 ? ' chart-tooltip--left' : ''}`} style={{ left: px }}>
                      <span className="chart-tooltip__date">{pt.year} {t('years_short')}</span>
                      <div className="chart-tooltip__row">
                        <span className="chart-tooltip__dot s-sim__swatch--wealth" />
                        <span className="chart-tooltip__label">{t('sim_wealth')}</span>
                        <span className="chart-tooltip__val" data-private>{fmt(pt.wealth)}</span>
                      </div>
                      <div className="chart-tooltip__row">
                        <span className="chart-tooltip__dot chart-tooltip__dot--neutral" />
                        <span className="chart-tooltip__label">{t('sim_contributions')}</span>
                        <span className="chart-tooltip__val" data-private>{fmt(pt.contributions)}</span>
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>
            <ul className="chart-legend s-sim__legend">
              <li className="chart-legend__item">
                <span className="chart-legend__swatch s-sim__swatch--wealth" />
                {t('sim_wealth')}
              </li>
              <li className="chart-legend__item">
                <span className="chart-legend__swatch s-sim__swatch--contrib" />
                {t('sim_contributions')}
              </li>
            </ul>
          </div>
        </section>

        <section className="cx-panel">
          <header className="cx-panel__head">
            <h2 className="cx-panel__title">{t('settings_nav')}</h2>
          </header>
          <div className="cx-panel__body u-stack">
            <Control label={t('sim_monthly')} value={monthly} onChange={setMonthly} min={0} max={5000} step={50} suffix={currSymbol} />
            <Control label={t('sim_yield')} value={divYield} onChange={setDivYield} min={0} max={12} step={0.1} suffix="%" />
            <Control label={t('sim_growth')} value={growth} onChange={setGrowth} min={0} max={15} step={0.1} suffix="%" />
            <Control label={t('sim_horizon')} value={years} onChange={setYears} min={1} max={50} step={1} suffix={t('years_short')} />
            <div className="row">
              <span className="row__label">{t('sim_reinvest')}</span>
              <Switch isSelected={reinvest} onChange={setReinvest} aria-label={t('sim_reinvest')}>
                <Switch.Control><Switch.Thumb /></Switch.Control>
              </Switch>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
