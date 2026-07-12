import { useState, useMemo } from 'react';
import { useLang } from '../context/LangCtx';
import { safe, maskStyle } from '../lib/utils';
import { usePrivacy } from '../context/PrivacyCtx';
import { useFmt } from '../context/CurrencyCtx';

export default function SimulationTab({ holdings, initialYield = 3.5 }) {
  const t = useLang();
  const fmt = useFmt();
  const { isPrivacyMode } = usePrivacy();

  // Initial portfolio value
  const initialValue = useMemo(() => {
    return (holdings || []).reduce((s, h) => s + safe(h.value), 0);
  }, [holdings]);

  // Sliders State
  const [monthlyContribution, setMonthlyContribution] = useState(500);
  const [dividendYield, setDividendYield] = useState(initialYield);
  const [capitalAppreciation, setCapitalAppreciation] = useState(6.0);
  const [years, setYears] = useState(25);
  const [reinvest, setReinvest] = useState(true);

  // Projections Engine
  const { dataPoints, finalWealth, finalContributions, finalDividends } = useMemo(() => {
    let currentVal = initialValue;
    let totalInvested = initialValue;
    let totalDividends = 0;
    const points = [{ year: 0, wealth: currentVal, contributions: totalInvested }];

    const rCap = capitalAppreciation / 100;
    const rDiv = dividendYield / 100;

    for (let y = 1; y <= years; y++) {
      for (let m = 1; m <= 12; m++) {
        totalInvested += monthlyContribution;
        currentVal += monthlyContribution;
        
        // Apply capital growth (monthly rate)
        currentVal *= (1 + rCap / 12);
        
        // Calculate monthly dividend
        const divPayout = currentVal * (rDiv / 12);
        totalDividends += divPayout;
        
        if (reinvest) {
          currentVal += divPayout;
        }
      }
      points.push({ year: y, wealth: currentVal, contributions: totalInvested });
    }

    return {
      dataPoints: points,
      finalWealth: currentVal,
      finalContributions: totalInvested,
      finalDividends: totalDividends,
    };
  }, [initialValue, monthlyContribution, dividendYield, capitalAppreciation, years, reinvest]);

  // Chart Coordinates
  const W = 400, H = 180;
  const maxVal = Math.max(...dataPoints.map(p => p.wealth), 1);
  const minVal = Math.min(...dataPoints.map(p => p.contributions), 0);
  const span = maxVal - minVal;

  const x = (yr) => (yr / years) * W;
  const y = (val) => H - ((val - minVal) / span) * (H - 24) - 8;

  const wealthLine = dataPoints.map(p => `${x(p.year).toFixed(1)},${y(p.wealth).toFixed(1)}`).join(' ');
  const contribLine = dataPoints.map(p => `${x(p.year).toFixed(1)},${y(p.contributions).toFixed(1)}`).join(' ');
  const wealthArea = `0,${H} ${wealthLine} ${W},${H}`;

  return (
    <div className="animate-slide">
      {/* Metrics Cards */}
      <div className="summary summary--tight">
        <div className="summary__cell">
          <div className="summary__label">{t('sim_wealth')}</div>
          <div className="summary__num summary__num--signal">
            <span style={maskStyle(isPrivacyMode)}>{fmt(finalWealth)}</span>
          </div>
        </div>
        <div className="summary__cell">
          <div className="summary__label">{t('sim_contributions')}</div>
          <div className="summary__num">
            <span style={maskStyle(isPrivacyMode)}>{fmt(finalContributions)}</span>
          </div>
        </div>
        <div className="summary__cell">
          <div className="summary__label">{t('sim_dividends')}</div>
          <div className="summary__num summary__num--dividend">
            <span style={maskStyle(isPrivacyMode)}>{fmt(finalDividends)}</span>
          </div>
        </div>
      </div>

      <div className="insights-grid">
        {/* Projections Chart */}
        <div className="cx-card cx-card--spaced div-card--chart">
          <div className="dash-title" style={{ marginBottom: 24 }}>{t('perf_title')} ({years} {t('sim_horizon').split(' ')[1]})</div>
          <div className="chart-wrap">
            <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="chart-svg chart-svg--sim">
              <defs>
                <linearGradient id="wealthGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--signal)" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="var(--signal)" stopOpacity="0" />
                </linearGradient>
              </defs>
              <polygon points={wealthArea} fill="url(#wealthGrad)" />
              <polyline points={contribLine} fill="none" stroke="var(--text-secondary)" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.6" />
              <polyline points={wealthLine} fill="none" stroke="var(--signal)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
              
              {/* X-axis labels */}
              <text x="2" y={H - 2} fontFamily="monospace" fontSize="9" fill="var(--text-secondary)">0Y</text>
              <text x={W - 2} y={H - 2} fontFamily="monospace" fontSize="9" fill="var(--text-secondary)" textAnchor="end">{years}Y</text>
            </svg>
            <div className="sim-legend">
              <span className="sim-legend__item">
                <span className="sim-legend__dot" /> {t('sim_wealth')}
              </span>
              <span className="sim-legend__item">
                <span className="sim-legend__dash" /> {t('sim_contributions')}
              </span>
            </div>
          </div>
        </div>

        {/* Inputs Sliders Control */}
        <div className="cx-card cx-card--spaced sim-card--inputs">
          <div className="dash-title" style={{ marginBottom: 24 }}>{t('settings_nav')}</div>

          {/* Monthly Savings */}
          <div className="sim-slider-row">
            <div className="sim-slider-head">
              <span className="sim-slider-label">{t('sim_monthly')}</span>
              <span className="sim-slider-value">{fmt(monthlyContribution)}</span>
            </div>
            <input type="range" min="0" max="5000" step="50" value={monthlyContribution} onChange={e => setMonthlyContribution(Number(e.target.value))} className="sim-slider-input" />
          </div>

          {/* Dividend Yield */}
          <div className="sim-slider-row">
            <div className="sim-slider-head">
              <span className="sim-slider-label">{t('sim_yield')}</span>
              <span className="sim-slider-value">{dividendYield.toFixed(1)}%</span>
            </div>
            <input type="range" min="0" max="15" step="0.1" value={dividendYield} onChange={e => setDividendYield(Number(e.target.value))} className="sim-slider-input" />
          </div>

          {/* Growth Rate */}
          <div className="sim-slider-row">
            <div className="sim-slider-head">
              <span className="sim-slider-label">{t('sim_growth')}</span>
              <span className="sim-slider-value">{capitalAppreciation.toFixed(1)}%</span>
            </div>
            <input type="range" min="-5" max="15" step="0.1" value={capitalAppreciation} onChange={e => setCapitalAppreciation(Number(e.target.value))} className="sim-slider-input" />
          </div>

          {/* Horizon */}
          <div className="sim-slider-row sim-slider-row--last">
            <div className="sim-slider-head">
              <span className="sim-slider-label">{t('sim_horizon')}</span>
              <span className="sim-slider-value">{years} {t('sim_horizon').split(' ')[1]}</span>
            </div>
            <input type="range" min="1" max="40" step="1" value={years} onChange={e => setYears(Number(e.target.value))} className="sim-slider-input" />
          </div>

          {/* Reinvest Dividends Toggle */}
          <div className="sim-toggle-row">
            <span className="sim-toggle-label">{t('sim_reinvest')}</span>
            <label className="sim-switch">
              <input type="checkbox" checked={reinvest} onChange={e => setReinvest(e.target.checked)} />
              <span
                className="sim-switch__track"
                style={{ backgroundColor: reinvest ? 'var(--signal)' : 'rgba(255,255,255,0.1)' }}
              >
                <span className="sim-switch__thumb" style={{ left: reinvest ? 19 : 3 }} />
              </span>
            </label>
          </div>

        </div>
      </div>
    </div>
  );
}
