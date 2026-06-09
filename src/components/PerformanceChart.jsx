import { useState, useEffect } from 'react';
import { useLang } from '../context/LangCtx';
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
    if (!sym) return null;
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
  const fmt = useFmt();
  const { isPrivacyMode } = usePrivacy();
  const [range, setRange] = useState('3mo');
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [coverage, setCoverage] = useState(0);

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

  if (loading) return <div style={{ padding:'40px 0',textAlign:'center',fontFamily:'var(--font-mono)',fontSize:'10px',color:'var(--text-secondary)',letterSpacing:'.14em',textTransform:'uppercase' }}>{t('chart_loading')}</div>;
  if (!data.length) return <div style={{ padding:'32px 0',textAlign:'center',fontFamily:'var(--font-mono)',fontSize:'10px',color:'var(--text-secondary)',letterSpacing:'.14em',textTransform:'uppercase' }}>{t('chart_empty')}</div>;

  const vals = data.map(d => d.val);
  const minV = Math.min(...vals), maxV = Math.max(...vals);
  const span = maxV - minV || 1;
  const W = 400, H = 180;
  const x = i => i / (data.length - 1) * W;
  const y = v => H - (v - minV) / span * (H - 16) - 4;
  const pts = data.map((d, i) => `${x(i).toFixed(1)},${y(d.val).toFixed(1)}`).join(' ');
  const areaPts = `0,${H} ${pts} ${W},${H}`;
  const last = vals[vals.length-1], first = vals[0];
  const pct = (last - first) / first * 100;
  const up = pct >= 0;
  const color = up ? 'var(--up)' : 'var(--down)';
  const gradId = 'cg' + range;
  const fmtDate = ts => new Date(ts * 1000).toLocaleDateString('de-DE', { day:'2-digit', month:'2-digit' });

  return (
    <div className="chart-wrap">
      <div className="chart-header">
        <div>
          <div className="chart-val" style={maskStyle(isPrivacyMode)}>{fmt(last)}</div>
          <div className={`chart-pct ${up?'up':'dn'}`} style={maskStyle(isPrivacyMode)}>{up?'+':''}{pct.toFixed(2)}% ({range})</div>
        </div>
        <div className="chart-pills">
          {RANGES.map(([r,l]) => (
            <button key={r} className={`chart-pill${range===r?' chart-pill--on':''}`} onClick={() => setRange(r)}>{l}</button>
          ))}
        </div>
      </div>
      <svg key={range} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" shapeRendering="geometricPrecision" textRendering="optimizeLegibility" className="chart-svg" style={{ width:'100%', height:160, display:'block' }}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.25" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={areaPts} fill={`url(#${gradId})`} />
        <polyline points={pts} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        <text x="2" y={H-2} fontFamily="monospace" fontSize="10" fill="var(--text-secondary)" style={maskStyle(isPrivacyMode)}>{fmtDate(data[0].ts)}</text>
        <text x={W-2} y={H-2} fontFamily="monospace" fontSize="10" fill="var(--text-secondary)" textAnchor="end" style={maskStyle(isPrivacyMode)}>{fmtDate(data[data.length-1].ts)}</text>
      </svg>
      {coverage < 100 && (
        <div style={{ fontFamily:'var(--font-mono)',fontSize:'9px',letterSpacing:'.1em',color:'var(--text-secondary)',textTransform:'uppercase',paddingTop:6 }}>
          {t('coverage')}: {coverage}% ({Math.round(holdings.length * coverage / 100)}/{holdings.length})
        </div>
      )}
    </div>
  );
}
