# Insights Sub-View Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign the Insights sub-view (asset allocation / sectors / regions) with a two-tier hero + secondary-grid layout and full DS v1 visual treatment.

**Architecture:** Four surgical edits across two JSX components, one CSS file, and one parent. No new files. A `hero` boolean prop on `InsightSection` switches its internal layout; a `size` prop on `InsightDonut` scales SVG geometry. `AnalyseTab` wires them together.

**Tech Stack:** React 18, plain CSS (single `style.css`), Lucide icons, no new packages.

## Global Constraints

- All colors via CSS variables — never hardcode hex in JSX
- CSS changes in `style.css` only — no inline style objects for layout
- Every visible string must exist in `src/lib/translations.js` (de + en) — no new strings are added in this plan
- No new packages or dependencies
- Dark mode and light mode must both look correct
- Privacy blur (`maskStyle`) must remain applied to all monetary values

---

## File Map

| File | Change |
|---|---|
| `style.css` | Add hero card, secondary grid, active bar row CSS |
| `src/components/InsightDonut.jsx` | Add `size` prop, scale SVG geometry |
| `src/components/InsightSection.jsx` | Add `hero` prop, split render into hero/secondary layouts |
| `src/components/AnalyseTab.jsx` | Pass `hero` to first InsightSection, restructure grid wrapper |

---

### Task 1: Add CSS to style.css

**Files:**
- Modify: `style.css` (insights section, ~line 1663)

**Interfaces:**
- Produces: `.ins-section--hero`, `.ins-section--secondary`, `.ins-hero__body`, `.ins-hero__donut`, `.ins-hero__content`, `.ins-secondary-grid`, `.ins-bar-row--active` — all consumed by Tasks 3 and 4.

- [ ] **Step 1: Open style.css and locate the insights block**

Find the comment `/* ── Insight Sections (Analyse Tab) ──────────────────────────────────── */` around line 1663. All additions go after the existing `.ins-section` rule (line 1680).

- [ ] **Step 2: Add hero card layout rules**

After the `.ins-section` rule (line 1680), insert:

```css
/* Hero card — full-width featured layout */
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
```

- [ ] **Step 3: Add secondary card and grid rules**

Directly after the hero rules:

```css
/* Secondary cards — compact variant */
.ins-section--secondary { padding: 20px 24px; }
.ins-section--secondary .ins-bars { gap: 10px; }

/* Two-column grid for secondary cards */
.ins-secondary-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
  margin-bottom: 24px;
}
@media (max-width: 768px) { .ins-secondary-grid { grid-template-columns: 1fr; } }
```

- [ ] **Step 4: Add active bar row styles and hero bar height**

Directly after the secondary rules:

```css
/* Active/inactive bar row states */
.ins-bar-row--active {
  background: var(--signal-soft);
  border-left: 2px solid var(--signal);
  padding-left: 10px;
  border-radius: var(--radius-xs);
}

/* Hero bar track is taller */
.ins-section--hero .ins-bar-track { height: 7px; }
```

- [ ] **Step 5: Remove the stale `.ins-refresh-btn` rule**

Delete the existing `.ins-refresh-btn` and `.ins-refresh-btn:hover` rules (lines ~1704–1710). They will be replaced by `.cx-btn` usage in Task 4.

```css
/* DELETE these lines: */
.ins-refresh-btn {
  display: block; margin: 20px auto 0; padding: 8px 20px;
  background: none; border: 1px solid var(--border-strong); border-radius: var(--radius-sm);
  color: var(--text-secondary); font-size: var(--text-caption); font-weight: 600;
  cursor: pointer; transition: all var(--ease-out-soft) 160ms;
}
.ins-refresh-btn:hover { color: var(--text-primary); border-color: var(--text-secondary); }
```

- [ ] **Step 6: Verify no visual regressions**

Run `npm run dev`, navigate to the Insights sub-view. The current 3-column layout should be unchanged (no JSX has changed yet). Confirm no console errors.

- [ ] **Step 7: Commit**

```bash
git add style.css
git commit -m "feat(insights): add hero card and secondary grid CSS"
```

---

### Task 2: Update InsightDonut — size prop

**Files:**
- Modify: `src/components/InsightDonut.jsx`

**Interfaces:**
- Consumes: `segments`, `label`, `selectedKey`, `onSelectSegment` (unchanged)
- Produces: same API + new optional `size` prop (number, default `110`)

- [ ] **Step 1: Add size prop and derive SVG geometry**

Replace the constant declarations at the top of `InsightDonut` (lines 13–15):

