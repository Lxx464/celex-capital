# Performance Chart Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move all inline styles in `PerformanceChart.jsx` to named CSS classes in `style.css`, fix SVG font-family, and add a zero-baseline line in comparison mode.

**Architecture:** Two-file change only. CSS classes added to the chart section of `style.css`. `PerformanceChart.jsx` updated to reference those classes. No data logic changes.

**Tech Stack:** React 18, plain CSS, SVG

## Global Constraints

- Surgical edits only — touch only what needs to change
- CSS variables for all colors — never hardcode hex in JS/JSX
- No inline style objects for layout — all layout/visual styles move to `style.css`
- Dynamic values (color based on up/down, tooltip position side) may use minimal inline `style={}` ONLY for the single dynamic value (e.g. `style={{ background: color }}`), not for the surrounding layout
- No new packages
- No changes to data logic, chart geometry calculations, or hover/touch interaction logic
- All existing classes (`.chart-wrap`, `.chart-header`, `.chart-val`, `.chart-pct`, `.chart-pills`, `.chart-pill`, `.chart-pill--on`, `.chart-svg`) remain unchanged

---

### Task 1: Add chart CSS classes to style.css

**Files:**
- Modify: `style.css` (chart section, around lines 1585–1629)

**Interfaces:**
- Produces: `.chart-loading`, `.chart-empty`, `.chart-header__left`, `.chart-header__right`, `.chart-compare`, `.chart-compare__lbl`, `.chart-pct__bench`, `.chart-tooltip`, `.chart-tooltip--left`, `.chart-tooltip__date`, `.chart-tooltip__row`, `.chart-tooltip__dot`, `.chart-tooltip__label`, `.chart-tooltip__val`, `.chart-coverage`, `.chart-date-label`, `.chart-zero-line`, `.chart-compare .ins-spinner`

- [ ] **Step 1: Locate the chart CSS block**

Find the existing chart section in `style.css`. It starts around:
```css
.chart-wrap { position: relative; padding: 20px 24px 16px; }
```

- [ ] **Step 2: Add new classes after `.chart-svg` rule**

Append after `@keyframes chartFadeIn { ... }` and `.chart-svg { animation: chartFadeIn 0.28s ease; }`:

```css
.chart-loading,
.chart-empty {
  padding: 40px 0;
  text-align: center;
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--text-secondary);
  letter-spacing: 0.14em;
  text-transform: uppercase;
}
.chart-header__left { flex: 1 1 auto; }
.chart-header__right { display: flex; flex-direction: column; align-items: flex-end; gap: 8px; }
.chart-compare { display: flex; align-items: center; gap: 6px; font-size: 11px; }
.chart-compare__lbl { color: var(--text-secondary); }
.chart-compare .ins-spinner { width: 8px; height: 8px; border-width: 1px; }
.chart-pct { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.chart-pct__bench { color: var(--text-secondary); font-weight: 400; font-size: 11px; display: inline-flex; align-items: center; gap: 6px; }
.chart-tooltip {
  position: absolute;
  top: 84px;
  right: 24px;
  background: rgba(9, 12, 24, 0.85);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-md);
  padding: 10px 14px;
  z-index: 10;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.24);
  pointer-events: none;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.chart-tooltip--left { right: auto; left: 24px; }
.chart-tooltip__date {
  font-size: 9px; font-weight: 700;
  color: var(--text-tertiary);
  text-transform: uppercase;
  font-family: var(--font-mono);
  letter-spacing: 0.05em;
}
.chart-tooltip__row  { display: flex; align-items: center; gap: 8px; }
.chart-tooltip__dot  { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }
.chart-tooltip__label { font-size: 11px; color: var(--text-secondary); font-weight: 500; }
.chart-tooltip__val  { font-size: 12px; font-weight: 700; color: var(--text-primary); font-family: var(--font-mono); }
.chart-coverage {
  font-family: var(--font-mono);
  font-size: 9px;
  letter-spacing: 0.1em;
  color: var(--text-secondary);
  text-transform: uppercase;
  padding-top: 6px;
}
.chart-date-label { font-family: var(--font-mono); font-size: 10px; fill: var(--text-secondary); }
.chart-zero-line { stroke: var(--border-strong); stroke-opacity: 0.6; stroke-width: 1; stroke-dasharray: 3,4; }
```

- [ ] **Step 3: Update existing `.chart-header` margin**

The existing `.chart-header` has `margin-bottom: 16px`. The JSX overrides this with `style={{ marginBottom: 12 }}`. Update the CSS rule to use 12px so the inline override can be removed:

Find:
```css
.chart-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 16px; gap: 12px; }
```
Change to:
```css
.chart-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 12px; gap: 12px; }
```

Also update `.chart-pct` if it already has a rule — it's currently just `font-family` and `font-size`:
```css
.chart-pct { font-family: var(--font-mono); font-size: 12px; margin-top: 4px; display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
```
(Merge the display/flex properties into the existing rule rather than having two `.chart-pct` rules.)

- [ ] **Step 4: Commit**

