import { useState, useEffect } from 'react';
import { useLang } from '../context/LangCtx';
import { fetchWithTimeout } from '../lib/market';
import { RefreshCw, ArrowRight } from 'lucide-react';

function NewsCard({ n, fmtAge, t }) {
  return (
    <a className="news-card-new" href={n.url} target="_blank" rel="noopener noreferrer">
      <div className="n-card-header">
        <div className="n-card-source-row">
          <span className="n-card-source">{n.source}</span>
          <span className="n-card-dot">•</span>
          <span className="n-card-age">{fmtAge(n.ts)}</span>
        </div>
        {n.tag && <span className="n-card-badge">{n.tag}</span>}
      </div>
      {n.thumb && <img className="n-card-thumb" src={n.thumb} alt="" loading="lazy" />}
      <div className="n-card-title">{n.title}</div>
      {n.snippet && <div className="n-card-snippet">{n.snippet}</div>}
      <div className="n-card-footer">
        <span className="n-card-link-txt">{t('read_more')} <ArrowRight size={12} /></span>
      </div>
    </a>
  );
}

export default function NewsTab({ holdings }) {
  const t = useLang();
  const [portfolioNews, setPortfolioNews] = useState([]);
  const [trendingNews, setTrendingNews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [activeTag, setActiveTag] = useState(null);
  const [newsFilter, setNewsFilter] = useState('all');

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
      setActiveTag(null);
      setLoading(false);
    })();

    return () => { alive = false; };
  }, [holdings, refreshKey]);

  const fmtAge = ts => {
    if (!ts) return '';
    const m = Math.floor((Date.now() / 1000 - ts) / 60);
    if (m < 60) return t('ago_min', { n: m });
    if (m < 1440) return t('ago_hr', { n: Math.floor(m / 60) });
    return t('ago_days', { n: Math.floor(m / 1440) });
  };

  if (loading && !portfolioNews.length && !trendingNews.length)
    return <div className="tab-loading shell">{t('syncing_data')}</div>;

  const displayNews = portfolioNews.length > 0 ? portfolioNews : trendingNews;
  const displayTrending = portfolioNews.length > 0 ? trendingNews : [];

  if (!displayNews.length) return <div className="tab-loading shell">{t('news_empty')}</div>;

  const SIX_HOURS = 7200;
  const tags = portfolioNews.length > 0
    ? [...new Set(portfolioNews.map(n => n.tag).filter(Boolean))]
    : [];

  const filtered = displayNews
    .filter(n => !activeTag || n.tag === activeTag)
    .filter(n => newsFilter === 'all' || (Date.now() / 1000 - n.ts) <= SIX_HOURS);

  return (
    <div className="shell tab-content">
      <div className="news-terminal-grid">
        <div className="news-main-column animate-slide">
          <div className="news-feed-header">
            <span className="n-feed-title">{t('news_feed_title')}</span>
            <button className="news-refresh-btn" onClick={() => setRefreshKey(k => k + 1)} title={t('news_refresh')}><RefreshCw size={14} /></button>
          </div>
          {tags.length > 0 && (
            <div className="news-filter-row">
              <div className="news-filter-pills">
                <button
                  className={`news-filter-pill${!activeTag ? ' news-filter-pill--on' : ''}`}
                  onClick={() => setActiveTag(null)}
                >{t('news_filter_all')}</button>
                {tags.map(tag => (
                  <button
                    key={tag}
                    className={`news-filter-pill${activeTag === tag ? ' news-filter-pill--on' : ''}`}
                    onClick={() => setActiveTag(tag)}
                  >{tag}</button>
                ))}
              </div>
              <div className="news-breaking-toggle">
                <button
                  className={`news-filter-pill${newsFilter === 'all' ? ' news-filter-pill--on' : ''}`}
                  onClick={() => setNewsFilter('all')}
                >{t('news_filter_all')}</button>
                <button
                  className={`news-filter-pill${newsFilter === 'breaking' ? ' news-filter-pill--on' : ''}`}
                  onClick={() => setNewsFilter('breaking')}
                >{t('news_filter_breaking')}</button>
              </div>
            </div>
          )}
          <div className="news-feed-stream animate-stagger">
            {filtered.length > 0
              ? filtered.map((n, i) => <NewsCard key={i} n={n} fmtAge={fmtAge} t={t} />)
              : <div className="tab-loading">{t('news_empty')}</div>
            }
          </div>
        </div>

        {displayTrending.length > 0 && (
          <div className="news-sidebar-column animate-slide" style={{ animationDelay: '0.1s' }}>
            <div className="news-feed-header">
              <span className="n-feed-title">{t('trending_news')}</span>
            </div>
            <div className="news-sidebar-list animate-stagger">
              {displayTrending.map((n, i) => (
                <a key={i} className="news-sidebar-item" href={n.url} target="_blank" rel="noopener noreferrer">
                  <div className="n-side-meta">
                    <span className="n-side-source">{n.source}</span>
                    <span className="n-side-age">{fmtAge(n.ts)}</span>
                  </div>
                  <div className="n-side-title">{n.title}</div>
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