```jsx
// Before:
const r = 43, cx = 55, cy = 55, circ = 2 * Math.PI * r, gap = 2;

// After:
export default function InsightDonut({ segments, label, selectedKey, onSelectSegment, size = 110 }) {
```

Then inside the function body, replace the constants:

```jsx
const r = Math.round(size * 0.39);
const cx = size / 2;
const cy = size / 2;
const circ = 2 * Math.PI * r;
const gap = 2;
const strokeNormal = 20;
const strokeActive = 24;
const dy = Math.sqrt(size / 110);
const textSizes = size >= 160
  ? { label: 12, pct: 22, val: 10 }
  : size >= 120
  ? { label: 11, pct: 20, val: 10 }
  : { label: 10, pct: 18, val: 9 };
```

- [ ] **Step 2: Update SVG element dimensions and text positions**

Update the SVG opening tag:

```jsx
<svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} shapeRendering="geometricPrecision" textRendering="optimizeLegibility" style={{ flexShrink: 0, cursor: 'pointer' }}>
```

Update the background circle stroke:

```jsx
<circle cx={cx} cy={cy} r={r} fill="none" style={{ stroke: 'var(--surface-card)' }} strokeWidth={strokeNormal} />
```

Update segment circles to use `strokeNormal` / `strokeActive`:

```jsx
<circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={s.color}
  strokeWidth={activeIdx === i ? strokeActive : strokeNormal}
  ...
/>
```

Update center text elements:

```jsx
<text x={cx} y={cy - Math.round(8 * dy)} textAnchor="middle" fontSize={textSizes.label} fill="var(--text-secondary)" letterSpacing=".08em" style={{ fontFamily: 'var(--font-mono)', textRendering: 'optimizeLegibility' }}>
  {seg ? seg.label.slice(0, 10) : label}
</text>
<text x={cx} y={cy + Math.round(10 * dy)} textAnchor="middle" fontSize={textSizes.pct} fontWeight="600" fill="var(--text-primary)" style={{ fontFamily: 'var(--font-mono)', textRendering: 'optimizeLegibility' }}>
  {seg ? `${seg.pct.toFixed(1)}%` : ''}
</text>
<text x={cx} y={cy + Math.round(26 * dy)} textAnchor="middle" fontSize={textSizes.val} fill="var(--text-secondary)" style={{ fontFamily: 'var(--font-mono)', textRendering: 'optimizeLegibility', ...maskStyle(isPrivacyMode) }}>
  {seg ? fmt(seg.val) : ''}
</text>
```

- [ ] **Step 3: Verify default size still matches current output**

Run `npm run dev`. Navigate to Insights. The 3 donuts should look identical to before (size prop defaults to 110, same values as the old constants).

- [ ] **Step 4: Commit**

```bash
git add src/components/InsightDonut.jsx
git commit -m "feat(insights): add size prop to InsightDonut for scalable geometry"
```

---

### Task 3: Update InsightSection — hero prop

**Files:**
- Modify: `src/components/InsightSection.jsx`

**Interfaces:**
- Consumes: `InsightDonut` with `size` prop (Task 2)
- Produces: same API + new optional `hero` boolean prop (default `false`)

- [ ] **Step 1: Add hero prop and BarRow active class**

In `InsightSection.jsx`, update `BarRow` to accept and apply the active class:

```jsx
// The BarRow className line (line 14):
// Before:
<div className={`ins-bar-row${inactive ? ' ins-bar-row--inactive' : ''}`} onClick={onClick}>

// After:
<div className={`ins-bar-row${active ? ' ins-bar-row--active' : ''}${inactive ? ' ins-bar-row--inactive' : ''}`} onClick={onClick}>
```

- [ ] **Step 2: Restructure InsightSection for hero vs secondary**

Replace the full `InsightSection` export with:

```jsx
export default function InsightSection({ icon, title, donutLabel, segments, showBars, loading, selectedKey, onSelectSegment, hero = false }) {
  const t = useLang();
  const hasActive = selectedKey !== undefined && selectedKey !== null && segments.some(s => s.key === selectedKey);

  const head = (
    <div className="ins-section__head">
      <span className="ins-section__icon">{icon}</span>
      <h2 className="ins-section__title">{title}</h2>
      {loading && <span className="ins-spinner" />}
    </div>
  );

  const bars = showBars && segments.length > 0 && (
    <div className="ins-bars">
      {segments.map((s, i) => {
        const isActive = s.key === selectedKey;
        const isInactive = hasActive && !isActive;
        return (
          <BarRow
            key={i}
            label={s.label}
            pct={s.pct}
            val={s.val}
            color={s.color}
            active={isActive}
            inactive={isInactive}
            onClick={() => { if (onSelectSegment) onSelectSegment(isActive ? null : s.key); }}
          />
        );
      })}
    </div>
  );

  const empty = loading ? (
    <div className="ins-skeleton">
      {[80, 60, 45, 30].map((w, i) => <div key={i} className="ins-skel-row" style={{ width: `${w}%` }} />)}
    </div>
  ) : (
    <div className="ins-empty">{t('no_data_hint')}</div>
  );

  if (hero) {
    return (
      <div className="ins-section ins-section--hero glow-card">
        {head}
        {segments.length > 0 ? (
          <div className="ins-hero__body">
            <div className="ins-hero__donut">
              <InsightDonut segments={segments} label={donutLabel} selectedKey={selectedKey} onSelectSegment={onSelectSegment} size={200} />
            </div>
            <div className="ins-hero__content">
              {bars}
            </div>
          </div>
        ) : empty}
      </div>
    );
  }

  return (
    <div className="ins-section ins-section--secondary glow-card">
      {head}
      {segments.length > 0 ? (
        <>
          <InsightDonut segments={segments} label={donutLabel} selectedKey={selectedKey} onSelectSegment={onSelectSegment} size={130} />
          {bars}
        </>
      ) : empty}
    </div>
  );
}
```

- [ ] **Step 3: Verify secondary cards still render**

Run `npm run dev`. Navigate to Insights. The 3 donuts should still look correct — no `hero` prop is passed yet so all three render as secondary. The donut size will be 130 (slightly larger than 110 current) — confirm it looks good.

- [ ] **Step 4: Commit**

```bash
git add src/components/InsightSection.jsx
git commit -m "feat(insights): add hero layout variant and active bar row state"
```

---

### Task 4: Wire AnalyseTab — hero card + new grid structure

**Files:**
- Modify: `src/components/AnalyseTab.jsx`

**Interfaces:**
- Consumes: `InsightSection` with `hero` prop (Task 3)

- [ ] **Step 1: Update the insights grid JSX in AnalyseTab**

Locate the `{activeView === 'einblicke' && (` block (line ~170). Replace the `<div className="insights-grid">` and its three `InsightSection` children with:

```jsx
{activeView === 'einblicke' && (
  <>
    <InsightSection
      hero
      icon={<PieChart size={14} />}
      title={t('asset_alloc')}
      donutLabel={t('alloc_lbl')}
      segments={assetSegs}
      showBars
      loading={false}
      selectedKey={selectedDrilldown?.type === 'asset' ? selectedDrilldown.key : null}
      onSelectSegment={(key) => setSelectedDrilldown(key ? { type: 'asset', key } : null)}
    />
    <div className="ins-secondary-grid">
      <InsightSection
        icon={<LayoutGrid size={14} />}
        title={t('sectors')}
        donutLabel={t('sector_lbl')}
        segments={sectorSegs}
        showBars
        loading={loadingInsights}
        selectedKey={selectedDrilldown?.type === 'sector' ? selectedDrilldown.key : null}
        onSelectSegment={(key) => setSelectedDrilldown(key ? { type: 'sector', key } : null)}
      />
      <InsightSection
        icon={<Globe size={14} />}
        title={t('regions')}
        donutLabel={t('region_lbl')}
        segments={regionSegs}
        showBars
        loading={loadingInsights}
        selectedKey={selectedDrilldown?.type === 'region' ? selectedDrilldown.key : null}
        onSelectSegment={(key) => setSelectedDrilldown(key ? { type: 'region', key } : null)}
      />
    </div>

    {/* Drilldown Table */}
    {selectedDrilldown && (
      <div className="card animate-slide ins-drilldown">
        <div className="ins-drilldown__head">
          <div className="ins-drilldown__breadcrumb">
            <span className="ins-drilldown__crumb-parent">
              {t(selectedDrilldown.type === 'sector' ? 'sectors' : selectedDrilldown.type === 'region' ? 'regions' : 'tab_portfolio')}
            </span>
            <span className="ins-drilldown__sep" style={{ color: 'var(--text-tertiary)', padding: '0 2px' }}>/</span>
            <span className="ins-drilldown__crumb-active">
              {fmtLabel(selectedDrilldown.key, t)}
            </span>
          </div>
          <button className="cx-btn cx-btn--ghost cx-btn--sm" onClick={() => setSelectedDrilldown(null)}>
            ✕ {t('clear_btn').split(' ')[0]}
          </button>
        </div>
        <div className="pm-table-wrap">
          <table className="pm-table">
            <thead>
              <tr>
                <th className="pm-th" style={{ width: '50%' }}>{t('col_pos')}</th>
                <th className="pm-th pm-th--r">{t('col_value')}</th>
                <th className="pm-th pm-th--r">{t('alloc_lbl')}</th>
              </tr>
            </thead>
            <tbody>
              {filteredHoldings.map((fh, idx) => {
                const valueInDrilldown = selectedDrilldown.type === 'region'
                  ? safe(fh.value) * (fh.regionBreakdown[selectedDrilldown.key] || 0)
                  : safe(fh.value);
                const pctOfDrilldown = (valueInDrilldown / drilldownTotalValue) * 100;
                return (
                  <tr key={idx} className="pm-row">
                    <td className="pm-td pm-td--name">
                      {fh.name}
                      <span className="pm-ticker-isin">{fh.isin || fh.sym || ''}</span>
                    </td>
                    <td className="pm-td pm-td--mono pm-td--r">
                      <span style={maskStyle(isPrivacyMode)}>{fmt(valueInDrilldown)}</span>
                    </td>
                    <td className="pm-td pm-td--mono pm-td--r" style={{ fontWeight: 700 }}>
                      {pctOfDrilldown.toFixed(1)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    )}

    {!loadingInsights && !selectedDrilldown && (sectorSegs.length > 0 || regionSegs.length > 0) && (
      <div className="ins-note">{t('sec_note')}</div>
    )}
    {!selectedDrilldown && (
      <button
        className="cx-btn cx-btn--ghost cx-btn--sm"
        style={{ display: 'flex', margin: '20px auto 0' }}
        onClick={() => {
          try { localStorage.removeItem('sector_data_v3'); } catch {}
          setSectors({});
          setCountries({});
          setReloadInsights(n => n + 1);
        }}
      >
        <RefreshCw size={12} style={{ marginRight: 5 }} />{t('reload_sec')}
      </button>
    )}
  </>
)}
```