```bash
git add style.css
git commit -m "feat(chart): add CSS classes for performance chart DS v1 compliance"
```

---

### Task 2: Update PerformanceChart.jsx to use CSS classes

**Files:**
- Modify: `src/components/PerformanceChart.jsx`

**Interfaces:**
- Consumes: All classes from Task 1 (`.chart-loading`, `.chart-empty`, `.chart-tooltip`, `.chart-tooltip--left`, `.chart-tooltip__date`, `.chart-tooltip__row`, `.chart-tooltip__dot`, `.chart-tooltip__label`, `.chart-tooltip__val`, `.chart-header__left`, `.chart-header__right`, `.chart-compare`, `.chart-compare__lbl`, `.chart-pct__bench`, `.chart-coverage`, `.chart-date-label`, `.chart-zero-line`)

- [ ] **Step 1: Fix loading and empty state returns**

Replace:
```jsx
if (loading) return <div style={{ padding:'40px 0',textAlign:'center',fontFamily:'var(--font-mono)',fontSize:'10px',color:'var(--text-secondary)',letterSpacing:'.14em',textTransform:'uppercase' }}>{t('chart_loading')}</div>;
if (!data.length) return <div style={{ padding:'32px 0',textAlign:'center',fontFamily:'var(--font-mono)',fontSize:'10px',color:'var(--text-secondary)',letterSpacing:'.14em',textTransform:'uppercase' }}>{t('chart_empty')}</div>;
```
With:
```jsx
if (loading) return <div className="chart-loading">{t('chart_loading')}</div>;
if (!data.length) return <div className="chart-empty">{t('chart_empty')}</div>;
```

- [ ] **Step 2: Fix chart-header**

Replace:
```jsx
<div className="chart-header" style={{ marginBottom: 12 }}>
  <div>
```
With:
```jsx
<div className="chart-header">
  <div className="chart-header__left">
```
And close the matching `</div>` with `</div>` (no change needed there, just remove the stray `<div>` wrapper becoming `<div className="chart-header__left">`).

Replace the right-side header div:
```jsx
<div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
```
With:
```jsx
<div className="chart-header__right">
```

- [ ] **Step 3: Fix compare row**

Replace:
```jsx
<div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '11px' }}>
  <span style={{ color: 'var(--text-secondary)' }}>{t('comp_lbl') || 'Compare:'}</span>
  {loadingBenchmark && <span className="ins-spinner" style={{ width: 8, height: 8, borderWidth: 1, marginRight: 2 }} />}
```
With:
```jsx
<div className="chart-compare">
  <span className="chart-compare__lbl">{t('comp_lbl') || 'Compare:'}</span>
  {loadingBenchmark && <span className="ins-spinner" />}
```
(The `.chart-compare .ins-spinner` rule in CSS sizes it to 8×8px and 1px border-width. Remove the inline style entirely.)

Also remove `style={{ margin: 0 }}` from the benchmark pills wrapper:
```jsx
<div className="chart-pills" style={{ margin: 0 }}>
```
→
```jsx
<div className="chart-pills">
```

And remove inline `style={{ padding: '2px 8px', fontSize: '10px' }}` from each benchmark pill button:
```jsx
<button 
  key={b.id} 
  className={`chart-pill${selectedBenchmark===b.id?' chart-pill--on':''}`} 
  style={{ padding: '2px 8px', fontSize: '10px' }}
  onClick={() => setSelectedBenchmark(b.id)}
>
```
→
```jsx
<button 
  key={b.id} 
  className={`chart-pill chart-pill--sm${selectedBenchmark===b.id?' chart-pill--on':''}`}
  onClick={() => setSelectedBenchmark(b.id)}
>
```
And add to CSS in Task 1: `.chart-pill--sm { padding: 2px 8px; font-size: 10px; }` — add this to the Task 1 CSS block.

Actually, simpler: keep the modifier separate. Just add `.chart-pill--sm { padding: 2px 8px; font-size: 10px; }` to the CSS in Task 1 step 2, and update Task 2 step 3 accordingly.

- [ ] **Step 4: Fix chart-pct benchmark sub-span**

Replace:
```jsx
<span style={{ color: 'var(--text-secondary)', fontWeight: '400', fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
  <span style={{ opacity: 0.5 }}>•</span> vs. {BENCHMARKS.find(...}
</span>
```
With:
```jsx
<span className="chart-pct__bench">
  <span style={{ opacity: 0.5 }}>•</span> vs. {BENCHMARKS.find(b => b.id === selectedBenchmark)?.label}: {benchPct >= 0 ? '+' : ''}{benchPct.toFixed(2)}%
</span>
```
(The bullet `•` opacity is a single decorative value — one inline style is acceptable here.)

- [ ] **Step 5: Fix tooltip**

