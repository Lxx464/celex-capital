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
      <div className="summary" style={{ marginBottom: 32 }}>
        <div className="summary__cell">
          <div className="summary__label">{t('sim_wealth')}</div>
          <div className="summary__num" style={{ color: 'var(--signal)' }}>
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
          <div className="summary__num" style={{ color: '#99DDFF' }}>
            <span style={maskStyle(isPrivacyMode)}>{fmt(finalDividends)}</span>
          </div>
        </div>
      </div>

      <div className="insights-grid" style={{ gridTemplateColumns: '1.2fr 0.8fr', gap: 32 }}>
        {/* Projections Chart */}
        <div className="card glow-card" style={{ padding: '24px 32px 32px' }}>
          <div className="dash-title" style={{ marginBottom: 24 }}>{t('perf_title')} ({years} {t('sim_horizon').split(' ')[1]})</div>
          <div className="chart-wrap" style={{ position: 'relative' }}>
            <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="chart-svg" style={{ width: '100%', height: 180, display: 'block' }}>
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
            <div style={{ display: 'flex', gap: 16, marginTop: 12, fontSize: 10, fontFamily: 'var(--font-mono)', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 8, height: 8, borderRadius: 2, background: 'var(--signal)' }} /> {t('sim_wealth')}
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 8, height: 8, borderTop: '1.5px dashed var(--text-secondary)', display: 'inline-block' }} /> {t('sim_contributions')}
              </span>
            </div>
          </div>
        </div>

        {/* Inputs Sliders Control */}
        <div className="card glow-card" style={{ padding: '24px 32px' }}>
          <div className="dash-title" style={{ marginBottom: 24 }}>{t('settings_nav')}</div>
          
          {/* Monthly Savings */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 8 }}>
              <span style={{ color: 'var(--text-secondary)' }}>{t('sim_monthly')}</span>
              <span style={{ fontWeight: 600 }}>{fmt(monthlyContribution)}</span>
            </div>
            <input type="range" min="0" max="5000" step="50" value={monthlyContribution} onChange={e => setMonthlyContribution(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--signal)' }} />
          </div>

          {/* Dividend Yield */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 8 }}>
              <span style={{ color: 'var(--text-secondary)' }}>{t('sim_yield')}</span>
              <span style={{ fontWeight: 600 }}>{dividendYield.toFixed(1)}%</span>
            </div>
            <input type="range" min="0" max="15" step="0.1" value={dividendYield} onChange={e => setDividendYield(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--signal)' }} />
          </div>

          {/* Growth Rate */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 8 }}>
              <span style={{ color: 'var(--text-secondary)' }}>{t('sim_growth')}</span>
              <span style={{ fontWeight: 600 }}>{capitalAppreciation.toFixed(1)}%</span>
            </div>
            <input type="range" min="-5" max="15" step="0.1" value={capitalAppreciation} onChange={e => setCapitalAppreciation(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--signal)' }} />
          </div>

          {/* Horizon */}
          <div style={{ marginBottom: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 8 }}>
              <span style={{ color: 'var(--text-secondary)' }}>{t('sim_horizon')}</span>
              <span style={{ fontWeight: 600 }}>{years} {t('sim_horizon').split(' ')[1]}</span>
            </div>
            <input type="range" min="1" max="40" step="1" value={years} onChange={e => setYears(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--signal)' }} />
          </div>

          {/* Reinvest Dividends Toggle */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: 16 }}>
            <span style={{ fontSize: 13, color: 'var(--text-secondary)', fontWeight: 500 }}>{t('sim_reinvest')}</span>
            <label className="toggle-switch" style={{ position: 'relative', display: 'inline-block', width: 36, height: 20 }}>
              <input type="checkbox" checked={reinvest} onChange={e => setReinvest(e.target.checked)} style={{ opacity: 0, width: 0, height: 0 }} />
              <span style={{
                position: 'absolute', cursor: 'pointer', top: 0, left: 0, right: 0, bottom: 0,
                backgroundColor: reinvest ? 'var(--signal)' : 'rgba(255,255,255,0.1)',
                borderRadius: 20, transition: '.2s',
                border: '1px solid rgba(255,255,255,0.05)'
              }}>
                <span style={{
                  position: 'absolute', content: '""', height: 14, width: 14, left: reinvest ? 19 : 3, bottom: 2,
                  backgroundColor: 'white', borderRadius: '50%', transition: '.2s'
                }} />
              </span>
            </label>
          </div>

        </div>
      </div>
    </div>
  );
}
