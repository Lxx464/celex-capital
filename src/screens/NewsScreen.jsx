import { useState, useMemo } from 'react';
import { Newspaper, ExternalLink, RefreshCw } from 'lucide-react';
import { useLang } from '../context/LangCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { useNews } from '../lib/useNews';

import EmptyState from '../ui/EmptyState';
import AppleSpinner from '../ui/AppleSpinner';

export default function NewsScreen() {
  const t = useLang();
  const { holdings } = usePortfolio();
  const { portfolioNews, trendingNews, loading, refresh } = useNews(holdings);
  const [tag, setTag] = useState(null);

  const primary = portfolioNews.length ? portfolioNews : trendingNews;
  const rest = portfolioNews.length ? trendingNews : [];

  const tags = useMemo(
    () => [...new Set(portfolioNews.map(n => n.tag).filter(Boolean))].sort(),
    [portfolioNews]
  );

  const rows = useMemo(() => {
    const all = [...primary, ...rest];
    return tag ? all.filter(n => n.tag === tag) : all;
  }, [primary, rest, tag]);

  const age = ts => {
    if (!ts) return '';
    const m = Math.floor((Date.now() / 1000 - ts) / 60);
    if (m < 60) return t('ago_min', { n: m, m });
    if (m < 1440) return t('ago_hr', { n: Math.floor(m / 60) });
    return t('ago_days', { n: Math.floor(m / 1440) });
  };

  if (loading && !rows.length) return <div className="cx-empty"><AppleSpinner size={24} />{t('syncing_data')}</div>;
  if (!rows.length) {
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
        <h2 className="cx-panel__title">{t('nav_news')} · {rows.length}</h2>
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
          <button className="cx-iconbtn" onClick={refresh} aria-label={t('refresh')}>
            <RefreshCw size={14} strokeWidth={2} />
          </button>
        </div>
      </header>

      <ul className="s-news__list">
        {rows.map((n, i) => (
          <li key={n.url + i} className="s-news__row">
            <a className="s-news__link" href={n.url} target="_blank" rel="noopener noreferrer">
              <time className="s-news__age num">{age(n.ts)}</time>
              <span className="s-news__source">{n.source}</span>
              <span className="s-news__title">{n.title}</span>
              {n.tag && <span className="cx-tag s-news__tag">{n.tag}</span>}
              <ExternalLink size={12} strokeWidth={2} className="s-news__ext" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
