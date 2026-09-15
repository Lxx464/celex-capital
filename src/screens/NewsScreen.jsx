import { useState, useMemo } from 'react';
import { Newspaper, ExternalLink, RefreshCw } from 'lucide-react';
import { useLang } from '../context/LangCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { useNews } from '../lib/useNews';
import { direction, signedPct } from '../lib/portfolio';

import EmptyState from '../ui/EmptyState';
import AppleSpinner from '../ui/AppleSpinner';

const ARROW = { up: '↗', down: '↘', flat: '→' };

/** Ticker tag that carries the holding's day move: `NVDA ↗ +2,10 %`. */
function HoldingTag({ tag, pct }) {
  const dir = pct === undefined || pct === null ? null : direction(pct);
  return (
    <span className={`cx-tag s-news__tag${dir ? ' s-news__tag--' + dir : ''}`}>
      {tag}
      {dir && (
        <span className="s-news__tag-delta num">
          <span aria-hidden="true">{ARROW[dir]}</span>{signedPct(pct, 1)}
        </span>
      )}
    </span>
  );
}

export default function NewsScreen() {
  const t = useLang();
  const { holdings } = usePortfolio();
  const { portfolioNews, trendingNews, loading, refresh, read, markRead } = useNews(holdings);
  const [tag, setTag] = useState(null);

  // Day change per holding so a headline reads with its price context.
  const pctByKey = useMemo(() => {
    const m = {};
    (holdings || []).forEach(h => { m[h.isin || h.name] = h.livePct; });
    return m;
  }, [holdings]);

  const tags = useMemo(
    () => [...new Set(portfolioNews.map(n => n.tag).filter(Boolean))].sort(),
    [portfolioNews]
  );

  const groups = useMemo(() => {
    const p = tag ? portfolioNews.filter(n => n.tag === tag) : portfolioNews;
    const m = tag ? [] : trendingNews;
    return [
      { id: 'portfolio', label: t('news_group_portfolio'), rows: p },
      { id: 'market', label: t('news_group_market'), rows: m },
    ].filter(g => g.rows.length);
  }, [portfolioNews, trendingNews, tag, t]);

  const total = groups.reduce((s, g) => s + g.rows.length, 0);
  const unread = groups.reduce((s, g) => s + g.rows.filter(n => !read.has(n.url)).length, 0);

  const age = ts => {
    if (!ts) return '';
    const m = Math.floor((Date.now() / 1000 - ts) / 60);
    if (m < 1) return t('ago_just_now');
    if (m < 60) return t('ago_min', { n: m });
    if (m < 1440) return t('ago_hr', { n: Math.floor(m / 60) });
    return t('ago_days', { n: Math.floor(m / 1440) });
  };

  if (loading && !total) return <div className="cx-empty"><AppleSpinner size={24} />{t('syncing_data')}</div>;
  if (!total) {
    return (
      <EmptyState
        icon={Newspaper}
        title={t('empty_news_title')}
        hint={t('empty_news_hint')}
        actionLabel={t('empty_action_refresh')}
        onAction={refresh}
      />
    );
  }

  return (
    <section className="cx-panel">
      <header className="cx-panel__head">
        <h2 className="cx-panel__title">
          {t('nav_news')} · {total}
          {unread > 0 && <span className="s-news__unread">{t('news_unread', { n: unread })}</span>}
        </h2>
        <div className="u-row s-news__filters">
          {tags.length > 0 && (
            <div className="cx-seg">
              <button className={`cx-seg__btn${!tag ? ' cx-seg__btn--on' : ''}`} onClick={() => setTag(null)}>
                {t('show_all')}
              </button>
              {tags.slice(0, 6).map(x => (
                <button key={x} className={`cx-seg__btn${tag === x ? ' cx-seg__btn--on' : ''}`} onClick={() => setTag(x)}>
                  {x}
                </button>
              ))}
            </div>
          )}
          <button className={`cx-iconbtn${loading ? ' is-busy' : ''}`} onClick={refresh} aria-label={t('refresh')} disabled={loading}>
            <RefreshCw size={14} strokeWidth={2} />
          </button>
        </div>
      </header>

      {groups.map((g, gi) => (
        <div key={g.id} className="s-news__group">
          <div className="s-news__group-head">
            <span className="s-news__group-dot" aria-hidden="true" />
            <span className="s-news__group-index num">{String(gi + 1).padStart(2, '0')}</span>
            <span className="s-news__group-label">{g.label}</span>
            <span className="s-news__group-count num">· {g.rows.length}</span>
          </div>
          <ul className="s-news__list">
            {g.rows.map((n, i) => (
              <li key={n.url + i} className={`s-news__row${read.has(n.url) ? ' is-read' : ''}`}>
                <a
                  className="s-news__link"
                  href={n.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => markRead(n.url)}
                  onAuxClick={() => markRead(n.url)}
                >
                  <time className="s-news__age num">{age(n.ts)}</time>
                  <span className="s-news__source">{n.source}</span>
                  <span className="s-news__title">{n.title}</span>
                  {n.tag && <HoldingTag tag={n.tag} pct={pctByKey[n.key]} />}
                  <ExternalLink size={12} strokeWidth={2} className="s-news__ext" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
