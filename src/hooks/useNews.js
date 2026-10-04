import { useState, useEffect, useCallback, useMemo, useContext } from 'react';
import { safeUrl } from '../lib/utils';
import { fetchWithTimeout, parallelMap } from '../lib/market';
import { usePortfolio } from '../context/PortfolioCtx';
import { LangCtx } from '../context/LangCtx';
import { mkT } from '../data/translations';

const CACHE_PREFIX = 'news_v1:';
const CACHE_TTL_MS = 10 * 60 * 1000;
const READ_KEY = 'news_read_v1';
const READ_CAP = 500;

function readCache(key) {
  try {
    const raw = sessionStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const c = JSON.parse(raw);
    return Date.now() - c.ts < CACHE_TTL_MS ? c : null;
  } catch { return null; }
}

function writeCache(key, portfolioNews, trendingNews) {
  try { sessionStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ ts: Date.now(), portfolioNews, trendingNews })); } catch {}
}

function loadRead() {
  try { return new Set(JSON.parse(localStorage.getItem(READ_KEY) || '[]')); } catch { return new Set(); }
}

/**
 * Portfolio and market news, deduplicated.
 *
 * Keyed on the holding identities, not the holdings array: the enriched
 * array is rebuilt on every price tick and must not refetch the feed.
 * Results are cached per portfolio for ten minutes in sessionStorage;
 * `refresh` bypasses the cache. Read state lives in localStorage so a
 * row the user already opened stays dimmed across visits.
 */
export function useNews(holdings) {
  const { isDemo } = usePortfolio();
  const lang = useContext(LangCtx);
  const t = useMemo(() => mkT(lang), [lang]);
  const key = useMemo(
    () => (holdings || []).map(h => h.isin || h.name).sort().join('|'),
    [holdings]
  );
  const [portfolioNews, setPortfolioNews] = useState([]);
  const [trendingNews, setTrendingNews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [read, setRead] = useState(loadRead);

  useEffect(() => {
    if (!key) return;
    if (isDemo) {
      setFailed(false);
      setPortfolioNews([1, 2, 3].map((i) => ({ kind: 'portfolio', demo: true, key: holdings[0]?.isin, title: t('demo_news_' + i), url: '#demo-news-' + i, source: t('sample_data'), ts: 1790985600, tag: 'DEMO' })));
      setTrendingNews([]);
      setLoading(false);
      return;
    }
    let alive = true;

    const cached = refreshKey === 0 ? readCache(key) : null;
    if (cached) {
      setFailed(false);
      setPortfolioNews(cached.portfolioNews);
      setTrendingNews(cached.trendingNews);
      return;
    }

    setLoading(true);
    (async () => {
      let failures = 0;
      const symbols = (holdings || []).map(h => {
        const cached = localStorage.getItem('isin_' + (h.isin || h.name));
        const sym = (cached && cached !== '__NONE__') ? cached : h.name;
        return {
          key: h.isin || h.name,
          sym,
          display: h.liveSymbol || h.symbol || h.name.split(' ')[0],
        };
      });

      const perHolding = await parallelMap(symbols, 4, async s => {
        try {
        const r = await fetchWithTimeout(
          `/yf1/v1/finance/search?q=${encodeURIComponent(s.sym)}&quotesCount=0&newsCount=3`
        );
        if (!r.ok) throw Error();
        const d = await r.json();
        if (!Array.isArray(d.news)) throw Error();
        return (d.news || []).map(n => ({
          kind: 'portfolio',
          key: s.key,
          title: n.title || '',
          url: safeUrl(n.link || n.url) || '#',
          source: n.publisher || '',
          ts: n.providerPublishTime || (n.pubDate ? Math.floor(new Date(n.pubDate).getTime() / 1000) : 0) || 0,
          tag: s.display,
        }));
        } catch { failures++; return []; }
      });
      const pNews = perHolding.flat().filter(Boolean);

      const tNews = [];
      try {
        const tr = await fetchWithTimeout(
          `/yf1/v1/finance/search?q=Market%20News&quotesCount=0&newsCount=15`
        );
        if (tr.ok) {
          const td = await tr.json();
          (td.news || []).forEach(n => tNews.push({
            kind: 'market',
            title: n.title || '',
            url: safeUrl(n.link || n.url) || '#',
            source: n.publisher || '',
            ts: n.providerPublishTime || (n.pubDate ? Math.floor(new Date(n.pubDate).getTime() / 1000) : 0) || 0,
          }));
        } else failures++;
      } catch { failures++; }

      if (!alive) return;

      const dedupedP = [...new Map(pNews.map(n => [n.title, n])).values()]
        .sort((a, b) => b.ts - a.ts).slice(0, 25);

      const pTitles = new Set(dedupedP.map(n => n.title));
      const dedupedT = [...new Map(tNews.map(n => [n.title, n])).values()]
        .filter(n => !pTitles.has(n.title))
        .sort((a, b) => b.ts - a.ts).slice(0, 10);

      setPortfolioNews(dedupedP);
      setTrendingNews(dedupedT);
      setLoading(false);
      setFailed(failures > 0);
      if (!failures) writeCache(key, dedupedP, dedupedT);
    })();

    return () => { alive = false; };
    // `holdings` is read inside but the identity key is the real input.
     
  }, [key, refreshKey, isDemo, t]);

  const refresh = useCallback(() => setRefreshKey(n => n + 1), []);

  const markRead = useCallback(url => {
    setRead(prev => {
      if (prev.has(url)) return prev;
      const next = new Set(prev);
      next.add(url);
      const arr = [...next];
      const trimmed = arr.length > READ_CAP ? arr.slice(arr.length - READ_CAP) : arr;
      try { localStorage.setItem(READ_KEY, JSON.stringify(trimmed)); } catch {}
      return new Set(trimmed);
    });
  }, []);

  return { portfolioNews, trendingNews, loading, failed, refresh, read, markRead };
}