Replace the entire tooltip `<div style={{...}}>` block:
```jsx
{hoveredIdx !== null && chartPoints[hoveredIdx] && (
  <div style={{
    position: 'absolute',
    top: '84px',
    left: x(hoveredIdx) > W / 2 ? '24px' : 'auto',
    right: x(hoveredIdx) > W / 2 ? 'auto' : '24px',
    ...
  }}>
    <span style={{ fontSize: '9px', fontWeight: 700, color: 'var(--text-tertiary)', textTransform: 'uppercase', fontFamily: 'var(--font-mono)', letterSpacing: '0.05em' }}>
      {fmtDate(chartPoints[hoveredIdx].ts)}
    </span>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: color }} />
      <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 500 }}>Portfolio:</span>
      <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
        ...
      </span>
    </div>
    {isCompareActive && benchPoints.find(pt => pt.index === hoveredIdx) && (
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--text-secondary)' }} />
        <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 500 }}>
          {BENCHMARKS.find(b => b.id === selectedBenchmark)?.label}:
        </span>
        <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
          ...
        </span>
      </div>
    )}
  </div>
)}
```
With:
```jsx
{hoveredIdx !== null && chartPoints[hoveredIdx] && (
  <div className={`chart-tooltip${x(hoveredIdx) > W / 2 ? ' chart-tooltip--left' : ''}`}>
    <span className="chart-tooltip__date">
      {fmtDate(chartPoints[hoveredIdx].ts)}
    </span>
    <div className="chart-tooltip__row">
      <span className="chart-tooltip__dot" style={{ background: color }} />
      <span className="chart-tooltip__label">Portfolio:</span>
      <span className="chart-tooltip__val">
        {isCompareActive ? (
          `${chartPoints[hoveredIdx].plotVal >= 0 ? '+' : ''}${chartPoints[hoveredIdx].plotVal.toFixed(2)}%`
        ) : (
          <span style={maskStyle(isPrivacyMode)}>{fmt(chartPoints[hoveredIdx].originalVal)}</span>
        )}
      </span>
    </div>
    {isCompareActive && benchPoints.find(pt => pt.index === hoveredIdx) && (
      <div className="chart-tooltip__row">
        <span className="chart-tooltip__dot" style={{ background: 'var(--text-secondary)' }} />
        <span className="chart-tooltip__label">
          {BENCHMARKS.find(b => b.id === selectedBenchmark)?.label}:
        </span>
        <span className="chart-tooltip__val">
          {`${benchPoints.find(pt => pt.index === hoveredIdx).plotVal >= 0 ? '+' : ''}${benchPoints.find(pt => pt.index === hoveredIdx).plotVal.toFixed(2)}%`}
        </span>
      </div>
    )}
  </div>
)}
```

- [ ] **Step 6: Add zero-baseline line in SVG**

Inside the `<svg>` element, right after `<defs>...</defs>` and BEFORE the `<polygon>` area fill:

```jsx
{isCompareActive && (
  <line className="chart-zero-line" x1="0" y1={y(0).toFixed(1)} x2={W} y2={y(0).toFixed(1)} />
)}
```

This renders behind the area fill. Only visible when `isCompareActive` is true (percentage chart mode).

- [ ] **Step 7: Fix SVG date labels**

Replace:
```jsx
<text x="2" y={H-2} fontFamily="monospace" fontSize="10" fill="var(--text-secondary)">{fmtDate(data[0].ts)}</text>
<text x={W-2} y={H-2} fontFamily="monospace" fontSize="10" fill="var(--text-secondary)" textAnchor="end">{fmtDate(data[data.length-1].ts)}</text>
```
With:
```jsx
<text x="2" y={H-2} className="chart-date-label">{fmtDate(data[0].ts)}</text>
<text x={W-2} y={H-2} className="chart-date-label" textAnchor="end">{fmtDate(data[data.length-1].ts)}</text>
```

- [ ] **Step 8: Fix coverage footnote**

Replace:
```jsx
{coverage < 100 && (
  <div style={{ fontFamily:'var(--font-mono)',fontSize:'9px',letterSpacing:'.1em',color:'var(--text-secondary)',textTransform:'uppercase',paddingTop:6 }}>
    {t('coverage')}: {coverage}% ({Math.round(holdings.length * coverage / 100)}/{holdings.length})
  </div>
)}
```
With:
```jsx
{coverage < 100 && (
  <div className="chart-coverage">
    {t('coverage')}: {coverage}% ({Math.round(holdings.length * coverage / 100)}/{holdings.length})
  </div>
)}
```

- [ ] **Step 9: Visual check**

Run the dev server (`npm run dev`) and navigate to Analytics → History.
- Empty state: should show mono uppercase "NO HISTORY DATA" text (same as before, but from CSS)
- If demo data is available: verify chart renders, tooltip appears on hover, range pills work, benchmark comparison shows the zero-baseline line when a benchmark is selected.

- [ ] **Step 10: Commit**

```bash
git add src/components/PerformanceChart.jsx
git commit -m "feat(chart): replace inline styles with CSS classes, add zero-baseline in compare mode"
```

---

## Note on `.chart-pill--sm`

Add `.chart-pill--sm { padding: 2px 8px; font-size: 10px; }` to Task 1's CSS block (after `.chart-pill--on`). The benchmark pills use this smaller variant.
