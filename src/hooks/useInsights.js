import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  fetchWithTimeout, countryFromISIN, getRegionalBreakdown,
  ETF_DOMICILE, sectorFromName, isinToSymbol, parallelMap,
} from '../lib/market';
import { safe } from '../lib/utils';
import { usePortfolio } from '../context/PortfolioCtx';

const CACHE_KEY = 'sector_data_v3';

/**
 * Sector and region resolution, lifted out of AnalyseTab so the
 * Allocation screen can own the view and nothing else.
 */
export function useInsights(holdings) {
  const { isDemo } = usePortfolio();
  const portfolioKey = JSON.stringify((holdings || []).map(h => [h.isin || h.name, safe(h.value)]));
  const [sectors, setSectors] = useState({});
  const [countries, setCountries] = useState({});
  const [loading, setLoading] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!holdings || !holdings.length) return;
    if (isDemo) {
      const demoSectors = {}, demoCountries = {};
      holdings.forEach(h => {
        const sector = sectorFromName(h.name) || (h.type === 'ETF' ? 'ETF' : 'Unknown');
        const country = countryFromISIN(h.isin) || 'r_others';
        demoSectors[sector] = (demoSectors[sector] || 0) + safe(h.value);
        demoCountries[country] = (demoCountries[country] || 0) + safe(h.value);
      });
      setSectors(demoSectors);
      setCountries(demoCountries);
      setLoading(false);
      return;
    }
    let alive = true;
    setLoading(true);

    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const p = JSON.parse(cached);
        if (p.portfolioKey === portfolioKey) {
          setSectors(p.sectors || {});
          setCountries(p.countries || {});
          setLoading(false);
        }
      }
    } catch {}

    (async () => {
      const symList = [];
      const symValue = {};

      await parallelMap(holdings, 5, async h => {
        let sym = h.quoteSymbol || localStorage.getItem('isin_' + (h.isin || h.name));
        if (!sym || sym === '__NONE__') sym = await isinToSymbol(h.isin || h.wkn || h.name);
        if (sym && sym !== '__NONE__') {
          symList.push({ sym, isin: h.isin || '' });
          symValue[sym] = (symValue[sym] || 0) + safe(h.value);
        }
      });

      // No symbols resolved — classify by name so sectors is never blank.
      if (!symList.length) {
        const fallback = {};
        holdings.forEach(h => {
          const isEtf = h.isin && ETF_DOMICILE.has(h.isin.slice(0, 2).toUpperCase());
          const key = sectorFromName(h.name) || (h.type === 'ETF' || isEtf ? 'ETF' : '');
          if (key) fallback[key] = (fallback[key] || 0) + safe(h.value);
        });
        if (alive) {
          if (Object.keys(fallback).length) setSectors(fallback);
          setLoading(false);
        }
        return;
      }

      const symsStr = symList.map(x => encodeURIComponent(x.sym)).join(',');
      const batch = {};
      try {
        const r = await fetchWithTimeout(
          `/yf1/v7/finance/quote?symbols=${symsStr}&lang=en&region=US`
        );
        if (r.ok) {
          const j = await r.json();
          (j?.quoteResponse?.result || []).forEach(q => {
            const sector = q.sectorDisp || q.sector || '';
            batch[q.symbol] = { sector, industry: q.industryDisp || q.industry || '', quoteType: q.quoteType || '' };
            try { localStorage.setItem('sec_cache_' + q.symbol, sector); } catch {}
          });
        }
      } catch {}
      if (!alive) return;

      const sec = {}, cnt = {};
      holdings.forEach(h => {
        const isin = h.isin || '';
        const sym = localStorage.getItem('isin_' + (isin || h.name)) || '';
        const v = safe(h.value);
        const d = sym ? (batch[sym] || {}) : {};
        const nameSector = sectorFromName(h.name);
        const isEtf = (isin.length >= 2 && ETF_DOMICILE.has(isin.slice(0, 2).toUpperCase())) || h.type === 'ETF';
        const key = (d.sector && d.sector !== 'N/A' ? d.sector : '') || nameSector
          || (d.quoteType === 'ETF' || isEtf ? 'ETF' : '');
        if (key) sec[key] = (sec[key] || 0) + v;
        const country = countryFromISIN(isin);
        if (country && !isEtf) cnt[country] = (cnt[country] || 0) + v;
        else if (isEtf) cnt.r_etf = (cnt.r_etf || 0) + v;
      });

      setSectors(sec);
      setCountries(cnt);
      setLoading(false);
      try { localStorage.setItem(CACHE_KEY, JSON.stringify({ sectors: sec, countries: cnt, portfolioKey })); } catch {}
    })();

    return () => { alive = false; };
  }, [holdings, reload, isDemo, portfolioKey]);

  const enriched = useMemo(() => (holdings || []).map(h => {
    const sym = localStorage.getItem('isin_' + (h.isin || h.name)) || '';
    const cachedSector = sym ? localStorage.getItem('sec_cache_' + sym) : '';
    const isEtf = h.isin && ETF_DOMICILE.has(h.isin.slice(0, 2).toUpperCase());
    return {
      ...h,
      sym,
      sector: cachedSector || sectorFromName(h.name) || (h.type === 'ETF' || isEtf ? 'ETF' : '') || 'Other',
      country: countryFromISIN(h.isin || ''),
      regionBreakdown: getRegionalBreakdown(h.name, isEtf ? 'r_etf' : countryFromISIN(h.isin || '')),
    };
  }), [holdings, sectors]);

  const regions = useMemo(() => {
    const map = {};
    (holdings || []).forEach(h => {
      const v = safe(h.value);
      const isEtf = (h.isin && ETF_DOMICILE.has(h.isin.slice(0, 2).toUpperCase())) || h.type === 'ETF';
      const breakdown = getRegionalBreakdown(h.name, isEtf ? 'r_etf' : countryFromISIN(h.isin || ''));
      Object.entries(breakdown).forEach(([reg, pct]) => {
        map[reg] = (map[reg] || 0) + v * pct;
      });
    });
    return map;
  }, [holdings]);

  const refresh = useCallback(() => {
    try { localStorage.removeItem(CACHE_KEY); } catch {}
    setSectors({});
    setCountries({});
    setReload(n => n + 1);
  }, []);

  return { sectors, countries, regions, enriched, loading, refresh };
}

/**
 * Turn a {label: value} map into ranked segments. Categorical colours are
 * assigned in fixed order and never cycled — everything past the palette
 * folds into a single "Other" bucket rather than repeating a hue.
 * Five hues: a sixth distinct, non-purple, non-red/green colour does not
 * exist at the required separation, so slice 6+ is "Other".
 */
export const CAT_COLORS = ['var(--cat-1)', 'var(--cat-2)', 'var(--cat-3)', 'var(--cat-4)', 'var(--cat-5)'];

export function toSegments(map, labelFn, limit = CAT_COLORS.length) {
  const entries = Object.entries(map || {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((s, [, v]) => s + v, 0) || 1;

  const head = entries.slice(0, limit).map(([key, val], i) => ({
    key, label: labelFn(key), val, pct: (val / total) * 100, color: CAT_COLORS[i],
  }));

  const rest = entries.slice(limit);
  if (rest.length) {
    const val = rest.reduce((s, [, v]) => s + v, 0);
    head.push({ key: '__other__', label: labelFn('alloc_other_categories'), val, pct: (val / total) * 100, color: 'var(--cat-other)', isOther: true });
  }
  return head;
}
