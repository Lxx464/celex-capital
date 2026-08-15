import { useState, useEffect, useCallback } from 'react';
import { fetchWithTimeout } from './market';

/** Portfolio and market news, deduplicated. Extracted from NewsTab. */
export function useNews(holdings) {
  const [portfolioNews, setPortfolioNews] = useState([]);
  const [trendingNews, setTrendingNews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!holdings || !holdings.length) return;
    let alive = true;
    setLoading(true);

    (async () => {
      const pNews = [];
      const symbols = holdings.map(h => ({
        sym: localStorage.getItem('isin_' + (h.isin || h.name)) || h.name,
        display: h.liveSymbol || h.symbol || h.name.split(' ')[0]
      }));

      for (const s of symbols) {
        try {
          const r = await fetchWithTimeout(
            `/yf1/v1/finance/search?q=${encodeURIComponent(s.sym)}&quotesCount=0&newsCount=3`
          );
          if (r.ok) {
            const d = await r.json();
            (d.news || []).forEach(n => pNews.push({
              title: n.title || '',
              url: n.link || n.url || '#',
              source: n.publisher || '',
              ts: n.providerPublishTime || 0,
              snippet: n.description || '',
              tag: s.display,
              thumb: n.thumbnail?.resolutions?.[0]?.url || null
            }));
          }
        } catch (e) {}
      }

      const tNews = [];
      try {
        const tr = await fetchWithTimeout(
          `/yf1/v1/finance/search?q=Market%20News&quotesCount=0&newsCount=15`
        );
        if (tr.ok) {
          const td = await tr.json();
          (td.news || []).forEach(n => tNews.push({
            title: n.title || '',
            url: n.link || n.url || '#',
            source: n.publisher || '',
            ts: n.providerPublishTime || 0
          }));
        }
      } catch (e) {}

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
    })();

    return () => { alive = false; };
  }, [holdings, refreshKey]);


  const refresh = useCallback(() => setRefreshKey(n => n + 1), []);
  return { portfolioNews, trendingNews, loading, refresh };
}
