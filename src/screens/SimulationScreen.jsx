import { fmtPercent } from '../lib/numfmt';
import { useState, useMemo, useEffect } from 'react';
import { useLang } from '../context/LangCtx';
import { useFmt, useMoneyMarks } from '../context/CurrencyCtx';
import { axisTicks } from '../lib/chartAxis';
import { ChartScale, ChartGrid, ChartDates } from '../ui/ChartAxis';
import { usePortfolio } from '../context/PortfolioCtx';
import { useIsMobile } from '../context/BreakpointCtx';
import { safe } from '../lib/utils';
import { Switch, Button } from '@heroui/react';
import TweenNum from '../ui/TweenNum';
import NumberInput from '../ui/NumberInput';
import { buildScenarios } from '../lib/projection';
import { useDividends } from '../hooks/useDividends';
import { useWorkspaceState } from '../hooks/useWorkspaceState';
import '../styles/06-screens/dividends.css';
import '../styles/06-screens/simulation.css';

const W = 600, H = 220;

/** Slider plus an exact numeric field — a terminal never hides the number. */
function Control({ label, value, onChange, min, max, step, suffix, children }) {
  return (
    <div className="s-sim__control">
      <div className="s-sim__control-head">
        <span className="row__label">{label}</span>
        <span className="u-row s-sim__field">
          <NumberInput
            className="cx-input cx-input--num"
            data-private={suffix === 'EUR' || undefined}
            aria-label={label}
            value={value}
            min={min}
            max={max}
            step={step}
            onValue={v => onChange(Math.min(max, Math.max(min, v)))}
          />
          <span className="u-ink-3 s-sim__suffix">{suffix}</span>
        </span>
      </div>
      <input
        type="range"
        className="s-sim__slider"
        aria-label={label}
        value={value}
        min={min}
        max={max}
        step={step}
        style={{ '--pct': `${((value - min) / (max - min)) * 100}%` }}
        onChange={e => onChange(Number(e.target.value))}
      />
      {children}
    </div>
  );
}

/** Dash per line: the chart and its legend read the same pattern. */
const DASH = { conservative: '10 3 2 3', base: '4 4', optimistic: '10 5', contributions: '1.5 3.5' };

function LineKey({ dash }) {
  return (
    <svg className="line-key" viewBox="0 0 24 4" aria-hidden="true">
      <line x1="0" y1="2" x2="24" y2="2" stroke={dash ? 'var(--ink-3)' : 'var(--ink-1)'} strokeWidth={dash ? 1.5 : 2} strokeDasharray={dash} />
    </svg>
  );
}

