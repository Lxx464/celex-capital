import { useState, useEffect, useMemo, useRef } from 'react';
import { fetchHistory, parallelMap, symbolOf, convertToEur, ensureEurRate } from '../lib/market';
import { safe } from '../lib/utils';
import { demoDividends } from '../data/demoDepotDividends';
import { usePortfolio } from '../context/PortfolioCtx';

/**
 * Dividend history, yields and the projected monthly distribution.
 * Lifted out of DividendenTab so the screen only renders.
 */
export function useDividends(holdings) {
  const { isDemo, depotId } = usePortfolio();

  const [divData, setDivData] = useState(() => (isDemo ? demoDividends(depotId) : []));
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const loaded = useRef(null);   // the holdings the figures on screen belong to

  useEffect(() => {
    if (!holdings || !holdings.length) return;
    if (isDemo) {
      loaded.current = null;
      setDivData(demoDividends(depotId));
      setLoading(false);
      setFailed(false);
      return;
    }
    let alive = true;
    // Every price update calls this again. The figures stay up meanwhile;
    // only another set of positions shows that it is loading.
    const key = holdings.map(h => `${h.isin || h.name}:${h.qty}`).join('|');
    if (loaded.current !== key) setLoading(true);
    (async () => {
      const results = await parallelMap(holdings, 3, async h => {
        // Proactive symbol resolution
        const sym = await symbolOf(h);
        if (!sym) return null;

        const hist = await fetchHistory(sym, '1y').catch(() => null);
        if (!hist) return null;
        
        const qty = safe(h.qty);
        // Dividends come in the listing's currency (USD, pence for GBp);
        // the screen shows euros. Unknown currency: no figure rather than
        // a wrong one (counts as a failed lookup).
        const nativeDiv = safe(hist.annualDiv);
        if (nativeDiv > 0) await ensureEurRate(hist.currency);
        const annualDiv = nativeDiv > 0 ? convertToEur(nativeDiv, hist.currency || 'EUR') : 0;
        if (annualDiv == null) return null;
        const rawYield = safe(hist.divYield);
        const divYield = rawYield > 1 ? rawYield / 100 : rawYield;
        const lastDivs = hist.dividends || [];
        const freq = hist.freq || 'freq_annual';

        return { 
          name: h.name, sym, qty, val: safe(h.value), isin: h.isin,
          annualDiv, divYield, lastDivs: lastDivs.slice(0, 4), 
          annualTotal: qty * annualDiv, freq
        };
      });
      if (!alive) return;
      const filtered = results.filter(r => r && (r.annualTotal > 0 || r.lastDivs.length > 0));
      setFailed(results.some(result => result === null));
      setDivData(filtered.sort((a,b) => b.annualTotal - a.annualTotal));
      setLoading(false);
      loaded.current = key;
    })();
    return () => { alive = false; };
  }, [holdings, isDemo, depotId]);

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

  return { divData, loading, failed, totalAnnual, avgYield, monthlyDist, monthlyDetails, nextPayout, monthCounts };
}
