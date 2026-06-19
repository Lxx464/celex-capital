# Insights Sub-View Redesign

**Date:** 2026-06-19  
**Scope:** `AnalyseTab` → Insights (einblicke) sub-view only  
**Files touched:** `InsightDonut.jsx`, `InsightSection.jsx`, `AnalyseTab.jsx`, `style.css`

---

## Goal

Redesign the insights sub-view (asset allocation, sectors, regions) to use the Celex DS v1 design system more intentionally. Replace the current equal-weight 3-column donut grid with a two-tier hierarchy: a featured hero card for asset allocation, and compact secondary cards for sectors and regions.

---

## Layout

Two-tier structure, stacked vertically:

**Tier 1 — Hero card (full width)**
- Asset Allocation
- Internal layout: flex row, `gap: 40px`, `align-items: flex-start`
- Left column: 200px donut (`ins-hero__donut`)
- Right column: bar rows (`ins-hero__content`)
- Card eyebrow header (icon + uppercase title + spinner) above the flex row, separated by a `1px solid var(--border)` hairline

**Tier 2 — 2-column secondary grid**
- Sectors (left) + Regions (right)
- Same `.cx-card` base, compact padding (`20px 24px`)
- 130px donut per card

**Drilldown table** — appears below both tiers on segment selection, same position as today, restyled.

---

## Visual Treatment

### Hero card
- Wrapper: `.cx-card` + `ins-section--hero`, padding `28px 32px`
- Donut: 200px, stroke width 4px wider on active segment (24px → 28px)
- Donut center: tertiary mono label (12px), primary mono percentage (22px / 600), secondary mono value (10px, privacy-blurred). When nothing is selected, shows the label text only (same behavior as current).
- Bar fill height: 7px (up from 5px)
- Active bar row: `background: var(--signal-soft)`, `border-left: 2px solid var(--signal)`, `padding-left: 10px`
- Inactive bar rows: `opacity: 0.35`

### Secondary cards
- Wrapper: `.cx-card` + `ins-section--secondary`, padding `20px 24px`
- Donut: 130px, unchanged stroke weights
- Bar rows: `gap: 10px` (vs current 14px), fill height 5px (unchanged)

### Drilldown
- Keep `.card.animate-slide` wrapper
- Breadcrumb separator: replace `<ChevronRight>` icon with a `/` text character in `var(--text-tertiary)`
- Close button: `.cx-btn .cx-btn--ghost .cx-btn--sm` (no change needed, already correct)

### Refresh button
- Replace ad-hoc `.ins-refresh-btn` with `.cx-btn .cx-btn--ghost .cx-btn--sm` + inline `RefreshCw` icon

### Motion
- Hero card bar rows: wrap in `.animate-stagger` on mount
- No new keyframes

---

## Component Changes

### `InsightDonut.jsx`
- Add optional `size` prop (default `110`)
- Scale `width`, `height`, `viewBox`, `r`, `cx`, `cy` from `size`:
  - `r = size * 0.39`, `cx = cy = size / 2`, `circ = 2 * Math.PI * r`
- Scale center text font sizes proportionally:
  - Label: `Math.max(9, size * 0.09)px`
  - Percentage: `Math.max(14, size * 0.18)px`
  - Value: `Math.max(8, size * 0.08)px`
- Active segment stroke: `size * 0.22` (vs default `size * 0.18`)

### `InsightSection.jsx`
- Add optional `hero` boolean prop (default `false`)
- When `hero`:
  - Root element: `ins-section ins-section--hero glow-card`
  - Render a header row (icon + title + spinner) above a `ins-hero__body` flex container
  - Left column (`ins-hero__donut`): `<InsightDonut size={200} />`
  - Right column (`ins-hero__content`): bar rows
- When not `hero`:
  - Root element: `ins-section ins-section--secondary glow-card`
  - Existing layout unchanged (donut + bars stacked)

### `AnalyseTab.jsx`
- Pass `hero` to the first `InsightSection` (asset allocation)
- Wrap the insights output: hero card first (full width), then a `ins-secondary-grid` div containing sectors + regions
- Remove the `insights-grid` wrapper from around all three (it no longer applies to the hero)

### `style.css`
New rules to add:

```css
/* Hero card */
.ins-section--hero { padding: 0; }
.ins-section--hero .ins-section__head {
  padding: 16px 24px;
  border-bottom: 1px solid var(--border);
  margin-bottom: 0;
}
.ins-hero__body {
  display: flex;
  gap: 40px;
  align-items: flex-start;
  padding: 28px 32px;
}
.ins-hero__donut { flex-shrink: 0; }
.ins-hero__content { flex: 1; min-width: 0; }

/* Secondary cards */
.ins-section--secondary { padding: 20px 24px; }
.ins-section--secondary .ins-bars { gap: 10px; }

/* Secondary grid */
.ins-secondary-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
  margin-bottom: 24px;
}
@media (max-width: 768px) { .ins-secondary-grid { grid-template-columns: 1fr; } }

/* Active/inactive bar rows */
.ins-bar-row--active {
  background: var(--signal-soft);
  border-left: 2px solid var(--signal);
  padding-left: 10px;
  border-radius: var(--radius-xs);
}
.ins-bar-row--inactive { opacity: 0.35; }

/* Hero bar fill height */
.ins-section--hero .ins-bar-track { height: 7px; }

/* Remove stale .ins-refresh-btn — replaced by .cx-btn */
```

Update `.insights-grid`: no longer wraps all three cards; replaced by direct stacking + `.ins-secondary-grid`.

---

## Out of Scope

- History (PerformanceChart) and Simulation sub-views: untouched
- Sub-tab navigation bar: untouched
- Drilldown table logic: unchanged
- Data fetching / caching: unchanged
- i18n keys: no new strings needed