export default function SimulationScreen() {
  const t = useLang();
  const fmt = useFmt();
  const moneyMarks = useMoneyMarks();
  const { holdings } = usePortfolio();
  const isMobile = useIsMobile();

  const initialValue = useMemo(
    () => (holdings || []).reduce((s, h) => s + safe(h.value), 0),
    [holdings]
  );

  const number = (min, max) => v => Number.isFinite(v) && v >= min && v <= max;
  const [monthly, setMonthly] = useWorkspaceState('simulation.monthly', 500, number(0, 5000));
  // The portfolio's own yield until another one is entered. A fixed 3.5 % promised three times what most portfolios pay.
  const { avgYield, loading: yieldLoading } = useDividends(holdings);
  const [ownYield, setDivYield] = useWorkspaceState('simulation.dividendYield', null, v => v === null || number(0, 12)(v));
  const portfolioYield = Math.min(12, Math.round(avgYield * 100) / 100);
  const divYield = ownYield ?? portfolioYield;
  const [growth, setGrowth] = useWorkspaceState('simulation.growth', 6, number(-15, 20));
  const [years, setYears] = useWorkspaceState('simulation.years', 25, v => Number.isInteger(v) && v >= 1 && v <= 50);
  const [reinvest, setReinvest] = useWorkspaceState('simulation.reinvest', true, v => typeof v === 'boolean');
  const [fees, setFees] = useWorkspaceState('simulation.fees', 0.4, number(0, 5));
  const [inflation, setInflation] = useWorkspaceState('simulation.inflation', 2, number(0, 15));
  const [includeFees, setIncludeFees] = useWorkspaceState('simulation.includeFees', false, v => typeof v === 'boolean');
  const [realTerms, setRealTerms] = useWorkspaceState('simulation.realTerms', false, v => typeof v === 'boolean');
  const [selectedScenario, setSelectedScenario] = useWorkspaceState('simulation.scenario', 'base', v => ['conservative', 'base', 'optimistic'].includes(v));
  const [hoverYear, setHoverYear] = useState(null);
  useEffect(() => { setHoverYear(null); }, [years]);

  const scenarios = useMemo(() => buildScenarios({ initial: initialValue, monthly, growth, dividendYield: divYield, years, reinvest, fees: includeFees ? fees : 0, inflation: realTerms ? inflation : 0 }), [initialValue, monthly, growth, divYield, years, reinvest, includeFees, fees, inflation, realTerms]);
  const selected = scenarios.find(s => s.id === selectedScenario);
  const { points, finalContributions, finalDividends } = selected;
  const finalWealth = realTerms ? selected.realWealth : selected.finalWealth;
  const wealth = point => realTerms ? point.realWealth : point.wealth;
  const contributions = point => realTerms ? point.contributions / (1 + inflation / 100) ** point.year : point.contributions;

  // Both series are euro amounts, so they share one axis.
  const maxVal = Math.max(...scenarios.flatMap(s => s.points.map(p => Math.max(wealth(p), contributions(p)))), 1);
  const x = yr => (yr / years) * W;
  const y = v => H - (v / maxVal) * (H - 16) - 8;

  const wealthLine = points => points.map(p => `${x(p.year).toFixed(1)},${y(wealth(p)).toFixed(1)}`).join(' ');
  // The space between the two outer scenarios: how far the assumptions reach.
  const outer = [scenarios[0], scenarios[scenarios.length - 1]].map(s => wealthLine(s.points));
  const rangeArea = `${outer[0]} ${outer[1].split(' ').reverse().join(' ')}`;
  const marks = moneyMarks(0, maxVal).map(m => ({ label: m.label, at: y(m.value) / H * 100 }));
  const yearMarks = [...new Set([...axisTicks(0, years, 5).values.filter(v => Number.isInteger(v) && years - v > years / 12), years])].map(v => ({ at: v / years * 100, label: `${v} ${t('years_short')}` }));
  const contribLine = points.map(p => `${x(p.year).toFixed(1)},${y(contributions(p)).toFixed(1)}`).join(' ');

  // On a phone the inputs follow the result directly, and the result stays in view above them.
  const controls = (
    <section id="simulation-controls" className="cx-panel">
      <header className="cx-panel__head">
        <h2 className="cx-panel__title">{t('settings_nav')}</h2>
        {isMobile && <output className="s-sim__result"><span>{t(realTerms ? 'scenario_real_wealth' : 'sim_wealth')} · {t('scenario_' + selectedScenario)}</span><span className="num" data-private><TweenNum value={finalWealth} render={fmt} duration={0} /></span></output>}
      </header>
      <div className="cx-panel__body u-stack">
        <Control label={t('sim_monthly') + ' (EUR)'} value={monthly} onChange={setMonthly} min={0} max={5000} step={50} suffix="EUR" />
        <Control label={t('sim_yield')} value={divYield} onChange={setDivYield} min={0} max={12} step={0.1} suffix="%">
          <p className="workspace-note s-sim__source">
            {ownYield !== null && ownYield !== portfolioYield && !yieldLoading
              ? <button type="button" className="s-sim__reset" onClick={() => setDivYield(null)}>{t('sim_yield_use', { value: fmtPercent(portfolioYield, 2) })}</button>
              : t(yieldLoading ? 'sim_yield_loading' : portfolioYield > 0 ? 'sim_yield_portfolio' : 'sim_yield_none')}
          </p>
        </Control>
        <Control label={t('scenario_growth')} value={growth} onChange={setGrowth} min={-15} max={20} step={0.1} suffix="%" />
        <Control label={t('sim_horizon')} value={years} onChange={setYears} min={1} max={50} step={1} suffix={t('years_short')} />
        <div className="row">
          <span className="row__label">{t('sim_reinvest')}</span>
          <Switch isSelected={reinvest} onChange={setReinvest} aria-label={t('sim_reinvest')}>
            <Switch.Content aria-label={t('sim_reinvest')}><Switch.Control><Switch.Thumb /></Switch.Control></Switch.Content>
          </Switch>
        </div>
        <div className="workspace-toggle"><span>{t('scenario_include_fees')}</span><Switch aria-label={t('scenario_include_fees')} isSelected={includeFees} onChange={setIncludeFees}><Switch.Content><Switch.Control><Switch.Thumb /></Switch.Control></Switch.Content></Switch></div>
        <Control label={t('scenario_fee_rate')} value={fees} onChange={setFees} min={0} max={5} step={0.1} suffix="%" />
        <div className="workspace-toggle"><span>{t('scenario_real_terms')}</span><Switch aria-label={t('scenario_real_terms')} isSelected={realTerms} onChange={setRealTerms}><Switch.Content><Switch.Control><Switch.Thumb /></Switch.Control></Switch.Content></Switch></div>
        <Control label={t('scenario_inflation_rate')} value={inflation} onChange={setInflation} min={0} max={15} step={0.1} suffix="%" />
      </div>
    </section>
  );

  return (
    <>
      {!isMobile && <p className="s-sim__disclaimer">{t('sim_assumptions')}</p>}
      <section className="cx-panel">
        <div className="s-div__kpis">
          <div className="s-div__kpi">
            <span className="kpibar__label">{t(realTerms ? 'scenario_real_wealth' : 'sim_wealth')} · {t('scenario_' + selectedScenario)}</span>
            <span className="kpibar__value" data-private><TweenNum value={finalWealth} render={fmt} duration={0} /></span>
          </div>
          <div className="s-div__kpi">
            <span className="kpibar__label">{t('sim_contributions')}</span>
            <span className="kpibar__value" data-private><TweenNum value={finalContributions} render={fmt} duration={0} /></span>
          </div>
          <div className="s-div__kpi">
            <span className="kpibar__label">{t('sim_dividends')}</span>
            <span className="kpibar__value" data-private><TweenNum value={finalDividends} render={fmt} duration={0} /></span>
          </div>
        </div>
      </section>
      {isMobile && <p className="s-sim__disclaimer">{t('sim_assumptions')}</p>}
      {isMobile && controls}

      <section className="cx-panel s-scenarios"><header className="cx-panel__head"><h2 className="cx-panel__title">{t('scenario_title')}</h2></header>
        <div className="cx-panel__body"><p className="workspace-note">{t('scenario_note')}</p></div>
        <div className="scenario-cards">{scenarios.map(s => <article key={s.id} className={`scenario-card${s.id === selectedScenario ? ' is-selected' : ''}`}>
          <header><Button className="cx-btn cx-btn--ghost" aria-pressed={s.id === selectedScenario} onPress={() => setSelectedScenario(s.id)}>{t('scenario_' + s.id)}</Button><span className="num u-ink-3">{fmtPercent(s.growth, 1)}</span></header>
          <div className="scenario-card__values">{[['scenario_nominal', s.finalWealth], ['scenario_real_wealth', realTerms ? s.realWealth : null], ['scenario_fees_paid', s.feesPaid]].map(([label, value]) => <div key={label}><span className="kpibar__label">{t(label)}</span><span className="num" data-private>{value == null ? '—' : fmt(value)}</span></div>)}</div>
        </article>)}</div>
        <div className="u-scroll-x scenario-table"><table className="cx-table"><thead><tr><th>{t('scenario_title')}</th><th className="is-num">{t('scenario_growth_column')}</th><th className="is-num">{t('scenario_nominal')}</th><th className="is-num">{t('scenario_real_wealth')}</th><th className="is-num">{t('scenario_fees_paid')}</th></tr></thead><tbody>
          {scenarios.map(s => <tr key={s.id} className={s.id === selectedScenario ? 'is-selected' : ''}><td><Button className="cx-btn cx-btn--ghost" aria-pressed={s.id === selectedScenario} onPress={() => setSelectedScenario(s.id)}>{t('scenario_' + s.id)}</Button></td><td className="is-num num">{fmtPercent(s.growth, 1)}</td><td className="is-num num" data-private>{fmt(s.finalWealth)}</td><td className="is-num num" data-private>{realTerms ? fmt(s.realWealth) : '—'}</td><td className="is-num num" data-private>{fmt(s.feesPaid)}</td></tr>)}
        </tbody></table></div>
      </section>
      <div className="u-grid-2 s-sim__grid">
        <section className="cx-panel">
          <header className="cx-panel__head">
            <h2 className="cx-panel__title">{t('sim_projection')} · {years} {t('years_short')}</h2>
          </header>
          <div className="cx-panel__body">
            <div className="chart-frame">
            <ChartScale marks={marks} />
            <div className="chart-plot">
              <ChartGrid marks={marks} />
              <svg
                className="s-sim__chart"
                viewBox={`0 0 ${W} ${H}`}
                preserveAspectRatio="none"
                role="slider"
                tabIndex={0}
                aria-valuemin={0}
                aria-valuemax={years}
                aria-valuenow={hoverYear ?? years}
                aria-valuetext={`${hoverYear ?? years} ${t('years_short')}`}
                onFocus={() => setHoverYear(years)}
                onKeyDown={e => {
                  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
                  e.preventDefault();
                  setHoverYear(i => e.key === 'Home' ? 0 : e.key === 'End' ? years : Math.max(0, Math.min(years, (i ?? years) + (e.key === 'ArrowLeft' ? -1 : 1))));
                }}
                aria-label={t('sim_projection')}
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
                <polygon points={rangeArea} fill="var(--ink-1)" fillOpacity="0.06" />
                <polyline points={contribLine} fill="none" stroke="var(--ink-3)" strokeWidth="1.5" strokeDasharray={DASH.contributions} vectorEffect="non-scaling-stroke" />
                {scenarios.filter(s => s.id !== selectedScenario).map(s => <polyline key={s.id} points={wealthLine(s.points)} fill="none" stroke="var(--ink-3)" strokeWidth="1.5" strokeDasharray={DASH[s.id]} vectorEffect="non-scaling-stroke" />)}
                <polyline points={wealthLine(points)} fill="none" stroke="var(--ink-1)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
              </svg>
              {hoverYear !== null && points[hoverYear] && (() => {
                const pt = points[hoverYear];
                const px = `${(x(pt.year) / W * 100).toFixed(3)}%`;
                return (
                  <>
                    <div className="chart-crosshair" style={{ left: px }} />
                    <div className="chart-marker chart-marker--bench" style={{ left: px, top: `${(y(contributions(pt)) / H * 100).toFixed(3)}%` }} />
                    <div className="chart-marker" style={{ left: px, top: `${(y(wealth(pt)) / H * 100).toFixed(3)}%`, '--marker': 'var(--ink-1)' }} />
                    <div className={`chart-tooltip${pt.year > years / 2 ? ' chart-tooltip--left' : ''}`} style={{ left: px }}>
                      <span className="chart-tooltip__date">{pt.year} {t('years_short')}</span>
                      <div className="chart-tooltip__row">
                        <span className="chart-tooltip__dot s-sim__swatch--wealth" />
                        <span className="chart-tooltip__label">{t('sim_wealth')}</span>
                        <span className="chart-tooltip__val" data-private>{fmt(wealth(pt))}</span>
                      </div>
                      <div className="chart-tooltip__row">
                        <span className="chart-tooltip__dot chart-tooltip__dot--neutral" />
                        <span className="chart-tooltip__label">{t('sim_contributions')}</span>
                        <span className="chart-tooltip__val" data-private>{fmt(contributions(pt))}</span>
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>
            <ChartDates points={yearMarks} />
            </div>
            <ul className="chart-legend s-sim__legend">
              <li className="chart-legend__item">
                <LineKey />
                {t('scenario_' + selectedScenario)} · {t(realTerms ? 'scenario_real_wealth' : 'scenario_nominal')}
              </li>
              {scenarios.filter(s => s.id !== selectedScenario).map(s => (
                <li key={s.id} className="chart-legend__item"><LineKey dash={DASH[s.id]} />{t('scenario_' + s.id)}</li>
              ))}
              <li className="chart-legend__item">
                <LineKey dash={DASH.contributions} />
                {t('sim_contributions')}
              </li>
            </ul>
            <p className="workspace-note">{t('scenario_dividends_note')}</p>
          </div>
        </section>

        {!isMobile && controls}
      </div>
    </>
  );
}
