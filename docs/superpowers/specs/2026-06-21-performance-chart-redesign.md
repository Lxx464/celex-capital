# Performance Chart Redesign

**Date:** 2026-06-21  
**Scope:** `PerformanceChart.jsx` + `style.css` — History sub-tab only  
**Files touched:** `src/components/PerformanceChart.jsx`, `style.css`

---

## Goal

Bring `PerformanceChart` into DS v1 compliance by moving all inline style objects to named CSS classes in `style.css`. Add a zero-baseline reference line in comparison mode as a small functional improvement.

---

## Changes

### `style.css` — New classes

**Loading / empty states**
```css
.chart-loading {
  padding: 40px 0;
  text-align: center;
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--text-secondary);
  letter-spacing: 0.14em;
  text-transform: uppercase;
}
.chart-empty { /* identical */ }
```

**Header sub-groups**
```css
.chart-header__left  { /* flex column, nothing extra */ }
.chart-header__right { display: flex; flex-direction: column; align-items: flex-end; gap: 8px; }
.chart-compare       { display: flex; align-items: center; gap: 6px; font-size: 11px; }
.chart-compare__lbl  { color: var(--text-secondary); }
```

**chart-pct sub-label for benchmark**
```css
.chart-pct { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.chart-pct__bench { color: var(--text-secondary); font-weight: 400; font-size: 11px; display: inline-flex; align-items: center; gap: 6px; }
```

**Tooltip**
```css
.chart-tooltip {
  position: absolute;
  top: 84px;
  right: 24px;           /* default: right-anchored */
  background: rgba(9,12,24,0.85);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-md);
  padding: 10px 14px;
  z-index: 10;
  box-shadow: 0 8px 32px rgba(0,0,0,0.24);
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
.chart-tooltip__row   { display: flex; align-items: center; gap: 8px; }
.chart-tooltip__dot   { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }
.chart-tooltip__label { font-size: 11px; color: var(--text-secondary); font-weight: 500; }
.chart-tooltip__val   { font-size: 12px; font-weight: 700; color: var(--text-primary); font-family: var(--font-mono); }
```

**Coverage footnote**
```css
.chart-coverage {
  font-family: var(--font-mono);
  font-size: 9px;
  letter-spacing: 0.1em;
  color: var(--text-secondary);
  text-transform: uppercase;
  padding-top: 6px;
}
```

**SVG date labels**
```css
.chart-date-label { font-family: var(--font-mono); font-size: 10px; fill: var(--text-secondary); }
```

**Zero-baseline (compare mode)**  
No CSS needed — rendered as an SVG `<line>` with inline presentation attributes (stroke is a CSS variable reference, which SVG presentation attributes support via `style={}`; use className approach instead).

Actually: add a CSS class for the zero line:
```css
.chart-zero-line { stroke: var(--border-strong); stroke-opacity: 0.6; stroke-width: 1; stroke-dasharray: 3,4; }
```
Applied as `<line className="chart-zero-line" ...>`.

---

### `PerformanceChart.jsx` — Changes

1. Replace loading div's inline `style={{...}}` with `className="chart-loading"`
2. Replace empty div's inline `style={{...}}` with `className="chart-empty"`
3. Remove inline `style={{ marginBottom: 12 }}` from `.chart-header` (move margin to CSS)
4. Wrap left header group in `<div className="chart-header__left">` (no extra style needed)
5. Wrap right header group in `<div className="chart-header__right">` replacing the inline-styled div
6. Replace compare row's inline flex div with `<div className="chart-compare">`; compare label gets `className="chart-compare__lbl"`
7. Move benchmark spinner inline style override (`width:8, height:8, borderWidth:1`) to `.chart-compare .ins-spinner` CSS rule
8. Replace `.chart-pct` span's inline wrapper style with `className="chart-pct"` (already class) and add `className="chart-pct__bench"` to the benchmark sub-span
9. Replace entire tooltip `<div style={{...}}>` with `<div className={...}>` using `.chart-tooltip` + `.chart-tooltip--left` modifier based on `x(hoveredIdx) > W / 2`
10. Replace tooltip inner elements' inline styles with `.chart-tooltip__date`, `.chart-tooltip__row`, `.chart-tooltip__dot`, `.chart-tooltip__label`, `.chart-tooltip__val`
11. For dot color (up/down or secondary), use inline `style={{ background: color }}` only for the dynamic color value — class handles the rest
12. Replace coverage footnote inline style with `className="chart-coverage"`
13. Replace SVG `<text>` `fontFamily="monospace"` with `className="chart-date-label"` (remove `fontSize` and `fill` attributes too — CSS handles them)
14. Add zero-baseline line in compare mode: `{isCompareActive && <line className="chart-zero-line" x1="0" y1={y(0).toFixed(1)} x2={W} y2={y(0).toFixed(1)} />}` — render before the area polygon so it sits behind the chart fill

---

## Out of Scope

- Chart data logic, fetching, alignment algorithms
- SVG geometry, polyline/polygon points calculation
- Range pill behavior
- Benchmark selector behavior
- Hover/touch interaction logic
- i18n strings (no new strings)
- Light mode (tokens apply automatically)
