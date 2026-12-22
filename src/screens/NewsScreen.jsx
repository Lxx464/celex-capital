import { useState, useMemo, useEffect, useRef, useContext } from 'react';
import { Newspaper, ExternalLink, RefreshCw } from 'lucide-react';
import { isTyping, isControl, dialogOpen } from '../lib/keyboard';
import { useLang, LangCtx } from '../context/LangCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { useNews } from '../hooks/useNews';
import { direction, signedPct } from '../lib/portfolio';

import EmptyState from '../ui/EmptyState';
import DataState from '../components/DataState';
import FilterSummary from '../components/FilterSummary';
import { useWorkspaceState } from '../hooks/useWorkspaceState';
import SkeletonPanel from '../ui/Skeleton';
import SlideMark from '../ui/SlideMark';
import '../styles/06-screens/news.css';

const ARROW = { up: '↗', down: '↘', flat: '→' };
const LOCALE = { de: 'de-DE', en: 'en-GB', zh: 'zh-CN' };

/** Normalize timestamp to seconds (handles ms timestamps and numeric strings). */
function toSec(ts) {
  if (!ts) return 0;
  const num = typeof ts === 'string' ? Number(ts) : ts;
  if (!Number.isFinite(num) || num <= 0) return 0;
  return num > 1e11 ? Math.floor(num / 1000) : Math.floor(num);
}

