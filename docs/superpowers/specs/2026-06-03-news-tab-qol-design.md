# Design: News Tab QoL Improvements

**Date:** 2026-06-03  
**Status:** Approved

## Summary

Optimize the News tab with practical QoL improvements: remove the hardcoded macro section, fetch news for all holdings, add a manual refresh button, ticker filter pills, a breaking-news toggle, and thumbnail image support.

## Changes

### `src/components/NewsTab.jsx`

- **Remove** macro placeholder section (`news-macro-placeholder`, hardcoded Interest Rates/Inflation/Gold rows)
- **Fetch all holdings** — remove `holdings.slice(0, 8)`, use full `holdings` array
- **`refreshKey` state** (number, default 0) — increment on refresh button click, added to `useEffect` deps to re-trigger fetch
- **`activeTag` state** (string | null, default null) — set by clicking a tag pill; null = show all
- **`newsFilter` state** (`'all'` | `'breaking'`, default `'all'`) — `'breaking'` filters to articles where `Date.now()/1000 - ts <= 21600` (6 hours)
- **Thumbnail** — in the fetch loop, read `n.thumbnail?.resolutions?.[0]?.url` and store as `thumb` on the news object; pass to `NewsCard` and render as a small image
- **Deduplication** — before setting `trendingNews`, filter out titles that already appear in `portfolioNews`
- **Filter controls layout:**
  - Row 1: feed title left, `↻` refresh button right
  - Row 2 (only when `portfolioNews.length > 0`): tag pills left-aligned, `All / Breaking` segmented toggle right-aligned
- **`displayNews`** applies both `activeTag` and `newsFilter` filters client-side on `portfolioNews` before rendering

### `src/lib/translations.js`

Add to `de`, `en`, `zh` blocks:
- `news_filter_all`: `'Alle'` / `'All'` / `'全部'`
- `news_filter_breaking`: `'Breaking'` / `'Breaking'` / `'突发'`
- `news_refresh`: `'Aktualisieren'` / `'Refresh'` / `'刷新'`

### `style.css`

- `.news-filter-row` — flex row, space-between, align-center, margin-bottom
- `.news-filter-pills` — flex, gap 4px, flex-wrap
- `.news-filter-pill` / `.news-filter-pill--on` — same pattern as `.chart-pill` / `.chart-pill--on`
- `.news-breaking-toggle` — segmented control, same pattern as settings segmented control
- `.n-card-thumb` — `56×56px`, `border-radius: var(--radius-sm)`, `object-fit: cover`, float right, margin-left 12px, only rendered when `thumb` is present

## Scope

3 files changed. No new files, no new abstractions. Client-side filtering only — no additional API calls on filter/tag change.