- [ ] **Step 2: Verify full layout in dark mode**

Run `npm run dev`. Navigate to Insights sub-view with demo data.

Check:
- Asset Allocation renders as full-width hero card with 200px donut on the left and bar rows on the right
- Sectors + Regions render side-by-side in a 2-column grid below
- Clicking a bar segment highlights it (signal-soft background + left border) and dims others
- Drilldown table appears below the grid when a segment is selected
- Breadcrumb separator shows `/` not a chevron icon
- Refresh button uses `.cx-btn--ghost--sm` styling

- [ ] **Step 3: Verify light mode**

In settings, switch to light mode. Confirm:
- Hero card and secondary cards render correctly against the white `--surface-card` background
- Active bar row signal-soft is visible but not harsh
- No hardcoded colors visible

- [ ] **Step 4: Verify mobile breakpoint**

Resize browser to 600px wide.

Check:
- Hero card: donut and bars stack vertically (flex-wrap or column at narrow widths — if the hero body doesn't stack, add `@media (max-width: 640px) { .ins-hero__body { flex-direction: column; } }` to style.css)
- Secondary grid collapses to 1 column (already handled by `@media (max-width: 768px)`)

If mobile hero stacking is needed, add to style.css:

```css
@media (max-width: 640px) {
  .ins-hero__body { flex-direction: column; gap: 24px; }
}
```

- [ ] **Step 5: Commit**

```bash
git add src/components/AnalyseTab.jsx style.css
git commit -m "feat(insights): wire hero layout and redesign insights sub-view"
```

---

## Self-Review Checklist

- [x] Hero card CSS: `.ins-section--hero`, `.ins-hero__body`, `.ins-hero__donut`, `.ins-hero__content` — Task 1
- [x] Secondary grid CSS: `.ins-section--secondary`, `.ins-secondary-grid` — Task 1
- [x] Active bar row: `.ins-bar-row--active` — Task 1
- [x] `InsightDonut` size prop with proportional SVG geometry — Task 2
- [x] `InsightSection` hero prop with split render — Task 3
- [x] `BarRow` active class applied — Task 3
- [x] `AnalyseTab` wiring: hero on asset allocation, secondary grid for sectors/regions — Task 4
- [x] Drilldown: breadcrumb `/` separator — Task 4
- [x] Refresh button: `.cx-btn--ghost--sm` — Task 4
- [x] Mobile stacking for hero body — Task 4
- [x] Privacy masking preserved on all monetary values — unchanged (maskStyle carried through)
- [x] No new i18n keys — no new visible strings added
- [x] `.ins-refresh-btn` removed from CSS — Task 1