/** Calendar day of a unix timestamp, YYYY-MM-DD in local time. */
function dayKey(ts) {
  const s = toSec(ts);
  if (!s) return '';
  const d = new Date(s * 1000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Ticker tag that carries the holding's day move: `NVDA ↗ +2,10 %`. */
function HoldingTag({ tag, pct, active, onClick }) {
  const dir = pct === undefined || pct === null ? null : direction(pct);
  return (
    <span
      role="button"
      tabIndex={-1}
      className={`cx-tag s-news__tag${dir ? ' s-news__tag--' + dir : ''}${active ? ' is-active' : ''}`}
      onClick={onClick}
    >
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
  const lang = useContext(LangCtx);
  const { holdings } = usePortfolio();
  const { portfolioNews, trendingNews, loading, failed, refresh, read, markRead } = useNews(holdings);
  const [tag, setTag] = useWorkspaceState('news.tag', null, v => v === null || (typeof v === 'string' && v.length <= 100));
  const [cursor, setCursor] = useState(-1);   // keyboard row, -1 = none
  const listRef = useRef(null);
  const byKeyboard = useRef(false);   // only j / k may scroll to the row, never the pointer

  // Day change per holding so a headline reads with its price context.
  const pctByKey = useMemo(() => {
    const m = {};
    (holdings || []).forEach(h => { m[h.isin || h.name] = h.livePct; });
    return m;
  }, [holdings]);

  // Tag → headline count, for the filter chips.
  const tagCounts = useMemo(() => {
    const m = {};
    portfolioNews.forEach(n => { if (n.tag) m[n.tag] = (m[n.tag] || 0) + 1; });
    return m;
  }, [portfolioNews]);
  const tags = useMemo(() => Object.keys(tagCounts).sort(), [tagCounts]);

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

  // Flat row order for the keyboard cursor, matching render order.
  const flat = useMemo(() => groups.flatMap(g => g.rows), [groups]);

  // Re-evaluate relative time every 30 s so elapsed timestamps update live.
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick(n => n + 1), 30000);
    return () => clearInterval(id);
  }, []);

  // Day label above the first row of each calendar day inside a group.
  const todayKey = dayKey(Date.now() / 1000);
  const yesterdayKey = dayKey(Date.now() / 1000 - 86400);
  const dayLabel = ts => {
    const k = dayKey(ts);
    if (!k) return '';
    if (k === todayKey) return t('today_lbl');
    if (k === yesterdayKey) return t('yesterday_lbl');
    const s = toSec(ts);
    return new Date(s * 1000).toLocaleDateString(LOCALE[lang] || 'de-DE', { weekday: 'short', day: 'numeric', month: 'short' });
  };

  const openRow = n => { markRead(n.url); if (!n.demo) window.open(n.url, '_blank', 'noopener,noreferrer'); };

  // j / k move the cursor, Enter opens, Escape clears. Inert while typing.
  useEffect(() => {
    const onKey = e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isTyping(document.activeElement) || dialogOpen()) return;
      if (!flat.length) return;
      if (e.key === 'j' || e.key === 'k') {
        e.preventDefault();
        byKeyboard.current = true;
        setCursor(c => (e.key === 'j' ? Math.min(flat.length - 1, c + 1) : Math.max(0, c - 1)));
      } else if (e.key === 'Enter' && cursor >= 0 && flat[cursor] && !isControl(document.activeElement)) {
        e.preventDefault();
        openRow(flat[cursor]);
      } else if (e.key === 'Escape' && cursor >= 0) {
        setCursor(-1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
     
  }, [flat, cursor]);

  useEffect(() => { setCursor(-1); }, [tag]);
  useEffect(() => {
    if (cursor < 0 || !listRef.current || !byKeyboard.current) return;
    byKeyboard.current = false;
    listRef.current.querySelector('.s-news__row.is-cursor')?.scrollIntoView({ block: 'nearest' });
  }, [cursor]);

  const age = ts => {
    const s = toSec(ts);
    if (!s) return '';
    const diffSec = Math.floor(Date.now() / 1000 - s);
    if (diffSec < 60) return t('ago_just_now');
    const m = Math.floor(diffSec / 60);
    if (m < 60) return t('ago_min', { n: m, m });
    const h = Math.floor(m / 60);
    if (h < 24) return t('ago_hr', { n: h, h });
    const d = Math.floor(h / 24);
    if (d === 1) return t('ago_day_one') || t('ago_days', { n: 1, d: 1 });
    return t('ago_days', { n: d, d });
  };

  if (loading && !total) return <SkeletonPanel variant="rows" count={6} label={`${t('nav_news')}: ${t('data_loading')}`} />;
  if (!total) {
    return (
      <><DataState failed={failed} empty={!failed} label={t('nav_news')} /><FilterSummary shown={total} total={portfolioNews.length + trendingNews.length} filters={[tag]} onClear={() => setTag(null)} /><EmptyState
        icon={Newspaper}
        title={t('empty_news_title')}
        hint={t(failed ? 'data_retry' : 'empty_news_hint')}
        actionLabel={t('empty_action_refresh')}
        actionId="news-refresh"
        onAction={refresh}
      /></>
    );
  }

  return (
    <section className="cx-panel s-news">
      <DataState loading={loading} failed={failed} label={t('nav_news')} />
      <header className="cx-panel__head">
        <h2 className="cx-panel__title">
          {t('nav_news')} · {total}
          {unread > 0 && <span className="s-news__unread">{t('news_unread', { n: unread })}</span>}
        </h2>
        <div className="u-row s-news__filters">
          {tags.length > 0 && (
            <div className="cx-seg">
              <button className={`cx-seg__btn${!tag ? ' cx-seg__btn--on' : ''}`} onClick={() => setTag(null)}>
                {!tag && <SlideMark id="news-tag" />}
                {t('show_all')}
              </button>
              {tags.slice(0, 6).map(x => (
                <button key={x} className={`cx-seg__btn${tag === x ? ' cx-seg__btn--on' : ''}`} onClick={() => setTag(x)}>
                  {tag === x && <SlideMark id="news-tag" />}
                  {x}<span className="s-news__chip-count num">{tagCounts[x]}</span>
                </button>
              ))}
            </div>
          )}
          <button id="news-refresh" className={`cx-iconbtn${loading ? ' is-busy' : ''}`} onClick={refresh} aria-label={t('refresh')} disabled={loading}>
            <RefreshCw size={14} strokeWidth={2} />
          </button>
        </div>
      </header>
      <FilterSummary shown={total} total={portfolioNews.length + trendingNews.length} filters={[tag]} onClear={() => setTag(null)} />

      <div ref={listRef}>
      {groups.map((g, gi) => (
        <div key={g.id} className="s-news__group">
          <div className="s-news__group-head">
            <span className="s-news__group-dot" aria-hidden="true" />
            <span className="s-news__group-index num">{String(gi + 1).padStart(2, '0')}</span>
            <span className="s-news__group-label">{g.label}</span>
            <span className="s-news__group-count num">· {g.rows.length}</span>
          </div>
          <ul className="s-news__list">
            {g.rows.map((n, i) => {
              const idx = flat.indexOf(n);
              const newDay = i === 0 || dayKey(n.ts) !== dayKey(g.rows[i - 1].ts);
              return [
                newDay && (
                  <li key={'day' + n.url + i} className="s-news__day" aria-hidden="true">{dayLabel(n.ts)}</li>
                ),
                <li
                  key={n.url + i}
                  className={`s-news__row${read.has(n.url) ? ' is-read' : ''}${cursor === idx ? ' is-cursor' : ''}`}
                  onMouseEnter={() => { byKeyboard.current = false; setCursor(idx); }}
                >
                  <a
                    className="s-news__link"
                    href={n.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={e => { if (n.demo) e.preventDefault(); markRead(n.url); }}
                    onAuxClick={() => markRead(n.url)}
                  >
                    <time className="s-news__age num">{age(n.ts)}</time>
                    <span className="s-news__source">{n.source}</span>
                    <span className="s-news__title">{n.title}</span>
                    {n.tag && (
                      <HoldingTag
                        tag={n.tag}
                        pct={pctByKey[n.key]}
                        active={tag === n.tag}
                        onClick={e => { e.preventDefault(); e.stopPropagation(); setTag(tag === n.tag ? null : n.tag); }}
                      />
                    )}
                    <ExternalLink size={12} strokeWidth={2} className="s-news__ext" />
                  </a>
                </li>,
              ];
            })}
          </ul>
        </div>
      ))}
      </div>
    </section>
  );
}
