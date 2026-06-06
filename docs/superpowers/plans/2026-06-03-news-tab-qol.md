# News Tab QoL Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Optimize the News tab with fetch improvements, ticker filter pills, a breaking-news toggle, thumbnail support, manual refresh, and removal of the hardcoded macro section.

**Architecture:** Three files change: `translations.js` gets three new keys, `style.css` gets new pill/thumbnail/refresh rules, and `NewsTab.jsx` gets new state, revised fetch logic, and updated JSX. No new files, no new abstractions.

**Tech Stack:** React 18 hooks, plain JavaScript, single global `style.css`, Docker multi-stage build.

> No automated test suite — verification is visual via the deployed app.

---

### Task 1: Add translation keys

**Files:**
- Modify: `src/lib/translations.js`

- [ ] **Step 1: Add keys to the `de` block**

Find the line in the `de` block that contains `news_empty`:
```js
news_empty: 'Keine News — erst Refresh im Portfolio-Tab',
```
After it, add:
```js
news_filter_all: 'Alle', news_filter_breaking: 'Breaking', news_refresh: 'Aktualisieren',
```

- [ ] **Step 2: Add keys to the `en` block**

Find the line in the `en` block that contains `news_empty`:
```js
news_empty: 'No news — press Refresh in Portfolio tab first',
```
After it, add:
```js
news_filter_all: 'All', news_filter_breaking: 'Breaking', news_refresh: 'Refresh',
```

- [ ] **Step 3: Add keys to the `zh` block**

Find the line in the `zh` block that contains `news_empty`:
```js
news_empty: '无新闻 — 请先在投资组合标签中刷新',
```
After it, add:
```js
news_filter_all: '全部', news_filter_breaking: '突发', news_refresh: '刷新',
```

---

### Task 2: Add CSS rules

**Files:**
- Modify: `style.css`

- [ ] **Step 1: Add news filter and refresh styles**

First, replace the existing `.news-feed-header` rule (around line 884):
```css
/* old: */
.news-feed-header { margin-bottom: 24px; border-bottom: 1px solid var(--rule); padding-bottom: 12px; }
/* replace with: */
.news-feed-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; border-bottom: 1px solid var(--rule); padding-bottom: 12px; }
```

Then find the existing `.chart-pill--on` rule (around line 1074). After the chart pill block, append:

```css
/* News tab controls */
.news-refresh-btn { background: none; border: none; cursor: pointer; color: var(--fg-mute); font-size: 16px; padding: 2px 8px; border-radius: var(--radius-sm); transition: color 0.15s; }
.news-refresh-btn:hover { color: var(--fg); }
.news-filter-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; flex-wrap: wrap; }
.news-filter-pills { display: flex; gap: 4px; flex-wrap: wrap; }
.news-breaking-toggle { display: flex; gap: 4px; flex-shrink: 0; }
.news-filter-pill { font-family: var(--mono); font-size: 11px; font-weight: 500; padding: 4px 10px; border-radius: 20px; border: 1px solid transparent; background: var(--bg-sub); color: var(--fg-inactive); cursor: pointer; transition: color 0.15s, background 0.15s; }
.news-filter-pill:hover { color: var(--fg); }
.news-filter-pill--on { background: var(--fg); color: var(--bg) !important; box-shadow: 0 1px 4px rgba(0,0,0,0.15); }
.n-card-thumb { float: right; margin: 0 0 8px 12px; width: 56px; height: 56px; border-radius: var(--radius-sm); object-fit: cover; flex-shrink: 0; }
```

---

### Task 3: Rewrite NewsTab.jsx

**Files:**
- Modify: `src/components/NewsTab.jsx`

- [ ] **Step 1: Replace the entire file with the new implementation**

```jsx
import { useState, useEffect } from 'react';
import { useLang } from '../context/LangCtx';
import { fetchWithTimeout } from '../lib/market';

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
        <span className="n-card-link-txt">{t('read_more')} →</span>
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

  const SIX_HOURS = 21600;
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
            <button className="news-refresh-btn" onClick={() => setRefreshKey(k => k + 1)} title={t('news_refresh')}>↻</button>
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
```

---

### Task 4: Build and deploy

- [ ] **Step 1: Build**

```bash
cd /home/luca/Dokumente/Docker/celex-release && docker build -t celex-release:v66 .
```

Expected: `✓ built in ...ms`

- [ ] **Step 2: Deploy**

```bash
docker stop celex-release && docker rm celex-release && docker run -d --name celex-release --network sunshineelaskreativwelt_sunshineelas-network celex-release:v66
```

- [ ] **Step 3: Verify**

Open https://celexstrategy.com, navigate to the News tab. Confirm:
- No macro section in sidebar
- `↻` refresh button visible in feed header
- Ticker filter pills appear when portfolio news is loaded
- `All / Breaking` toggle appears next to ticker pills
- Thumbnail images appear on cards that have them
- Clicking `Breaking` hides articles older than 6 hours
