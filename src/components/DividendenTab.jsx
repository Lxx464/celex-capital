import { useState, useEffect, useContext, useMemo } from 'react';
import { useLang, LangCtx } from '../context/LangCtx';
import { fetchHistory, parallelMap, isinToSymbol } from '../lib/market';
import { eur, safe, maskStyle } from '../lib/utils';
import { usePrivacy } from '../context/PrivacyCtx';
import { useFmt } from '../context/CurrencyCtx';

export default function DividendenTab({ holdings }) {
  const t = useLang();
  const fmt = useFmt();
  const lang = useContext(LangCtx);
  const { isPrivacyMode } = usePrivacy();
  const [divData, setDivData] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!holdings || !holdings.length) return;
    let alive = true;
    setLoading(true);
    (async () => {
      const results = await parallelMap(holdings, 3, async h => {
        // Proactive symbol resolution
        let sym = localStorage.getItem('isin_' + (h.isin || h.name));
        if (!sym || sym === '__NONE__') {
          sym = await isinToSymbol(h.isin || h.wkn || h.name);
        }
        if (!sym || sym === '__NONE__') return null;

        const hist = await fetchHistory(sym, '1y').catch(() => null);
        if (!hist) return null;
        
        const qty = safe(h.qty);
        const annualDiv = safe(hist.annualDiv);
        const divYield = safe(hist.divYield);
        const lastDivs = (hist.dividends || []).sort((a,b) => (b.date||0)-(a.date||0));
        
        let freq = 'freq_annual';
        if (lastDivs.length >= 4) freq = 'freq_quarterly';
        else if (lastDivs.length >= 2) freq = 'freq_semi';
        else if (lastDivs.length >= 12) freq = 'freq_monthly';

        return { 
          name: h.name, sym, qty, val: safe(h.value), isin: h.isin,
          annualDiv, divYield, lastDivs: lastDivs.slice(0, 4), 
          annualTotal: qty * annualDiv, freq
        };
      });
      if (!alive) return;
      setDivData(
        results
          .filter(r => r && (r.annualTotal > 0 || r.lastDivs.length > 0))
          .sort((a,b) => b.annualTotal - a.annualTotal)
      );
      setLoading(false);
    })();
    return () => { alive = false; };
  }, [holdings]);

  const { totalAnnual, avgYield, monthlyDist, nextPayout, monthCounts } = useMemo(() => {
    const totalValue = (holdings || []).reduce((s, h) => s + safe(h.value), 0) || 1;
    const annualTotal = divData.reduce((s, d) => s + d.annualTotal, 0);
    const weightedYield = divData.reduce((s, d) => s + (d.divYield * (d.val / totalValue)), 0);
    
    // Monthly Distribution
    const dist = new Array(12).fill(0);
    const counts = new Array(12).fill(0);
    divData.forEach(d => {
      d.lastDivs.forEach(div => {
        const month = new Date(div.date * 1000).getMonth();
        if (d.freq === 'freq_quarterly') {
          for(let i=0; i<4; i++) {
            const m = (month + i*3) % 12;
            dist[m] += (d.annualTotal / 4);
            counts[m]++;
          }
        } else if (d.freq === 'freq_monthly') {
          for(let i=0; i<12; i++) {
            dist[i] += (d.annualTotal / 12);
            counts[i]++;
          }
        } else if (d.freq === 'freq_semi') {
          for(let i=0; i<2; i++) {
            const m = (month + i*6) % 12;
            dist[m] += (d.annualTotal / 2);
            counts[m]++;
          }
        } else {
          dist[month] += d.annualTotal;
          counts[month]++;
        }
      });
    });

    // Find next payout (naive)
    const nowMonth = new Date().getMonth();
    let nextM = -1, nextAmt = 0;
    for (let i = 1; i <= 12; i++) {
      const m = (nowMonth + i) % 12;
      if (dist[m] > 0) {
        nextM = m;
        nextAmt = dist[m];
        break;
      }
    }

    return { 
      totalAnnual: annualTotal, 
      avgYield: weightedYield * 100, 
      monthlyDist: dist,
      nextPayout: nextM !== -1 ? { month: nextM, amount: nextAmt } : null,
      monthCounts: counts
    };
  }, [divData, holdings]);

  if (loading && !divData.length) return <div className="tab-loading shell">{t('syncing_data')}</div>;
  if (!divData.length) return <div className="tab-loading shell">{t('div_empty')}</div>;

  const months = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
  const maxDist = Math.max(...monthlyDist, 1);

  return (
    <div className="shell tab-content">
      {/* KPI Cards */}
      <div className="summary" style={{ marginBottom: 32 }}>
        <div className="summary__cell">
          <div className="summary__label">{t('annual_dividends')}</div>
          <div className="summary__num">
            <span style={maskStyle(isPrivacyMode)}>{fmt(totalAnnual)}</span>
          </div>
        </div>
        <div className="summary__cell">
          <div className="summary__label">{t('avg_yield')}</div>
          <div className="summary__num">{avgYield.toFixed(2)} %</div>
        </div>
        <div className="summary__cell">
          <div className="summary__label">{t('next_payout')}</div>
          <div className="summary__num">
            {nextPayout ? (
              <span style={{ fontSize: 16, fontWeight: 700 }}>
                {t('month_' + months[nextPayout.month])} • <span style={maskStyle(isPrivacyMode)}>{fmt(nextPayout.amount)}</span>
              </span>
            ) : '—'}
          </div>
        </div>
      </div>

      {/* Monthly Distribution Visuals Grid */}
      <div className="div-visuals-grid" style={{ marginBottom: 32 }}>
        {/* Bar Chart Card */}
        <div className="card glow-card" style={{ padding: '24px 32px 32px' }}>
          <div className="dash-title" style={{ marginBottom: 24 }}>{t('history')}</div>
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', height: 180, gap: 4 }}>
            {monthlyDist.map((val, i) => {
              const barPx = Math.max((val / maxDist) * 128, val > 0 ? 4 : 0);
              const isHighest = val === maxDist && val > 0;
              return (
                <div key={i} className="div-bar-container" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', gap: 8, height: '100%', position: 'relative' }}>
                  {val > 0 && (
                    <div className="div-bar-val" style={maskStyle(isPrivacyMode)}>
                      {fmt(val)}
                    </div>
                  )}
                  <div 
                    className="div-bar-fill"
                    style={{
                      width: '76%',
                      height: barPx,
                      background: isHighest ? 'var(--gradient-nexus)' : 'var(--signal)',
                      opacity: isHighest ? 1 : 0.45,
                      borderRadius: '3px 3px 0 0',
                      transition: 'height 0.6s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.2s, background 0.2s',
                      flexShrink: 0,
                      cursor: 'pointer'
                    }} 
                  />
                  <span style={{ fontSize: 9, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', flexShrink: 0 }}>{t('month_' + months[i])}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Heatmap Distribution Grid */}
        <div className="card glow-card" style={{ padding: '24px' }}>
          <div className="dash-title" style={{ marginBottom: 20 }}>{t('heatmap_title')}</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
            {months.map((m, idx) => {
              const count = monthCounts[idx];
              const val = monthlyDist[idx];
              const intensity = val > 0 ? 0.08 + (val / maxDist) * 0.48 : 0.02;
              const bg = val > 0 ? `rgba(110, 139, 255, ${intensity})` : 'var(--glass-1)';
              const borderCol = val > 0 ? `rgba(110, 139, 255, ${intensity + 0.1})` : 'var(--border-subtle)';
              
              return (
                <div key={idx} className="heatmap-cell" style={{
                  background: bg,
                  border: `1px solid ${borderCol}`,
                  borderRadius: 'var(--radius-md)',
                  padding: '12px 6px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 4,
                  aspectRatio: '1',
                  transition: 'all 0.2s ease',
                  cursor: 'pointer'
                }} title={`${t('month_' + m)}: ${fmt(val)} (${count} positions)`}>
                  <span style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', color: val > 0 ? 'var(--text-primary)' : 'var(--text-tertiary)' }}>
                    {t('month_' + m).slice(0, 3)}
                  </span>
                  {val > 0 ? (
                    <span style={{ fontSize: '9px', fontWeight: 600, color: 'var(--signal)', opacity: 0.85 }}>
                      {count}x
                    </span>
                  ) : (
                    <span style={{ fontSize: '9px', color: 'var(--text-disabled)' }}>—</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Detailed Position List */}
      <div className="pm-table-wrap animate-slide" style={{ animationDelay: '0.1s' }}>
        <table className="pm-table">
          <thead>
            <tr>
              <th className="pm-th" style={{ width: '40%' }}>{t('col_pos')}</th>
              <th className="pm-th pm-th--r pm-col-exdate">{t('col_ex_date')}</th>
              <th className="pm-th pm-th--r">{t('col_freq')}</th>
              <th className="pm-th pm-th--r">{t('col_amount')}</th>
            </tr>
          </thead>
          <tbody className="animate-stagger">
            {divData.map(d => {
              const lastDiv = d.lastDivs[0];
              const exDate = lastDiv ? new Date(lastDiv.date * 1000).toLocaleDateString(lang === 'en' ? 'en-US' : 'de-DE', { day:'2-digit', month:'2-digit' }) : '—';
              return (
                <tr key={d.sym} className="pm-row">
                  <td className="pm-td pm-td--name">
                    {d.name}
                    <span className="pm-ticker-isin">{d.isin || d.sym}</span>
                  </td>
                  <td className="pm-td pm-td--mono pm-td--r pm-col-exdate">{exDate}</td>
                  <td className="pm-td pm-td--r" style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>{t(d.freq)}</td>
                  <td className="pm-td pm-td--mono pm-td--r" style={{ fontWeight: 700 }}>
                    <span style={maskStyle(isPrivacyMode)}>{fmt(d.annualTotal)}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
