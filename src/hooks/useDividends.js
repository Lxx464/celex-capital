import { useState, useEffect, useMemo } from 'react';
import { fetchHistory, parallelMap, isinToSymbol } from '../lib/market';
import { safe } from '../lib/utils';
import { DEMO_DIVIDENDS } from '../data/demoData';
import { isDemoPath } from '../hooks/useRoute';

/**
 * Dividend history, yields and the projected monthly distribution.
 * Lifted out of DividendenTab so the screen only renders.
 */
export function useDividends(holdings) {
  const isDemo = useMemo(() => {
    return (typeof window !== 'undefined' && isDemoPath(window.location.pathname)) ||
      (holdings && holdings.some(h => h.isin === 'IE00B4L5Y983'));
  }, [holdings]);

  const [divData, setDivData] = useState(() => (isDemo ? DEMO_DIVIDENDS : []));
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!holdings || !holdings.length) return;
    if (isDemo) {
      setDivData(DEMO_DIVIDENDS);
      setLoading(false);
      return;
    }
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
        const rawYield = safe(hist.divYield);
        const divYield = rawYield > 1 ? rawYield / 100 : rawYield;
        const lastDivs = (hist.dividends || []).sort((a,b) => (b.date||0)-(a.date||0));
        
        let freq = 'freq_annual';
        if (lastDivs.length >= 12) freq = 'freq_monthly';
        else if (lastDivs.length >= 4) freq = 'freq_quarterly';
        else if (lastDivs.length >= 2) freq = 'freq_semi';

        return { 
          name: h.name, sym, qty, val: safe(h.value), isin: h.isin,
          annualDiv, divYield, lastDivs: lastDivs.slice(0, 4), 
          annualTotal: qty * annualDiv, freq
        };
      });
      if (!alive) return;
      const filtered = results.filter(r => r && (r.annualTotal > 0 || r.lastDivs.length > 0));
      if (!filtered.length) {
        const isDemo = (typeof window !== 'undefined' && isDemoPath(window.location.pathname)) ||
          (holdings && holdings.some(h => h.isin === 'IE00B4L5Y983'));
        if (isDemo) {
          setDivData(DEMO_DIVIDENDS);
          setLoading(false);
          return;
        }
      }
      setDivData(filtered.sort((a,b) => b.annualTotal - a.annualTotal));
      setLoading(false);
    })();
    return () => { alive = false; };
  }, [holdings]);

  const { totalAnnual, avgYield, monthlyDist, monthlyDetails, nextPayout, monthCounts } = useMemo(() => {
    const totalValue = (holdings || []).reduce((s, h) => s + safe(h.value), 0);
    const annualTotal = divData.reduce((s, d) => s + safe(d.annualTotal), 0);
    const avgYield = totalValue > 0 ? (annualTotal / totalValue) * 100 : 0;
    
    // Monthly Distribution & Breakdown
    const dist = new Array(12).fill(0);
    const counts = new Array(12).fill(0);
    const details = Array.from({ length: 12 }, () => []);

    divData.forEach(d => {
      if (!d.annualTotal || d.annualTotal <= 0) return;
      const latestDiv = d.lastDivs && d.lastDivs[0];
      const month = latestDiv ? new Date(latestDiv.date * 1000).getMonth() : 0;

      const addDetail = (m, amount) => {
        dist[m] += amount;
        counts[m]++;
        details[m].push({ name: d.name, amount });
      };

      if (d.freq === 'freq_quarterly') {
        for (let i = 0; i < 4; i++) {
          addDetail((month + i * 3) % 12, d.annualTotal / 4);
        }
      } else if (d.freq === 'freq_monthly') {
        for (let i = 0; i < 12; i++) {
          addDetail(i, d.annualTotal / 12);
        }
      } else if (d.freq === 'freq_semi') {
        for (let i = 0; i < 2; i++) {
          addDetail((month + i * 6) % 12, d.annualTotal / 2);
        }
      } else {
        addDetail(month, d.annualTotal);
      }
    });

    details.forEach(list => list.sort((a, b) => b.amount - a.amount));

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
      avgYield, 
      monthlyDist: dist,
      monthlyDetails: details,
      nextPayout: nextM !== -1 ? { month: nextM, amount: nextAmt } : null,
      monthCounts: counts
    };
  }, [divData, holdings]);

  return { divData, loading, totalAnnual, avgYield, monthlyDist, monthlyDetails, nextPayout, monthCounts };
}
