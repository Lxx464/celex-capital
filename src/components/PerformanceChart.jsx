import { useState, useEffect, useMemo, useContext } from 'react';
import { useLang, LangCtx } from '../context/LangCtx';
import { usePrivacy } from '../context/PrivacyCtx';
import { fetchHistory, parallelMap, latestEurUsd, latestGbpUsd } from '../lib/market';
import { eur, safe, maskStyle } from '../lib/utils';
import { useFmt } from '../context/CurrencyCtx';

const RANGES = [['5d','1W'],['1mo','1M'],['3mo','3M'],['1y','1J'],['max','Max']];

async function fetchPortfolioHistory(holdings, range) {
  const toEur = (price, cur) => {
    if (!cur || cur === 'EUR') return price;
    if (cur === 'USD') return latestEurUsd > 0 ? price / latestEurUsd : price;
    if (cur === 'GBp' || cur === 'GBX') return latestGbpUsd > 0 && latestEurUsd > 0 ? price / 100 / (latestGbpUsd / latestEurUsd) : price;
    return price;
  };
  const active = holdings.filter(h => h.qty > 0 && (h.isin || h.name));
  const results = await parallelMap(active, 3, async h => {
    const sym = localStorage.getItem('isin_' + (h.isin || h.name));
    if (!sym || sym === '__NONE__') return null;
    const hist = await fetchHistory(sym, range).catch(() => null);
    if (!hist) return null;
    return { qty: safe(h.qty), ts: hist.timestamps, cl: hist.closes, cur: hist.currency };
  });
  const valid = results.filter(r => r && r.ts.length > 0);
  if (!valid.length) return [];
  const tsSet = new Set(valid.flatMap(r => r.ts));
  const sorted = [...tsSet].sort((a, b) => a - b);
  return sorted.map(ts => {
    let val = 0, covered = 0;
    valid.forEach(r => {
      let idx = r.ts.lastIndexOf(ts);
      if (idx < 0) { for (let i = r.ts.length-1; i >= 0; i--) { if (r.ts[i] <= ts) { idx=i; break; } } }
      if (idx >= 0 && r.cl[idx] != null) { val += r.qty * toEur(r.cl[idx], r.cur); covered++; }
    });
    return covered > 0 ? { ts, val } : null;
  }).filter(Boolean);
}

