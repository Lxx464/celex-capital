import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  fetchWithTimeout, countryFromISIN, getRegionalBreakdown,
  ETF_DOMICILE, sectorFromName, symbolOf, knownSymbol, parallelMap,
} from '../lib/market';
import { safe } from '../lib/utils';
import { usePortfolio } from '../context/PortfolioCtx';

const CACHE_KEY = 'sector_data_v4';

const isEtf = h => h.type === 'ETF' || ETF_DOMICILE.has((h.isin || '').slice(0, 2).toUpperCase());

/** One answer for the bars and the list behind them; nothing is left out silently. */
const sectorOf = (h, fromQuote = '') =>
  (fromQuote && fromQuote !== 'N/A' ? fromQuote : '') || sectorFromName(h.name) || (isEtf(h) ? 'ETF' : 'Other');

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
  const loaded = useRef(null);   // the positions the sectors on screen belong to

  useEffect(() => {
    if (!holdings || !holdings.length) return;
    if (isDemo) {
      loaded.current = null;
      const demoSectors = {}, demoCountries = {};
      holdings.forEach(h => {
        const sector = sectorOf(h);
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
    // Prices change every minute; the spinner is for other positions only.
    const key = holdings.map(h => h.isin || h.name).join('|');
    if (loaded.current !== key) setLoading(true);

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
      const symByHolding = new Map();

      await parallelMap(holdings, 5, async h => {
        const sym = await symbolOf(h);
        if (sym) { symList.push(sym); symByHolding.set(h, sym); }
      });

      // No symbols resolved — classify by name so sectors is never blank.
      if (!symList.length) {
        const fallback = {};
        holdings.forEach(h => {
          const key = sectorOf(h);
          fallback[key] = (fallback[key] || 0) + safe(h.value);
        });
        if (alive) {
          loaded.current = key;
          setSectors(fallback);
          setLoading(false);
        }
        return;
      }

      const symsStr = symList.map(encodeURIComponent).join(',');
      const batch = {};
      try {
        const r = await fetchWithTimeout(
          `/yf1/v7/finance/quote?symbols=${symsStr}&lang=en&region=US`
        );
        if (r.ok) {
          const j = await r.json();
          (j?.quoteResponse?.result || []).forEach(q => {
            const sector = q.sectorDisp || q.sector || '';
            batch[q.symbol] = { sector };
            try { localStorage.setItem('sec_cache_' + q.symbol, sector); } catch {}
          });
        }
      } catch {}
      if (!alive) return;

      const sec = {}, cnt = {};
      holdings.forEach(h => {
        const v = safe(h.value);
        const key = sectorOf(h, batch[symByHolding.get(h)]?.sector);
        sec[key] = (sec[key] || 0) + v;
        const country = countryFromISIN(h.isin || '');
        if (country && !isEtf(h)) cnt[country] = (cnt[country] || 0) + v;
        else if (isEtf(h)) cnt.r_etf = (cnt.r_etf || 0) + v;
      });

      loaded.current = key;
      setSectors(sec);
      setCountries(cnt);
      setLoading(false);
      try { localStorage.setItem(CACHE_KEY, JSON.stringify({ sectors: sec, countries: cnt, portfolioKey })); } catch {}
    })();

    return () => { alive = false; };
  }, [holdings, reload, isDemo, portfolioKey]);

  const enriched = useMemo(() => (holdings || []).map(h => {
    const sym = isDemo ? '' : knownSymbol(h);
    const cachedSector = sym ? localStorage.getItem('sec_cache_' + sym) : '';
    return {
      ...h,
      sym,
      sector: sectorOf(h, cachedSector),
      country: countryFromISIN(h.isin || ''),
      regionBreakdown: getRegionalBreakdown(h.name, isEtf(h) ? 'r_etf' : countryFromISIN(h.isin || '')),
    };
  }), [holdings, sectors, isDemo]);

  const regions = useMemo(() => {
    const map = {};
    (holdings || []).forEach(h => {
      const v = safe(h.value);
      const breakdown = getRegionalBreakdown(h.name, isEtf(h) ? 'r_etf' : countryFromISIN(h.isin || ''));
      Object.entries(breakdown).forEach(([reg, pct]) => {
        map[reg] = (map[reg] || 0) + v * pct;
      });
    });
    return map;
  }, [holdings]);

  const refresh = useCallback(() => {
    loaded.current = null;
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
 * `colors` ({key: colour}) pins known keys to a colour of their own.
 */
export const CAT_COLORS = ['var(--cat-1)', 'var(--cat-2)', 'var(--cat-3)', 'var(--cat-4)', 'var(--cat-5)'];

export function toSegments(map, labelFn, { limit = CAT_COLORS.length, colors = {} } = {}) {
  const entries = Object.entries(map || {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((s, [, v]) => s + v, 0) || 1;

  const head = entries.slice(0, limit).map(([key, val], i) => ({
    key, label: labelFn(key), val, pct: (val / total) * 100, color: colors[key] || CAT_COLORS[i],
  }));

  const rest = entries.slice(limit);
  if (rest.length) {
    const val = rest.reduce((s, [, v]) => s + v, 0);
    head.push({ key: '__other__', label: labelFn('alloc_other_categories'), val, pct: (val / total) * 100, color: 'var(--cat-other)', isOther: true });
  }
  return head;
}
