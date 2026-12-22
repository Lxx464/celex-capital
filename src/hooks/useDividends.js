import { useState, useEffect, useMemo, useRef } from 'react';
import { fetchHistory, parallelMap, symbolOf, convertToEur, ensureEurRate } from '../lib/market';
import { safe } from '../lib/utils';
import { payoutCalendar } from '../lib/dividends';
import { demoDividends } from '../data/demoDepotDividends';
import { usePortfolio } from '../context/PortfolioCtx';

const identity = holdings => (holdings || []).map(h => `${h.isin || h.name}:${h.qty}`).join('|');
// The last answer, so that opening the screen again does not start empty.
let latest = { key: null, rows: [], failed: false };

/**
 * Dividend history, yields and the projected monthly distribution.
 * Lifted out of DividendenTab so the screen only renders.
 */
export function useDividends(holdings) {
  const { isDemo, depotId } = usePortfolio();

  const [known] = useState(() => (!isDemo && latest.key === identity(holdings) ? latest : null));
  const [divData, setDivData] = useState(() => (isDemo ? demoDividends(depotId) : known?.rows || []));
  const [loading, setLoading] = useState(!isDemo && !known && !!holdings?.length);
  const [failed, setFailed] = useState(!!known?.failed);
  const loaded = useRef(known?.key ?? null);   // the holdings the figures on screen belong to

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
    const key = identity(holdings);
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
        const inEur = amount => convertToEur(amount, hist.currency || 'EUR');
        const annualDiv = nativeDiv > 0 ? inEur(nativeDiv) : 0;
        if (annualDiv == null) return null;
        const rawYield = safe(hist.divYield);
        const divYield = rawYield > 1 ? rawYield / 100 : rawYield;
        const lastDivs = hist.dividends || [];
        const freq = hist.freq || 'freq_annual';

        return {
          name: h.name, sym, qty, val: safe(h.value), isin: h.isin,
          annualDiv, divYield, lastDivs: lastDivs.slice(0, 4),
          yearly: (hist.yearly || []).map(p => ({ date: p.date, amount: inEur(p.amount) })),
          annualTotal: qty * annualDiv, freq
        };
      });
      if (!alive) return;
      const filtered = results.filter(r => r && (r.annualTotal > 0 || r.lastDivs.length > 0));
      latest = { key, rows: filtered.sort((a, b) => b.annualTotal - a.annualTotal), failed: results.some(result => result === null) };
      setFailed(latest.failed);
      setDivData(latest.rows);
      setLoading(false);
      loaded.current = key;
    })();
    return () => { alive = false; };
  }, [holdings, isDemo, depotId]);

  const { totalAnnual, avgYield, monthlyDist, monthlyDetails, nextPayout } = useMemo(() => {
    const totalValue = (holdings || []).reduce((s, h) => s + safe(h.value), 0);
    const totalAnnual = divData.reduce((s, d) => s + safe(d.annualTotal), 0);
    const { monthly, details, next } = payoutCalendar(divData);
    return {
      totalAnnual,
      avgYield: totalValue > 0 ? (totalAnnual / totalValue) * 100 : 0,
      monthlyDist: monthly,
      monthlyDetails: details,
      nextPayout: next,
    };
  }, [divData, holdings]);

  return { divData, loading, failed, totalAnnual, avgYield, monthlyDist, monthlyDetails, nextPayout };
}