export default function PerformanceChart({ holdings }) {
  const t = useLang();
  const lang = useContext(LangCtx);
  const fmt = useFmt();
  const { isPrivacyMode } = usePrivacy();
  const [range, setRange] = useState('3mo');
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [coverage, setCoverage] = useState(0);

  const [selectedBenchmark, setSelectedBenchmark] = useState('none');
  const [benchmarkData, setBenchmarkData] = useState([]);
  const [loadingBenchmark, setLoadingBenchmark] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const BENCHMARKS = useMemo(() => [
    { id: 'none', label: t('comp_none') || 'None' },
    { id: '^GSPC', label: 'S&P 500' },
    { id: 'URTH', label: 'MSCI World' }
  ], [t]);

  useEffect(() => {
    if (!holdings || !holdings.length) return;
    let alive = true;
    setLoading(true);
    fetchPortfolioHistory(holdings, range).then(pts => {
      if (!alive) return;
      setData(pts);
      const syms = holdings.filter(h => localStorage.getItem('isin_' + (h.isin || h.name))).length;
      setCoverage(Math.round(100 * syms / holdings.length));
      setLoading(false);
    });
    return () => { alive = false; };
  }, [holdings, range]);

  useEffect(() => {
    if (selectedBenchmark === 'none') {
      setBenchmarkData([]);
      return;
    }
    let alive = true;
    setLoadingBenchmark(true);
    fetchHistory(selectedBenchmark, range).then(hist => {
      if (!alive) return;
      if (hist && hist.timestamps && hist.timestamps.length) {
        setBenchmarkData(hist);
      } else {
        setBenchmarkData([]);
      }
      setLoadingBenchmark(false);
    }).catch(() => {
      if (alive) setLoadingBenchmark(false);
    });
    return () => { alive = false; };
  }, [selectedBenchmark, range]);

  const alignedBenchmark = useMemo(() => {
    if (selectedBenchmark === 'none' || !data.length || !benchmarkData || !benchmarkData.timestamps || !benchmarkData.timestamps.length) {
      return [];
    }
    const bTs = benchmarkData.timestamps;
    const bCl = benchmarkData.closes;
    if (!bTs.length || !bCl.length) return [];

    const result = [];
    data.forEach((d, i) => {
      let idx = bTs.lastIndexOf(d.ts);
      if (idx < 0) {
        for (let j = bTs.length - 1; j >= 0; j--) {
          if (bTs[j] <= d.ts) {
            idx = j;
            break;
          }
        }
      }
      if (idx >= 0 && bCl[idx] != null) {
        result.push({ index: i, rawVal: bCl[idx] });
      }
    });

    return result;
  }, [data, benchmarkData, selectedBenchmark]);

  if (loading) return <div style={{ padding:'40px 0',textAlign:'center',fontFamily:'var(--font-mono)',fontSize:'10px',color:'var(--text-secondary)',letterSpacing:'.14em',textTransform:'uppercase' }}>{t('chart_loading')}</div>;
  if (!data.length) return <div style={{ padding:'32px 0',textAlign:'center',fontFamily:'var(--font-mono)',fontSize:'10px',color:'var(--text-secondary)',letterSpacing:'.14em',textTransform:'uppercase' }}>{t('chart_empty')}</div>;

  const firstPortVal = data[0]?.val || 1;
  const isCompareActive = selectedBenchmark !== 'none' && alignedBenchmark.length > 0;
  
  let firstBenchVal = 1;
  if (isCompareActive) {
    firstBenchVal = alignedBenchmark[0].rawVal || 1;
  }

  const chartPoints = data.map((d, i) => ({
    ts: d.ts,
    plotVal: isCompareActive ? ((d.val - firstPortVal) / firstPortVal) * 100 : d.val,
    originalVal: d.val
  }));

  const benchPoints = isCompareActive 
    ? alignedBenchmark.map(pt => ({
        index: pt.index,
        plotVal: ((pt.rawVal - firstBenchVal) / firstBenchVal) * 100,
        originalVal: pt.rawVal
      }))
    : [];

  const vals = data.map(d => d.val);
  const plotVals = chartPoints.map(p => p.plotVal);
  const allPlotVals = [...plotVals];
  if (benchPoints.length) {
    benchPoints.forEach(p => allPlotVals.push(p.plotVal));
  }

  const minV = Math.min(...allPlotVals), maxV = Math.max(...allPlotVals);
  const span = maxV - minV || 1;
  const W = 400, H = 180;
  const x = i => i / (data.length - 1) * W;
  const y = v => H - (v - minV) / span * (H - 16) - 4;

  const pts = chartPoints.map((p, i) => `${x(i).toFixed(1)},${y(p.plotVal).toFixed(1)}`).join(' ');
  const areaPts = `0,${H} ${pts} ${W},${H}`;
  
  const lastOriginal = data[data.length-1]?.val || 0;
  const last = lastOriginal;
  const lastPlot = plotVals[plotVals.length-1];
  const pct = isCompareActive ? lastPlot : ((lastOriginal - firstPortVal) / firstPortVal) * 100;
  const up = pct >= 0;
  const color = up ? 'var(--up)' : 'var(--down)';
  const gradId = 'cg' + range;
  
  // Format dates appropriately based on chart scope & locale
  const fmtDate = ts => {
    const d = new Date(ts * 1000);
    const locale = lang === 'de' ? 'de-DE' : lang === 'zh' ? 'zh-CN' : 'en-US';
    
    if (range === '5d') {
      return d.toLocaleDateString(locale, { weekday: 'short', day: '2-digit', month: '2-digit' });
    }
    if (range === '1y') {
      return d.toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: '2-digit' });
    }
    if (range === 'max') {
      return d.toLocaleDateString(locale, { month: '2-digit', year: 'numeric' });
    }
    return d.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
  };

  const benchPts = benchPoints.map(pt => `${x(pt.index).toFixed(1)},${y(pt.plotVal).toFixed(1)}`).join(' ');
  
  let benchPct = 0;
  if (benchPoints.length) {
    benchPct = benchPoints[benchPoints.length - 1].plotVal;
  }

  return (
    <div className="chart-wrap glow-card">
      <div className="chart-header" style={{ marginBottom: 12 }}>
        <div>
          <div className="chart-val" style={maskStyle(isPrivacyMode)}>{fmt(last)}</div>
          <div className={`chart-pct ${up?'up':'dn'}`} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <span>{up?'+':''}{pct.toFixed(2)}% ({range})</span>
            {isCompareActive && (
              <span style={{ color: 'var(--text-secondary)', fontWeight: '400', fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span style={{ opacity: 0.5 }}>•</span> vs. {BENCHMARKS.find(b => b.id === selectedBenchmark)?.label}: {benchPct >= 0 ? '+' : ''}{benchPct.toFixed(2)}%
              </span>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
          <div className="chart-pills">
            {RANGES.map(([r,l]) => (
              <button key={r} className={`chart-pill${range===r?' chart-pill--on':''}`} onClick={() => setRange(r)}>{l}</button>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '11px' }}>
            <span style={{ color: 'var(--text-secondary)' }}>{t('comp_lbl') || 'Compare:'}</span>
            {loadingBenchmark && <span className="ins-spinner" style={{ width: 8, height: 8, borderWidth: 1, marginRight: 2 }} />}
            <div className="chart-pills" style={{ margin: 0 }}>
              {BENCHMARKS.map(b => (
                <button 
                  key={b.id} 
                  className={`chart-pill${selectedBenchmark===b.id?' chart-pill--on':''}`} 
                  style={{ padding: '2px 8px', fontSize: '10px' }}
                  onClick={() => setSelectedBenchmark(b.id)}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      
      {/* Floating Tooltip Box */}
      {hoveredIdx !== null && chartPoints[hoveredIdx] && (
        <div style={{
          position: 'absolute',
          top: '84px',
          left: x(hoveredIdx) > W / 2 ? '24px' : 'auto',
          right: x(hoveredIdx) > W / 2 ? 'auto' : '24px',
          background: 'rgba(9, 12, 24, 0.85)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          border: '1px solid var(--border-strong)',
          borderRadius: 'var(--radius-md)',
          padding: '10px 14px',
          zIndex: 10,
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.24)',
          pointerEvents: 'none',
          display: 'flex',
          flexDirection: 'column',
          gap: 4
        }}>
          <span style={{ fontSize: '9px', fontWeight: 700, color: 'var(--text-tertiary)', textTransform: 'uppercase', fontFamily: 'var(--font-mono)', letterSpacing: '0.05em' }}>
            {fmtDate(chartPoints[hoveredIdx].ts)}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: color }} />
            <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 500 }}>Portfolio:</span>
            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
              {isCompareActive ? (
                `${chartPoints[hoveredIdx].plotVal >= 0 ? '+' : ''}${chartPoints[hoveredIdx].plotVal.toFixed(2)}%`
              ) : (
                <span style={maskStyle(isPrivacyMode)}>{fmt(chartPoints[hoveredIdx].originalVal)}</span>
              )}
            </span>
          </div>
          {isCompareActive && benchPoints.find(pt => pt.index === hoveredIdx) && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--text-secondary)' }} />
              <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 500 }}>
                {BENCHMARKS.find(b => b.id === selectedBenchmark)?.label}:
              </span>
              <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
                {`${benchPoints.find(pt => pt.index === hoveredIdx).plotVal >= 0 ? '+' : ''}${benchPoints.find(pt => pt.index === hoveredIdx).plotVal.toFixed(2)}%`}
              </span>
            </div>
          )}
        </div>
      )}

      <svg 
        key={range} 
        viewBox={`0 0 ${W} ${H}`} 
        preserveAspectRatio="none" 
        shapeRendering="geometricPrecision" 
        textRendering="optimizeLegibility" 
        className="chart-svg" 
        style={{ width:'100%', height:160, display:'block', cursor: 'crosshair' }}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const xRel = ((e.clientX - rect.left) / rect.width) * W;
          const idx = Math.max(0, Math.min(data.length - 1, Math.round((xRel / W) * (data.length - 1))));
          setHoveredIdx(idx);
        }}
        onMouseLeave={() => setHoveredIdx(null)}
        onTouchMove={(e) => {
          if (e.touches && e.touches[0]) {
            const rect = e.currentTarget.getBoundingClientRect();
            const xRel = ((e.touches[0].clientX - rect.left) / rect.width) * W;
            const idx = Math.max(0, Math.min(data.length - 1, Math.round((xRel / W) * (data.length - 1))));
            setHoveredIdx(idx);
          }
        }}
        onTouchEnd={() => setHoveredIdx(null)}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.25" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={areaPts} fill={`url(#${gradId})`} />
        {benchPts && (
          <polyline points={benchPts} fill="none" stroke="var(--text-secondary)" strokeOpacity="0.4" strokeWidth="1.5" strokeDasharray="4,4" strokeLinejoin="round" strokeLinecap="round" />
        )}
        <polyline points={pts} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        
        {/* Hover vertical line and circles */}
        {hoveredIdx !== null && chartPoints[hoveredIdx] && (
          <>
            <line 
              x1={x(hoveredIdx).toFixed(1)} 
              y1={0} 
              x2={x(hoveredIdx).toFixed(1)} 
              y2={H - 16} 
              stroke="var(--border-strong)" 
              strokeWidth="1.2"
              strokeDasharray="4,4" 
            />
            <circle 
              cx={x(hoveredIdx).toFixed(1)} 
              cy={y(chartPoints[hoveredIdx].plotVal).toFixed(1)} 
              r="5" 
              fill={color} 
              stroke="var(--bg-base)" 
              strokeWidth="1.5" 
            />
            {isCompareActive && benchPoints.find(pt => pt.index === hoveredIdx) && (
              <circle 
                cx={x(hoveredIdx).toFixed(1)} 
                cy={y(benchPoints.find(pt => pt.index === hoveredIdx).plotVal).toFixed(1)} 
                r="4" 
                fill="var(--text-secondary)" 
                stroke="var(--bg-base)" 
                strokeWidth="1.5" 
              />
            )}
          </>
        )}

        <text x="2" y={H-2} fontFamily="monospace" fontSize="10" fill="var(--text-secondary)">{fmtDate(data[0].ts)}</text>
        <text x={W-2} y={H-2} fontFamily="monospace" fontSize="10" fill="var(--text-secondary)" textAnchor="end">{fmtDate(data[data.length-1].ts)}</text>
      </svg>
      {coverage < 100 && (
        <div style={{ fontFamily:'var(--font-mono)',fontSize:'9px',letterSpacing:'.1em',color:'var(--text-secondary)',textTransform:'uppercase',paddingTop:6 }}>
          {t('coverage')}: {coverage}% ({Math.round(holdings.length * coverage / 100)}/{holdings.length})
        </div>
      )}
    </div>
  );
}
