# Visual Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Apply the Celex Strategy design system across the entire app — rewriting component CSS sections to canonical tokens, adding `cx-*` class primitives, migrating JSX classNames, and removing the compat alias block.

**Architecture:** Single `style.css` file gains a block of new `cx-*` primitive classes (Task 1). Component CSS sections are rewritten one-by-one to use canonical `--text-*`, `--surface-*`, `--border`, `--up`/`--down` tokens. JSX className props are updated to match new class names where the names change. The compat alias block (lines 140–159 in `:root`) is removed last, once all usages are cleared.

**Tech Stack:** React 18 + Vite, single `style.css` (1276 lines), plain JavaScript, Lucide React already present in all components. No test framework — verification is `npm run build` + visual check.

**Key discovery:** `HoldingRow.jsx` is confirmed dead code (never imported). The real holdings table is `PortfolioManagerPanel` using `pm-*` CSS. `HoldingRow.jsx` and its never-defined `htbl-*` classes are deleted in the final task.

---

## Files Changed

| File | Change type |
|---|---|
| `style.css` | Add cx-* primitives; rewrite each component section to canonical tokens; remove compat alias block |
| `src/components/NavTabs.jsx` | `nav__link` → `cx-navitem`, `nav__settings-btn` → `cx-iconbtn` |
| `src/components/PortfolioTab.jsx` | `demo-btn` → `cx-btn cx-btn--primary`, `guide-trigger` → `cx-btn cx-btn--ghost` |
| `src/components/PortfolioManagerPanel.jsx` | `segmented-control/btn` → `cx-seg/cx-seg__btn`, `search-input` → `cx-input` |
| `src/components/SettingsPanel.jsx` | `segmented-control/btn` → `cx-seg/cx-seg__btn`, `s-toggle` → `cx-switch`, action btns → `cx-btn` |
| `src/components/GuidePanel.jsx` | `segmented-control/btn` → `cx-seg/cx-seg__btn` |
| `src/components/ErrorBoundary.jsx` | Inline styles: `var(--fg)` → `var(--text-primary)`, `var(--bg)` → `var(--bg-base)`, `var(--red)` → `var(--down)` |
| `src/lib/utils.js` | `maskStyle` blur: 5px → 9px (matches `--privacy-blur` token) |
| `src/components/HoldingRow.jsx` | **Delete** — confirmed dead code, never imported anywhere |

CSS-only changes (no JSX edits): `Ticker.jsx`, `HoldingCard.jsx`, `FAQSection.jsx`, `LegalModal.jsx`, `AnalyseTab.jsx`, `AssetAllocationCard.jsx`, `DividendenTab.jsx`, `NewsTab.jsx`, `GuidePanel.jsx` container.

---

## Compat alias → canonical token mapping (reference)

| Compat alias | Canonical | Notes |
|---|---|---|
| `var(--bg)` | `var(--bg-base)` | |
| `var(--bg-sub)` | `var(--bg-raised)` | |
| `var(--surface)` | `var(--surface-card)` for cards; `var(--surface-glass)` for panels | evaluate per use |
| `var(--fg)` | `var(--text-primary)` | |
| `var(--fg-mute)` | `var(--text-secondary)` | |
| `var(--fg-inactive)` | `var(--text-tertiary)` | |
| `var(--rule)` | `var(--border)` | |
| `var(--rule-strong)` | `var(--border-strong)` | |
| `var(--green)` | `var(--up)` | |
| `var(--red)` | `var(--down)` | |
| `var(--blue)` | `var(--signal)` | |
| `var(--sans)` | `var(--font-sans)` | |
| `var(--mono)` | `var(--font-mono)` | |
| `var(--ease-apple)` | `var(--ease-out-deep)` | |
| `var(--spring-heavy)` | `var(--ease-out-deep)` | |
| `var(--glass)` | `blur(var(--blur)) saturate(150%)` | used in `backdrop-filter` only |
| `var(--accent-glow)` | `var(--glow-accent)` if box-shadow; `var(--surface-hover)` if bg fill | |
| `var(--radius-lg)` | `var(--radius-xl)` | both = 24px |
| `var(--radius-sm)` | `var(--radius-sm)` | stays same name; value changes 10px → 12px (accepted) |

---

### Task 1: Add cx-* design system primitive classes to style.css

No JSX changes. This adds the entire reusable class vocabulary that subsequent tasks reference.

**Files:**
- Modify: `style.css`

- [ ] **Step 1: Append cx-* primitive block to style.css**

Add the following after the existing `/* ── Utility ──` section (around line 736), before animations:

```css
/* ── Design System Primitives (cx-*) ─────────────────────────────────── */

/* Glass surface — panels, modals */
.celex-glass {
  background: var(--surface-glass);
  backdrop-filter: blur(var(--blur)) saturate(150%);
  -webkit-backdrop-filter: blur(var(--blur)) saturate(150%);
  border: 1px solid var(--border);
  box-shadow: var(--inset-hairline), var(--shadow-xl);
  border-radius: var(--radius-2xl);
}

/* Card surface */
.cx-card {
  background: var(--surface-card);
  border: 1px solid var(--border);
  box-shadow: var(--inset-hairline), var(--shadow-md);
  border-radius: var(--radius-xl);
}
.cx-card:hover {
  background: var(--surface-hover);
  border-color: var(--border-strong);
}

/* Stat block */
.cx-stat__label {
  font-size: var(--text-caption);
  color: var(--text-tertiary);
  text-transform: uppercase;
  letter-spacing: var(--ls-wide);
  font-weight: 600;
}
.cx-stat__value {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: var(--text-h2);
  font-weight: 600;
  color: var(--text-primary);
}

/* Badges */
.cx-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: var(--radius-full);
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: var(--text-caption);
  font-weight: 600;
  white-space: nowrap;
}
.cx-badge--up      { background: var(--up-soft);      color: var(--up);      }
.cx-badge--down    { background: var(--down-soft);    color: var(--down);    }
.cx-badge--signal  { background: var(--signal-soft);  color: var(--signal);  }
.cx-badge--warning { background: var(--warning-soft); color: var(--warning); }

/* Buttons */
.cx-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 20px;
  border-radius: var(--radius-md);
  font-family: var(--font-sans);
  font-size: var(--text-sm);
  font-weight: 500;
  border: none;
  cursor: pointer;
  text-decoration: none;
  white-space: nowrap;
  transition: background var(--ease-out-soft) 160ms,
              transform  var(--ease-out-soft) 120ms,
              box-shadow var(--ease-out-soft) 160ms;
}
.cx-btn:active { transform: scale(0.97); }
.cx-btn--primary  { background: var(--accent); color: var(--accent-ink); }
.cx-btn--primary:hover { filter: brightness(1.06); box-shadow: var(--glow-accent); }
.cx-btn--secondary { background: var(--surface-card); color: var(--text-primary); border: 1px solid var(--border); }
.cx-btn--secondary:hover { background: var(--surface-hover); }
.cx-btn--ghost    { background: transparent; color: var(--text-secondary); }
.cx-btn--ghost:hover { background: var(--surface-card); color: var(--text-primary); }
.cx-btn--danger   { background: var(--down-soft); color: var(--down); }
.cx-btn--danger:hover { background: rgba(255, 92, 97, 0.22); }
.cx-btn--sm { padding: 6px 14px; font-size: var(--text-caption); border-radius: var(--radius-sm); }

/* Nav items */
.cx-navitem {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: var(--radius-sm);
  font-size: var(--text-sm);
  font-weight: 500;
  color: var(--text-secondary);
  background: transparent;
  border: none;
  cursor: pointer;
  text-decoration: none;
  position: relative;
  transition: background var(--ease-out-soft) 160ms, color var(--ease-out-soft) 160ms;
}
.cx-navitem:hover { background: var(--surface-hover); color: var(--text-primary); }
.cx-navitem--active { color: var(--text-primary); }
.cx-navitem--active::after {
  content: '';
  position: absolute;
  bottom: -1px;
  left: 12px;
  right: 12px;
  height: 2px;
  background: var(--signal);
  border-radius: var(--radius-full);
}

/* Icon buttons */
.cx-iconbtn {
  width: 40px;
  height: 40px;
  border-radius: var(--radius-full);
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--surface-card);
  border: 1px solid var(--border);
  color: var(--text-tertiary);
  cursor: pointer;
  transition: background var(--ease-out-soft) 160ms, color var(--ease-out-soft) 160ms;
}
.cx-iconbtn:hover { background: var(--surface-hover); color: var(--text-primary); }
.cx-iconbtn--bare { background: transparent; border-color: transparent; }

/* Toggle switch */
.cx-switch {
  position: relative;
  width: 44px;
  height: 26px;
  border-radius: var(--radius-full);
  background: var(--surface-card);
  border: 1px solid var(--border);
  cursor: pointer;
  flex-shrink: 0;
  transition: background var(--ease-out-soft) 260ms, border-color var(--ease-out-soft) 260ms;
}
.cx-switch--on { background: var(--accent); border-color: var(--accent); }
.cx-switch__thumb {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 18px;
  height: 18px;
  border-radius: var(--radius-full);
  background: var(--cream-50);
  box-shadow: 0 1px 3px rgba(0,0,0,0.3);
  transition: transform var(--ease-spring) 260ms;
}
.cx-switch--on .cx-switch__thumb { transform: translateX(18px); }

/* Segmented control */
.cx-seg {
  display: inline-flex;
  gap: 2px;
  background: var(--surface-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 3px;
}
.cx-seg__btn {
  padding: 5px 12px;
  border-radius: calc(var(--radius-sm) - 4px);
  font-size: var(--text-caption);
  font-weight: 500;
  color: var(--text-secondary);
  background: transparent;
  border: none;
  cursor: pointer;
  white-space: nowrap;
  transition: background var(--ease-out-soft) 160ms, color var(--ease-out-soft) 160ms;
}
.cx-seg__btn:hover { color: var(--text-primary); }
.cx-seg__btn--active { background: var(--accent); color: var(--accent-ink); }

/* Text input */
.cx-input {
  background: var(--surface-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: var(--text-sm);
  outline: none;
  padding: 7px 14px;
  transition: border-color var(--ease-out-soft) 160ms, box-shadow var(--ease-out-soft) 160ms;
}
.cx-input:focus { border-color: var(--border-strong); box-shadow: var(--ring); }
.cx-input::placeholder { color: var(--text-tertiary); }

/* Asset row (holdings table row) */
.cx-assetrow {
  display: grid;
  align-items: center;
  min-height: var(--row-h);
  padding: 0 16px;
  border-bottom: 1px solid var(--border-subtle);
  cursor: pointer;
  transition: background var(--ease-out-soft) 160ms;
}
.cx-assetrow:hover  { background: var(--surface-hover); }
.cx-assetrow--exp   { background: var(--surface-hover); }
```

- [ ] **Step 2: Build**

```bash
npm run build
```

Expected: exit 0, no CSS parse errors in terminal output.

- [ ] **Step 3: Commit**

```bash
git add style.css
git commit -m "feat: add cx-* design system primitive classes to style.css"
```

---

### Task 2: Migrate nav CSS + update NavTabs.jsx

**Files:**
- Modify: `style.css` — replace `/* ── Header & Navigation ──` section (lines 248–306)
- Modify: `src/components/NavTabs.jsx`

- [ ] **Step 1: Replace the nav CSS section in style.css**

Replace everything from `/* ── Header & Navigation ──` through the mobile media query block (ends around line 306) with:

```css
/* ── Header & Navigation ──────────────────────────────────────────────── */
.nav {
  background: var(--glass-tint);
  backdrop-filter: blur(var(--blur)) saturate(150%);
  -webkit-backdrop-filter: blur(var(--blur)) saturate(150%);
  border-bottom: 1px solid var(--border);
  position: sticky; top: 0; z-index: 1000;
}
.nav--mobile { border-bottom: none; }
.nav__inner  { display: flex; align-items: center; height: 64px; justify-content: space-between; }
.nav__brand  {
  display: flex; align-items: center; gap: 12px; flex-shrink: 0;
  cursor: pointer;
  transition: opacity var(--ease-out-soft) 200ms;
}
.nav__brand:hover { opacity: 0.65; }
.nav__logo   { width: 26px; height: 26px; color: var(--text-primary); stroke-width: 2.5; }
.nav__name   { font-weight: 700; font-size: 17px; letter-spacing: var(--ls-tight); color: var(--text-primary); }
.nav__links  { display: flex; align-items: center; gap: 4px; }
.nav__right  { display: flex; align-items: center; gap: 4px; }

/* Bottom Mobile Nav */
.mobile-nav {
  position: fixed; bottom: 0; left: 0; right: 0;
  height: 72px;
  background: var(--glass-tint);
  backdrop-filter: blur(var(--blur)) saturate(150%);
  -webkit-backdrop-filter: blur(var(--blur)) saturate(150%);
  border-top: 1px solid var(--border);
  display: flex; justify-content: space-around;
  padding: 0 8px 16px; z-index: 1000;
}
.mobile-nav__item {
  display: flex; flex-direction: column; align-items: center;
  justify-content: center; flex: 1; gap: 4px;
  color: var(--text-secondary); cursor: pointer;
  transition: color var(--ease-out-soft) 160ms;
}
.mobile-nav__icon { width: 22px; height: 22px; transition: transform var(--ease-out-soft) 200ms; }
.mobile-nav__label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: var(--ls-wide); }
.mobile-nav__item--active { color: var(--text-primary); }
.mobile-nav__item--active .mobile-nav__icon { transform: translateY(-2px); }

@media (max-width: 600px) {
  .app-content { padding-bottom: 80px; }
  .summary { margin: 20px 0 32px; gap: 12px; }
  .summary__cell { padding: 16px; }
  .summary__num { font-size: 20px; }
}
```

- [ ] **Step 2: Update NavTabs.jsx — nav links → cx-navitem**

In `src/components/NavTabs.jsx` line 55, change:
```jsx
className={`nav__link${active === tab.id ? ' nav__link--active' : ''}`}
```
to:
```jsx
className={`cx-navitem${active === tab.id ? ' cx-navitem--active' : ''}`}
```

- [ ] **Step 3: Update NavTabs.jsx — settings buttons → cx-iconbtn**

In `src/components/NavTabs.jsx`, change both occurrences of:
```jsx
className="nav__settings-btn"
```
to:
```jsx
className="cx-iconbtn"
```
(Line 67 — privacy toggle button. Line 76 — settings button.)

- [ ] **Step 4: Build**

```bash
npm run build
```

Expected: exit 0.

- [ ] **Step 5: Commit**

```bash
git add style.css src/components/NavTabs.jsx
git commit -m "feat: migrate nav bar to glass-tint surface, adopt cx-navitem and cx-iconbtn"
```

---

### Task 3: Migrate Ticker CSS

No JSX changes — the ticker items already reference font tokens through CSS classes.

**Files:**
- Modify: `style.css` — replace `/* ── Market Watch Ticker ──` section (lines 308–324)

- [ ] **Step 1: Replace ticker CSS section**

Replace from `/* ── Market Watch Ticker ──` through the `@keyframes scroll` declaration:

```css
/* ── Market Watch Ticker ──────────────────────────────────────────────── */
.ticker {
  background: var(--glass-1);
  border-bottom: 1px solid var(--border);
  height: 44px; display: flex; align-items: center; overflow: hidden;
  position: relative;
}
.ticker__head {
  padding: 0 24px 0 32px;
  font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: var(--ls-wide);
  border-right: 1px solid var(--border); white-space: nowrap;
  display: flex; align-items: center; gap: 8px;
  background: var(--glass-1); position: relative; z-index: 10; height: 100%;
  color: var(--text-secondary);
}
.ticker__pip { width: 6px; height: 6px; border-radius: var(--radius-full); flex-shrink: 0; }
.ticker__pip--live  { background: var(--up);           box-shadow: 0 0 6px var(--up); }
.ticker__pip--stale { background: var(--warning); }
.ticker__pip--seed  { background: var(--text-tertiary); }
@media (max-width: 600px) { .ticker { display: none; } }
.ticker__track {
  display: flex; gap: 48px; padding: 0 32px;
  animation: scroll 120s linear infinite;
}
.ticker__item {
  display: flex; align-items: center; gap: 10px;
  font-family: var(--font-mono); font-variant-numeric: tabular-nums;
  font-size: 12px; font-weight: 500; white-space: nowrap;
}
.ticker__label { color: var(--text-secondary); }
@keyframes scroll { from { transform: translateX(0); } to { transform: translateX(-50%); } }
```

- [ ] **Step 2: Build**

```bash
npm run build
```

Expected: exit 0.

- [ ] **Step 3: Commit**

```bash
git add style.css
git commit -m "feat: migrate ticker to glass-1 surface, font-mono tabular-nums, canonical colors"
```

---

### Task 4: Migrate summary/KPI + card CSS

No JSX changes.

**Files:**
- Modify: `style.css` — replace `/* ── Summary & KPI Cards ──` and `/* ── Dashboard Grid ──` sections (lines 326–361)

- [ ] **Step 1: Replace summary and card CSS**

Replace from `/* ── Summary & KPI Cards ──` through `.card__header { ... }` (around line 361):

```css
/* ── Summary & KPI Cards ──────────────────────────────────────────────── */
.summary { display: grid; grid-template-columns: repeat(4,1fr); gap: 24px; margin: 32px 0 40px; }
@media (max-width: 1024px) { .summary { grid-template-columns: repeat(2, 1fr); gap: 16px; } }
@media (max-width: 640px)  { .summary { grid-template-columns: 1fr; } }

.summary__cell {
  background: var(--surface-card);
  border: 1px solid var(--border);
  box-shadow: var(--inset-hairline), var(--shadow-md);
  border-radius: var(--radius-xl);
  padding: 24px; display: flex; flex-direction: column; gap: 8px;
}
.summary__cell:hover {
  background: var(--surface-hover);
  border-color: var(--border-strong);
}
.summary__label {
  font-size: var(--text-caption);
  color: var(--text-tertiary);
  text-transform: uppercase;
  letter-spacing: var(--ls-wide);
  font-weight: 600;
}
.summary__num {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: var(--text-h2);
  font-weight: 600;
  color: var(--text-primary);
}

/* ── Dashboard Grid ──────────────────────────────────────────────────────── */
.dashboard-grid { display: grid; grid-template-columns: 1fr 380px; gap: 32px; align-items: start; }
@media (max-width: 1100px) { .dashboard-grid { grid-template-columns: 1fr; } }

.card {
  background: var(--surface-card);
  border: 1px solid var(--border);
  box-shadow: var(--inset-hairline), var(--shadow-md);
  border-radius: var(--radius-xl);
  margin-bottom: 24px; overflow: hidden;
}
.card:hover { border-color: var(--border-strong); }
.card__header {
  padding: 16px 24px;
  border-bottom: 1px solid var(--border);
  font-weight: 600;
  font-size: var(--text-caption);
  text-transform: uppercase;
  letter-spacing: var(--ls-wide);
  color: var(--text-tertiary);
  display: flex; justify-content: space-between; align-items: center;
}
```

- [ ] **Step 2: Build**

```bash
npm run build
```

Expected: exit 0.

- [ ] **Step 3: Commit**

```bash
git add style.css
git commit -m "feat: migrate summary stats and card surfaces to cx-card tokens"
```

---

### Task 5: Migrate upload, demo banner, live bar CSS + update PortfolioTab.jsx CTAs

**Files:**
- Modify: `style.css` — upload/demo sections (lines 508–560) and live bar section (~line 1073)
- Modify: `src/components/PortfolioTab.jsx`

- [ ] **Step 1: Replace upload + demo CSS in style.css**

Replace from `/* ── Upload & Guide (Premium Apple) ──` through `.demo-banner__exit:hover` (around lines 508–560):

```css
/* ── Upload & Landing ────────────────────────────────────────────────── */
.upload-page { padding: 100px 0; display: flex; flex-direction: column; align-items: center; }
.upload-zone {
  width: calc(100% - 40px); max-width: 620px;
  background: var(--surface-card);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-2xl);
  padding: 100px 48px; text-align: center; cursor: pointer;
  transition: background var(--ease-out-soft) 200ms, box-shadow var(--ease-out-soft) 200ms;
}
.upload-zone--drag,
.upload-zone:hover {
  background: var(--surface-hover);
  box-shadow: var(--glow-signal);
  border-color: var(--signal);
}
.upload-zone__icon    { margin-bottom: 36px; color: var(--text-tertiary); }
.upload-zone__title   { font-size: 28px; font-weight: 600; margin-bottom: 24px; color: var(--text-primary); letter-spacing: var(--ls-tighter); }
.upload-zone__hint    { font-size: 15px; font-weight: 500; color: var(--text-secondary); line-height: 1.7; }
.upload-zone__subhint { color: var(--text-tertiary); }

.demo-btn__hint { font-size: var(--text-caption); color: var(--text-secondary); }

/* ── Demo Mode Banner ────────────────────────────────────────────────── */
.demo-banner {
  display: flex; align-items: center; gap: 8px; padding: 6px 20px;
  background: var(--warning-soft);
  border-bottom: 1px solid rgba(255, 203, 87, 0.20);
  font-size: var(--text-caption); font-weight: 600;
  color: var(--warning); letter-spacing: var(--ls-wide); text-transform: uppercase;
}
.demo-banner span { flex: 1; }
.demo-banner__hint { flex: 0; font-size: 11px; opacity: 0.6; margin-right: 8px; white-space: nowrap; }
.demo-banner__exit {
  background: none; border: 1px solid rgba(255,203,87,0.30);
  color: var(--warning); border-radius: var(--radius-sm);
  padding: 3px 10px; font-size: 11px; font-weight: 600;
  cursor: pointer; letter-spacing: var(--ls-wide); text-transform: uppercase; flex-shrink: 0;
  transition: border-color var(--ease-out-soft) 160ms, background var(--ease-out-soft) 160ms;
}
.demo-banner__exit:hover { background: var(--warning-soft); border-color: var(--warning); }
```

Find `/* ── Live Status Bar ──` section (around line 1073) and replace it with:

```css
/* ── Live Status Bar ──────────────────────────────────────────────────── */
.live-bar {
  display: flex; align-items: center; gap: 8px;
  font-size: var(--text-caption); font-weight: 500;
  color: var(--text-tertiary); margin-bottom: 8px;
}
.live-dot {
  width: 6px; height: 6px; border-radius: var(--radius-full);
  background: var(--up); flex-shrink: 0;
  box-shadow: 0 0 6px var(--up);
}
.live-txt { color: var(--text-tertiary); }
```

- [ ] **Step 2: Update PortfolioTab.jsx — demo button**

In `src/components/PortfolioTab.jsx`, line 203 — change:
```jsx
className="demo-btn"
```
to:
```jsx
className="cx-btn cx-btn--primary"
```

- [ ] **Step 3: Update PortfolioTab.jsx — guide trigger buttons**

In `src/components/PortfolioTab.jsx`, line 214 — change:
```jsx
<button className="guide-trigger" onClick={e=>{e.stopPropagation();onOpenGuide();}}>
```
to:
```jsx
<button className="cx-btn cx-btn--ghost" onClick={e=>{e.stopPropagation();onOpenGuide();}}>
```

Line 254 — change:
```jsx
<button className="guide-trigger" style={{ background: 'none', padding: 0 }} onClick={e=>{e.stopPropagation();onOpenGuide();}}>
```
to:
```jsx
<button className="cx-btn cx-btn--ghost" onClick={e=>{e.stopPropagation();onOpenGuide();}}>
```
(Remove the inline style override — `cx-btn--ghost` is already transparent.)

- [ ] **Step 4: Build**

```bash
npm run build
```

Expected: exit 0.

- [ ] **Step 5: Commit**

```bash
git add style.css src/components/PortfolioTab.jsx
git commit -m "feat: migrate landing screen, demo banner, live bar — adopt cx-btn for CTAs"
```

---

### Task 6: Migrate portfolio manager table CSS

No JSX changes.

**Files:**
- Modify: `style.css` — replace portfolio manager sections (~lines 363–506)

- [ ] **Step 1: Replace portfolio manager CSS**

Replace from `/* ── Portfolio Manager Panel ─────────────────────────────────────── */` (line 363) through the last `pm-copy-wrapper:hover .pm-ticker-badge` rule (around line 506). The second `/* ── Portfolio Manager Panel ──` section near line 1070 gets merged here too:

```css
/* ── Portfolio Manager Panel ─────────────────────────────────────────── */
.portfolio-manager .dash-controls { padding: 16px 24px 8px; }

.pm-table-wrap {
  width: 100%; overflow-x: auto; overflow-y: hidden;
  -webkit-overflow-scrolling: touch;
}
.pm-table { width: 100%; border-collapse: collapse; }
.pm-th {
  text-align: left; padding: 12px 20px;
  border-bottom: 1px solid var(--border-strong);
  font-size: var(--text-caption); font-weight: 600;
  text-transform: uppercase; letter-spacing: var(--ls-wide);
  color: var(--text-tertiary); background: var(--bg-raised);
}
.pm-th--r { text-align: right; }
.pm-td {
  padding: 16px 20px; border-bottom: 1px solid var(--border-subtle);
  font-size: var(--text-sm); vertical-align: middle; color: var(--text-primary);
}
.pm-td--name    { font-weight: 600; }
.pm-td--mono    { font-family: var(--font-mono); font-variant-numeric: tabular-nums; font-size: var(--text-sm); }
.pm-td--r       { text-align: right; }
.pm-ticker-isin { display: block; font-size: 10px; font-weight: 400; color: var(--text-tertiary); margin-top: 2px; }
.pm-row:hover   { background: var(--surface-hover); }
.pm-pnl         { display: flex; flex-direction: column; align-items: flex-end; gap: 3px; }
.pm-pnl__top    { font-family: var(--font-mono); font-variant-numeric: tabular-nums; font-size: var(--text-sm); font-weight: 600; }
.pm-pnl__sub    { font-family: var(--font-mono); font-variant-numeric: tabular-nums; font-size: 11px; font-weight: 500; white-space: nowrap; }
.pm-pnl__sub--up { color: var(--up); }
.pm-pnl__sub--dn { color: var(--down); }

.pm-ticker-badge       { font-family: var(--font-mono); font-variant-numeric: tabular-nums; font-size: 11px; font-weight: 500; color: var(--text-primary); letter-spacing: 0.02em; }
.pm-ticker-badge--copied { color: var(--up) !important; font-weight: 700 !important; }
.pm-copy-wrapper { display: inline-flex; align-items: center; gap: 6px; cursor: pointer; padding: 4px 0; }
.pm-copy-icon   { opacity: 0; color: var(--text-secondary); transition: opacity var(--ease-out-soft) 160ms; }
.pm-copy-wrapper:hover .pm-copy-icon   { opacity: 0.6; }
.pm-copy-wrapper:hover .pm-ticker-badge { opacity: 1; }
```

Also find and delete the duplicate `/* ── Portfolio Manager Panel ──` section near line 1070 — it should now just be the one block above.

- [ ] **Step 2: Build**

```bash
npm run build
```

Expected: exit 0.

- [ ] **Step 3: Commit**

```bash
git add style.css
git commit -m "feat: migrate portfolio manager table CSS to canonical tokens"
```

---

### Task 7: Migrate shared segmented controls + search input

Segmented controls (`segmented-control/btn`) are used in three components. This migrates all three in one atomic commit.

**Files:**
- Modify: `style.css` — remove old `.segmented-*` and `.search-input` blocks
- Modify: `src/components/PortfolioManagerPanel.jsx`
- Modify: `src/components/SettingsPanel.jsx`
- Modify: `src/components/GuidePanel.jsx`

- [ ] **Step 1: Remove old segmented-control and search-input CSS from style.css**

Find and delete these blocks (the cx-seg and cx-input equivalents were added in Task 1):

```css
/* Segmented Control (Apple Style) */
.segmented-control { ... }
.segmented-btn { ... }
.segmented-btn:hover { ... }
.segmented-btn--active { ... }
```

```css
.search-input { ... }
.search-input:focus { ... }
.search-input::placeholder { ... }
```

- [ ] **Step 2: Update PortfolioManagerPanel.jsx**

Lines 48–51 — change:
```jsx
<div className="segmented-control">
  <button className={`segmented-btn${pmTab==='bestaende'?' segmented-btn--active':''}`} onClick={() => setPmTab('bestaende')}>{t('bestaende')}</button>
  <button className={`segmented-btn${pmTab==='dividenden'?' segmented-btn--active':''}`} onClick={() => setPmTab('dividenden')}>{t('tab_div')}</button>
</div>
```
to:
```jsx
<div className="cx-seg">
  <button className={`cx-seg__btn${pmTab==='bestaende'?' cx-seg__btn--active':''}`} onClick={() => setPmTab('bestaende')}>{t('bestaende')}</button>
  <button className={`cx-seg__btn${pmTab==='dividenden'?' cx-seg__btn--active':''}`} onClick={() => setPmTab('dividenden')}>{t('tab_div')}</button>
</div>
```

Line 53 — change:
```jsx
<input className="search-input" style={{ height: 38, width: 240, fontSize: 13, padding: '0 16px' }}
```
to:
```jsx
<input className="cx-input" style={{ height: 38, width: 240 }}
```
(`cx-input` already sets `font-size: var(--text-sm)` and `padding: 7px 14px`.)

Also fix inline style on line 126 inside the `pm-td` for the `—` placeholder:
```jsx
// Before
<span style={{ color: 'var(--fg-mute)', fontFamily: 'var(--mono)', fontSize: 13 }}>—</span>
// After
<span style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', fontSize: 13 }}>—</span>
```

- [ ] **Step 3: Update SettingsPanel.jsx — all 5 segmented controls**

In `src/components/SettingsPanel.jsx`, perform these replacements throughout the entire file:
- `"segmented-control"` → `"cx-seg"`
- `` `segmented-btn${...?' segmented-btn--active':''}` `` → `` `cx-seg__btn${...?' cx-seg__btn--active':''}` ``

There are 5 segmented control groups (lang, currency, auto refresh, default sort, theme). Make all 5 changes.

- [ ] **Step 4: Update GuidePanel.jsx — broker tab segmented control**

Lines 88–103 — change:
```jsx
<div className="segmented-control" style={{ width: '100%' }}>
  <button className={`segmented-btn${tab==='de'?' segmented-btn--active':''}`} style={{ flex: 1 }} onClick={() => setTab('de')}>
  <button className={`segmented-btn${tab==='us'?' segmented-btn--active':''}`} style={{ flex: 1 }} onClick={() => setTab('us')}>
</div>
```
to:
```jsx
<div className="cx-seg" style={{ width: '100%' }}>
  <button className={`cx-seg__btn${tab==='de'?' cx-seg__btn--active':''}`} style={{ flex: 1 }} onClick={() => setTab('de')}>
  <button className={`cx-seg__btn${tab==='us'?' cx-seg__btn--active':''}`} style={{ flex: 1 }} onClick={() => setTab('us')}>
</div>
```

- [ ] **Step 5: Build**

```bash
npm run build
```

Expected: exit 0.

- [ ] **Step 6: Commit**

```bash
git add style.css src/components/PortfolioManagerPanel.jsx src/components/SettingsPanel.jsx src/components/GuidePanel.jsx
git commit -m "feat: migrate all segmented controls to cx-seg, search input to cx-input"
```

---

### Task 8: Migrate settings sheet CSS + SettingsPanel.jsx toggle and action buttons

**Files:**
- Modify: `style.css` — replace settings sheet section (lines 613–698)
- Modify: `src/components/SettingsPanel.jsx`

- [ ] **Step 1: Replace settings sheet CSS**

Replace from `/* ── Settings Sheet ──` through `.s-action-btn:active` (around lines 613–698):

```css
/* ── Settings Sheet ──────────────────────────────────────────────────── */
.sheet-backdrop {
  position: fixed; inset: 0; background: var(--scrim); z-index: 1999;
  opacity: 0; pointer-events: none;
  backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
  transition: opacity var(--ease-out-soft) 300ms;
}
.sheet-backdrop--open { opacity: 1; pointer-events: all; }

.settings-sheet {
  position: fixed; right: 0; top: 0; bottom: 0; width: 500px;
  background: var(--surface-glass);
  backdrop-filter: blur(var(--blur)) saturate(150%);
  -webkit-backdrop-filter: blur(var(--blur)) saturate(150%);
  border-left: 1px solid var(--border);
  box-shadow: var(--inset-hairline), var(--shadow-xl);
  z-index: 2000; transform: translateX(100%);
  transition: transform 0.6s var(--ease-out-deep);
  display: flex; flex-direction: column;
}
@media (max-width: 600px) { .settings-sheet { width: 100%; } }
.settings-sheet--open { transform: translateX(0); }

.settings-sheet__handle {
  width: 36px; height: 4px; border-radius: var(--radius-full);
  background: var(--border-strong); margin: 12px auto 0;
}
.settings-sheet__header {
  display: flex; align-items: center; padding: 24px 32px;
  border-bottom: 1px solid var(--border);
}
.settings-sheet__title {
  flex: 1; font-size: 22px; font-weight: 700; letter-spacing: var(--ls-tight);
  color: var(--text-primary);
}
.settings-sheet__close {
  width: 32px; height: 32px; border-radius: var(--radius-full);
  background: var(--surface-card); border: 1px solid var(--border);
  color: var(--text-secondary); cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  transition: background var(--ease-out-soft) 160ms, color var(--ease-out-soft) 160ms;
}
.settings-sheet__close:hover { background: var(--surface-hover); color: var(--text-primary); }
.settings-sheet__body { flex: 1; overflow-y: auto; padding: 12px 0 60px; }

/* ── Settings Rows & Controls ───────────────────────────────────────── */
.s-section { padding: 24px 40px; border-bottom: 1px solid var(--border-subtle); }
.s-section:last-child { border-bottom: none; }
.s-label { font-size: var(--text-body); font-weight: 600; color: var(--text-primary); }
.s-hint  { font-size: var(--text-sm); font-weight: 500; color: var(--text-secondary); margin-top: 4px; line-height: 1.4; }
.s-row   { display: flex; align-items: center; justify-content: space-between; gap: 32px; }
.s-divider { height: 12px; background: var(--bg-base); margin: 0; }

.s-action-btn {
  padding: 10px 20px; border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  font-size: var(--text-sm); font-weight: 600;
  background: var(--surface-card); color: var(--text-primary);
  cursor: pointer;
  transition: background var(--ease-out-soft) 160ms, border-color var(--ease-out-soft) 160ms;
}
.s-action-btn:hover  { background: var(--surface-hover); border-color: var(--border-strong); }
.s-action-btn:active { transform: scale(0.97); }
```

Also remove the old `/* Apple Toggle Switch */` block (`.s-toggle`, `.s-toggle--on`, `.s-toggle__knob`) — the `cx-switch` equivalent was added in Task 1.

- [ ] **Step 2: Update SettingsPanel.jsx — toggle switch**

Lines 104–110 — change:
```jsx
<button
  className={`s-toggle${settings.showTicker?' s-toggle--on':''}`}
  onClick={() => set('showTicker',!settings.showTicker)}
  aria-label={t('ticker_bar')}
  aria-pressed={settings.showTicker}
>
  <div className="s-toggle__knob" />
</button>
```
to:
```jsx
<button
  className={`cx-switch${settings.showTicker?' cx-switch--on':''}`}
  onClick={() => set('showTicker',!settings.showTicker)}
  aria-label={t('ticker_bar')}
  aria-pressed={settings.showTicker}
>
  <div className="cx-switch__thumb" />
</button>
```

- [ ] **Step 3: Update SettingsPanel.jsx — delete portfolio label and button**

Line 151 — change:
```jsx
<span className="s-label" style={{ color: 'var(--red)' }}>{t('delete_portfolio')}</span>
```
to:
```jsx
<span className="s-label" style={{ color: 'var(--down)' }}>{t('delete_portfolio')}</span>
```

Lines 154–160 — change:
```jsx
<button
  className="s-action-btn"
  style={{ color: 'var(--red)', borderColor: 'rgba(192,57,43,0.2)', background: 'rgba(192,57,43,0.05)' }}
  onClick={() => { onClearAll(); onClose(); }}
>
  {t('delete_data_btn')}
</button>
```
to:
```jsx
<button
  className="cx-btn cx-btn--danger"
  onClick={() => { onClearAll(); onClose(); }}
>
  {t('delete_data_btn')}
</button>
```

- [ ] **Step 4: Build**

```bash
npm run build
```

Expected: exit 0.

- [ ] **Step 5: Commit**

```bash
git add style.css src/components/SettingsPanel.jsx
git commit -m "feat: migrate settings panel to surface-glass, cx-switch toggle, cx-btn danger"
```

---

### Task 9: Migrate HoldingCard CSS

No JSX changes.

**Files:**
- Modify: `style.css` — replace `/* ── Holding Card ──` section (lines 1105–1152)

- [ ] **Step 1: Replace h-card CSS section**

Replace from `/* ── Holding Card (Mobile/Card View) ──` through the end of that section:

```css
/* ── Holding Card (Mobile/Card View) ─────────────────────────────────── */
.h-card {
  background: var(--surface-card);
  border: 1px solid var(--border);
  box-shadow: var(--inset-hairline), var(--shadow-md);
  border-radius: var(--radius-xl);
  margin-bottom: 8px; padding: 16px; cursor: pointer; overflow: hidden;
  transition: background var(--ease-out-soft) 160ms;
}
.h-card:hover  { background: var(--surface-hover); }
.h-card--exp   { background: var(--surface-hover); }
.h-card__row   { display: flex; align-items: center; gap: 12px; }
.h-card__left  { flex: 1; min-width: 0; }
.h-card__right { text-align: right; flex-shrink: 0; }
.h-card__name  { font-weight: 600; font-size: 15px; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.h-card__meta  { display: flex; align-items: center; gap: 8px; margin-top: 4px; }
.h-card__badge {
  font-size: 10px; font-weight: 600; padding: 2px 7px;
  border-radius: var(--radius-full);
  background: var(--surface-hover); color: var(--text-tertiary);
  border: 1px solid var(--border);
}
.h-card--exp .h-card__badge { background: var(--surface-card); }
.h-card__live-dot { color: var(--up); font-size: 8px; line-height: 1; }
.h-card__wt  { font-family: var(--font-mono); font-variant-numeric: tabular-nums; font-size: 11px; color: var(--text-tertiary); }
.h-card__val { font-family: var(--font-mono); font-variant-numeric: tabular-nums; font-size: 15px; font-weight: 600; color: var(--text-primary); }
.h-card__pct { font-family: var(--font-mono); font-variant-numeric: tabular-nums; font-size: 12px; margin-top: 2px; }
.h-card__chev { color: var(--text-tertiary); transition: transform var(--ease-out-soft) 300ms; flex-shrink: 0; }
.h-card--exp .h-card__chev { transform: rotate(180deg); }
.h-card__track {
  height: 2px; margin: 12px 0 0;
  background: var(--border-subtle); border-radius: var(--radius-full); overflow: hidden;
}
.h-card__fill { height: 100%; background: var(--text-secondary); border-radius: var(--radius-full); transition: width 1.2s var(--ease-spring); }
.h-detail { max-height: 0; overflow: hidden; transition: max-height var(--ease-out-deep) 300ms; }
.h-card--exp .h-detail { max-height: 300px; }
.h-detail__inner {
  display: grid; grid-template-columns: repeat(3, 1fr);
  gap: 12px; padding: 16px 0 4px;
}
.h-detail__cell { display: flex; flex-direction: column; gap: 4px; }
.h-detail__lbl  { font-size: 10px; font-weight: 600; color: var(--text-tertiary); text-transform: uppercase; letter-spacing: var(--ls-wide); }
.h-detail__num  { font-family: var(--font-mono); font-variant-numeric: tabular-nums; font-size: var(--text-sm); font-weight: 600; color: var(--text-primary); }
.h-detail__src  { font-size: 10px; color: var(--text-tertiary); padding: 8px 0 0; grid-column: 1 / -1; }
```

- [ ] **Step 2: Build**

```bash
npm run build
```

Expected: exit 0.

- [ ] **Step 3: Commit**

```bash
git add style.css
git commit -m "feat: migrate holding card CSS to surface-card, cx-card tokens, figure rule"
```

---

### Task 10: Migrate FAQ CSS

No JSX changes.

**Files:**
- Modify: `style.css` — replace `/* ── FAQ Section ──` section (lines 562–611)

- [ ] **Step 1: Replace FAQ CSS**

Replace from `/* ── FAQ Section ──` through `.faq-answer`:

```css
/* ── FAQ Section ─────────────────────────────────────────────────────── */
.faq-section { width: 100%; max-width: 560px; margin: 40px auto 0; }
.faq-header {
  font-size: var(--text-caption); font-weight: 700;
  letter-spacing: var(--ls-wider); text-transform: uppercase;
  color: var(--text-tertiary); margin-bottom: 12px; padding: 0 4px;
}
.faq-list {
  border: 1px solid var(--border); border-radius: var(--radius-xl);
  overflow: hidden; background: var(--surface-card);
}
.faq-item {
  border-bottom: 1px solid var(--border-subtle); cursor: pointer;
  transition: background var(--ease-out-soft) 160ms;
}
.faq-item:last-child { border-bottom: none; }
.faq-item:hover  { background: var(--surface-hover); }
.faq-item--open  { background: var(--surface-hover); }
.faq-trigger {
  display: flex; align-items: center; justify-content: space-between; gap: 16px;
  padding: 18px 24px; user-select: none;
}
.faq-question { font-size: var(--text-sm); font-weight: 600; color: var(--text-primary); line-height: 1.4; }
.faq-item:hover .faq-question,
.faq-item--open .faq-question { color: var(--signal); }
.faq-chevron {
  flex-shrink: 0; color: var(--text-tertiary);
  transition: transform var(--ease-out-deep) 260ms, color var(--ease-out-soft) 160ms;
}
.faq-item--open .faq-chevron { transform: rotate(180deg); color: var(--signal); }
.faq-body { display: grid; grid-template-rows: 0fr; transition: grid-template-rows var(--ease-out-soft) 260ms; }
.faq-item--open .faq-body { grid-template-rows: 1fr; }
.faq-body__inner { overflow: hidden; }
.faq-answer { font-size: var(--text-sm); line-height: 1.7; color: var(--text-secondary); padding: 0 20px 16px; margin: 0; }
```

- [ ] **Step 2: Build**

```bash
npm run build
```

Expected: exit 0.

- [ ] **Step 3: Commit**

```bash
git add style.css
git commit -m "feat: migrate FAQ accordion to cx-card surface, signal accent on open"
```

---

### Task 11: Migrate legal modal CSS

No JSX changes.

**Files:**
- Modify: `style.css` — replace `/* ── Legal Modal ──` section (lines 920–970)

- [ ] **Step 1: Replace legal modal CSS**

Replace from `/* ── Legal Modal (Apple Reader Style) ──` through the end of that section:

```css
/* ── Legal Modal ──────────────────────────────────────────────────────── */
.legal-modal-overlay {
  position: fixed; inset: 0;
  background: var(--scrim); backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  z-index: 3000; display: flex; align-items: center; justify-content: center;
  padding: 20px;
}
.legal-modal-container {
  width: 100%; max-width: 680px; max-height: 90vh;
  background: var(--surface-glass);
  backdrop-filter: blur(var(--blur)) saturate(150%);
  -webkit-backdrop-filter: blur(var(--blur)) saturate(150%);
  border: 1px solid var(--border);
  box-shadow: var(--inset-hairline), var(--shadow-xl);
  border-radius: var(--radius-2xl);
  display: flex; flex-direction: column; overflow: hidden;
  animation: appleSlideUp var(--ease-out-deep) 260ms both;
}
.legal-modal-header { display: flex; justify-content: flex-end; padding: 16px 20px 0; }
.legal-modal-close {
  width: 32px; height: 32px; border-radius: var(--radius-full);
  background: var(--surface-card); border: 1px solid var(--border);
  color: var(--text-secondary); cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  transition: background var(--ease-out-soft) 160ms;
}
.legal-modal-close:hover { background: var(--surface-hover); color: var(--text-primary); }
.legal-modal-body { flex: 1; overflow-y: auto; padding: 8px 40px 40px; }
.legal-title   { font-size: var(--text-h2); font-weight: 700; letter-spacing: var(--ls-tight); color: var(--text-primary); margin-bottom: 24px; }
.legal-divider { height: 1px; background: var(--border); margin-bottom: 24px; }
.legal-section { margin-bottom: 24px; }
.legal-heading { font-size: var(--text-h4); font-weight: 600; color: var(--text-primary); margin-bottom: 8px; }
.legal-text    { font-size: var(--text-sm); line-height: 1.7; color: var(--text-secondary); margin: 0; }
.legal-hairline { height: 1px; background: var(--border-subtle); margin: 24px 0; }
```

- [ ] **Step 2: Build**

```bash
npm run build
```

Expected: exit 0.

- [ ] **Step 3: Commit**

```bash
git add style.css
git commit -m "feat: migrate legal modal to surface-glass, scrim backdrop, canonical tokens"
```

---

### Task 12: Migrate donut/allocation, analyse subnav, insight, dividends, news, guide CSS

No JSX changes. All canonical token replacements.

**Files:**
- Modify: `style.css` — multiple sections

- [ ] **Step 1: Replace donut card + alloc tabs CSS** (around lines 417–455)

Replace from `/* ── Interactive Donut & Allocation Card ──` through `.alloc-chevron`:

```css
/* ── Interactive Donut & Allocation Card ────────────────────────────── */
.donut-card {
  background: var(--surface-card); border: 1px solid var(--border);
  box-shadow: var(--inset-hairline), var(--shadow-md);
  border-radius: var(--radius-xl); padding: 24px; margin-bottom: 24px;
}
.donut-center { perspective: 1000px; }
.donut-text-anim { animation: donut-text-fade 0.25s var(--ease-out-soft) forwards; }
@keyframes donut-text-fade {
  0%   { opacity: 0; transform: scale(0.98) translateY(2px); }
  100% { opacity: 1; transform: scale(1)    translateY(0); }
}
.card-header-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; }
.alloc-tabs-wrap { position: relative; margin: 0 -24px 24px; padding: 0 24px; border-bottom: 1px solid var(--border); }
.alloc-tabs { display: flex; gap: 20px; overflow-x: auto; scrollbar-width: none; padding-bottom: 1px; }
.alloc-tabs::-webkit-scrollbar { display: none; }
.alloc-tab {
  padding: 12px 0; font-size: var(--text-sm); font-weight: 600; color: var(--text-secondary);
  cursor: pointer; white-space: nowrap; position: relative;
  border: none; background: none;
  transition: color var(--ease-out-soft) 160ms;
}
.alloc-tab:hover { color: var(--text-primary); }
.alloc-tab--active { color: var(--text-primary); }
.alloc-tab--active::after {
  content: ''; position: absolute; bottom: 0; left: 0; right: 0;
  height: 2px; background: var(--signal); border-radius: var(--radius-full);
}
.alloc-chevron {
  position: absolute; right: 8px; top: 50%; transform: translateY(-50%);
  width: 24px; height: 24px; background: var(--bg-raised); border-radius: var(--radius-full);
  display: flex; align-items: center; justify-content: center;
  box-shadow: -10px 0 10px var(--bg-raised); pointer-events: none; opacity: 0.8;
}
.donut-wrap   { display: flex; align-items: center; gap: 32px; padding: 8px 0; }
.donut-legend { display: flex; flex-direction: column; gap: 12px; flex: 1; }
.donut-leg-item  { display: flex; align-items: center; gap: 10px; }
.donut-leg-dot   { width: 10px; height: 10px; border-radius: 3px; flex-shrink: 0; }
.donut-leg-label { font-size: var(--text-sm); font-weight: 600; color: var(--text-primary); white-space: nowrap; }
```

- [ ] **Step 2: Replace analyse sub-nav CSS** (around line 1185)

Replace from `/* ── Analyse Tab Sub-navigation ──` through that section's end:

```css
/* ── Analyse Tab Sub-navigation ──────────────────────────────────────── */
.analyse-subnav {
  display: flex; gap: 4px; padding: 16px 24px 0;
  border-bottom: 1px solid var(--border); overflow-x: auto; scrollbar-width: none;
}
.analyse-subnav::-webkit-scrollbar { display: none; }
.analyse-subnav__btn {
  padding: 8px 16px; border-radius: var(--radius-sm) var(--radius-sm) 0 0;
  font-size: var(--text-sm); font-weight: 600; color: var(--text-secondary);
  background: none; border: none; cursor: pointer; white-space: nowrap; position: relative;
  transition: color var(--ease-out-soft) 160ms;
}
.analyse-subnav__btn:hover { color: var(--text-primary); }
.analyse-subnav__btn--active { color: var(--text-primary); }
.analyse-subnav__btn--active::after {
  content: ''; position: absolute; bottom: 0; left: 12px; right: 12px;
  height: 2px; background: var(--signal); border-radius: var(--radius-full);
}
```

- [ ] **Step 3: Replace insight sections CSS** (around line 1203)

Replace from `/* ── Insight Sections ──` through that section's end:

```css
/* ── Insight Sections (Analyse Tab) ──────────────────────────────────── */
.insight-section {
  background: var(--surface-card); border: 1px solid var(--border);
  box-shadow: var(--inset-hairline), var(--shadow-sm);
  border-radius: var(--radius-xl); padding: 20px 24px; margin-bottom: 16px;
}
.insight-section__title {
  font-size: var(--text-caption); font-weight: 700;
  text-transform: uppercase; letter-spacing: var(--ls-wide);
  color: var(--text-tertiary); margin-bottom: 16px;
}
.insight-donut-wrap { display: flex; align-items: center; gap: 20px; }
```

- [ ] **Step 4: Replace dividends CSS** (around line 1239)

Replace from `/* ── Dividenden Tab ──` through that section's end:

```css
/* ── Dividenden Tab ───────────────────────────────────────────────────── */
.div-kpi-grid { display: grid; grid-template-columns: repeat(4,1fr); gap: 16px; margin-bottom: 32px; }
@media (max-width: 900px) { .div-kpi-grid { grid-template-columns: repeat(2,1fr); } }
.div-kpi {
  background: var(--surface-card); border: 1px solid var(--border);
  box-shadow: var(--inset-hairline), var(--shadow-sm);
  border-radius: var(--radius-xl); padding: 20px;
}
.div-kpi__label { font-size: var(--text-caption); font-weight: 600; text-transform: uppercase; letter-spacing: var(--ls-wide); color: var(--text-tertiary); margin-bottom: 8px; }
.div-kpi__val   { font-family: var(--font-mono); font-variant-numeric: tabular-nums; font-size: var(--text-h3); font-weight: 600; color: var(--text-primary); }
.div-kpi__sub   { font-size: var(--text-caption); color: var(--text-secondary); margin-top: 4px; }
.div-table      { width: 100%; border-collapse: collapse; }
.div-th         { padding: 10px 16px; text-align: left; font-size: var(--text-caption); font-weight: 600; text-transform: uppercase; letter-spacing: var(--ls-wide); color: var(--text-tertiary); border-bottom: 1px solid var(--border-strong); background: var(--bg-raised); }
.div-th--r      { text-align: right; }
.div-td         { padding: 14px 16px; border-bottom: 1px solid var(--border-subtle); font-size: var(--text-sm); color: var(--text-primary); vertical-align: middle; }
.div-td--r      { text-align: right; }
.div-td--mono   { font-family: var(--font-mono); font-variant-numeric: tabular-nums; }
.div-yield      { font-family: var(--font-mono); font-variant-numeric: tabular-nums; font-size: var(--text-sm); font-weight: 600; color: var(--up); }
```

- [ ] **Step 5: Replace news CSS** (around lines 971 and 1262)

Replace both news sections with a single canonical block:

```css
/* ── News Tab ─────────────────────────────────────────────────────────── */
.news-grid { display: grid; gap: 16px; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); }
.news-card-new {
  display: flex; flex-direction: column; gap: 12px; padding: 20px;
  background: var(--surface-card); border: 1px solid var(--border);
  box-shadow: var(--inset-hairline), var(--shadow-sm);
  border-radius: var(--radius-xl);
  text-decoration: none; color: inherit;
  transition: background var(--ease-out-soft) 160ms, border-color var(--ease-out-soft) 160ms;
}
.news-card-new:hover { background: var(--surface-hover); border-color: var(--border-strong); }
.n-card-header      { display: flex; align-items: center; justify-content: space-between; }
.n-card-source-row  { display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--text-tertiary); }
.n-card-source      { font-weight: 600; color: var(--text-secondary); }
.n-card-badge       { font-size: 10px; font-weight: 600; padding: 2px 7px; border-radius: var(--radius-full); background: var(--signal-soft); color: var(--signal); }
.n-card-thumb       { width: 100%; height: 160px; object-fit: cover; border-radius: var(--radius-sm); }
.n-card-title       { font-size: var(--text-sm); font-weight: 600; color: var(--text-primary); line-height: 1.45; }
.n-card-snippet     { font-size: var(--text-caption); color: var(--text-secondary); line-height: 1.55; }
.n-card-footer      { display: flex; justify-content: flex-end; margin-top: auto; }
.n-card-link-txt    { font-size: var(--text-caption); font-weight: 600; color: var(--signal); display: flex; align-items: center; gap: 4px; }
```

- [ ] **Step 6: Replace guide extras CSS** (around line 1045)

Replace from `/* ── Guide Panel Extras ──` through `.guide-note`:

```css
/* ── Guide Panel ──────────────────────────────────────────────────────── */
.guide-broker        { border-bottom: 1px solid var(--border-subtle); }
.guide-broker__head  {
  width: 100%; padding: 18px 32px;
  display: flex; align-items: center; justify-content: space-between;
  background: none; border: none; cursor: pointer;
  transition: background var(--ease-out-soft) 160ms;
}
.guide-broker__head:hover { background: var(--surface-hover); }
.guide-broker__logo-wrap { width: 32px; height: 32px; border-radius: var(--radius-sm); overflow: hidden; flex-shrink: 0; }
.guide-broker__logo      { width: 32px; height: 32px; object-fit: contain; }
.guide-broker__icon {
  width: 32px; height: 32px; border-radius: var(--radius-sm);
  display: flex; align-items: center; justify-content: center;
  font-size: 13px; font-weight: 700; flex-shrink: 0;
}
.guide-broker__name        { font-size: var(--text-sm); font-weight: 600; color: var(--text-primary); }
.guide-broker__chevron-icon { color: var(--text-tertiary); transition: transform var(--ease-out-soft) 260ms; }
[data-state="open"] .guide-broker__chevron-icon { transform: rotate(90deg); }
.guide-broker__content { overflow: hidden; }
.guide-broker__inner   { padding: 8px 32px 24px; }
.guide-steps  { padding-left: 20px; margin: 0 0 16px; }
.guide-step   { font-size: var(--text-sm); line-height: 1.7; color: var(--text-secondary); margin-bottom: 6px; }
.guide-format { display: flex; align-items: center; gap: 8px; font-size: var(--text-caption); }
.guide-format__label { color: var(--text-tertiary); font-weight: 600; text-transform: uppercase; letter-spacing: var(--ls-wide); }
.guide-format__val   { font-family: var(--font-mono); color: var(--text-primary); background: var(--surface-hover); padding: 2px 8px; border-radius: var(--radius-full); }
.guide-body   { flex: 1; overflow-y: auto; }
.guide-note   { font-size: var(--text-caption); color: var(--warning); background: var(--warning-soft); border-radius: var(--radius-sm); padding: 10px 14px; margin-top: 12px; }
```

- [ ] **Step 7: Build**

```bash
npm run build
```

Expected: exit 0.

- [ ] **Step 8: Commit**

```bash
git add style.css
git commit -m "feat: migrate donut, analyse, insights, dividends, news, guide CSS to canonical tokens"
```

---

### Task 13: Fix ErrorBoundary + utils.js

**Files:**
- Modify: `src/components/ErrorBoundary.jsx`
- Modify: `src/lib/utils.js`

- [ ] **Step 1: Update ErrorBoundary.jsx inline styles**

In `src/components/ErrorBoundary.jsx`, replace the full `render()` return with:

```jsx
render() {
  if (this.state.err) {
    return (
      <div style={{ color: 'var(--text-primary)', padding: '32px 20px', fontFamily: 'var(--font-mono)', fontSize: '12px', background: 'var(--bg-base)', minHeight: '100vh' }}>
        <div style={{ fontSize: '18px', marginBottom: '16px', color: 'var(--down)' }}>⚠ Render Error</div>
        <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all', opacity: 0.8, fontSize: '11px' }}>{String(this.state.err)}</pre>
        <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all', opacity: 0.5, fontSize: '10px', marginTop: 12 }}>{this.state.err?.stack || ''}</pre>
      </div>
    );
  }
  return this.props.children;
}
```

- [ ] **Step 2: Update maskStyle in utils.js**

In `src/lib/utils.js`, line 46 — replace:

```js
export const maskStyle = (isPrivacy) => isPrivacy ? { filter: 'blur(5px)', transition: 'filter 0.2s ease', opacity: 0.8, pointerEvents: 'none' } : { transition: 'filter 0.2s ease' };
```

with:

```js
export const maskStyle = (isPrivacy) => isPrivacy ? { filter: 'blur(9px)', transition: 'filter 0.2s ease', opacity: 0.8, pointerEvents: 'none' } : { transition: 'filter 0.2s ease' };
```

(9px matches the `--privacy-blur: 9px` token in `:root`.)

- [ ] **Step 3: Build**

```bash
npm run build
```

Expected: exit 0.

- [ ] **Step 4: Commit**

```bash
git add src/components/ErrorBoundary.jsx src/lib/utils.js
git commit -m "fix: ErrorBoundary canonical tokens, maskStyle blur 9px (matches --privacy-blur)"
```

---

### Task 14: Remove compat alias block + dead code cleanup

Final sweep: remove compat aliases, fix any remaining compat token references, delete dead code.

**Files:**
- Modify: `style.css`
- Delete: `src/components/HoldingRow.jsx`

- [ ] **Step 1: Remove compat alias block from style.css**

Delete lines 140–159 from style.css — the `/* ── Backward-compat aliases ──` block. The closing `}` of `:root` (line 160) stays. Lines to delete:

```css
  /* ── Backward-compat aliases — remove after style.css is fully migrated ── */
  --bg: var(--bg-base);
  --bg-sub: var(--bg-raised);
  --surface: var(--surface-glass);
  --fg: var(--text-primary);
  --fg-mute: var(--text-secondary);
  --fg-inactive: var(--text-tertiary);
  --rule: var(--border);
  --rule-strong: var(--border-strong);
  --green: var(--up);
  --red: var(--down);
  --blue: var(--signal);
  --accent-glow: rgba(241, 235, 221, 0.12);
  --radius-lg: 24px;
  --radius-sm: 10px;
  --sans: var(--font-sans);
  --mono: var(--font-mono);
  --ease-apple: var(--ease-out-deep);
  --spring-heavy: var(--ease-out-deep);
  --glass: blur(var(--blur)) saturate(150%);
```

- [ ] **Step 2: Scan for remaining compat token usages in style.css**

```bash
grep -n "var(--bg)\b\|var(--bg-sub)\|var(--surface)\b\|var(--fg)\b\|var(--fg-mute)\|var(--fg-inactive)\|var(--rule)\b\|var(--rule-strong)\|var(--green)\b\|var(--red)\b\|var(--blue)\b\|var(--sans)\b\|var(--mono)\b\|var(--ease-apple)\|var(--spring-heavy)\|var(--glass)\b\|var(--accent-glow)\|var(--radius-lg)\b" /home/luca/Dokumente/Docker/celex-release/style.css
```

For each hit apply the mapping table at the top of this plan. The most common remaining hits will be in the `details-overlay/details-sheet` block (lines 825–919) and the `/* ── Interactive Button Styles ──` block (~line 1030). Common patterns to fix:
- `var(--surface)` in `.details-sheet`, `.details-visual`, `.details-list-wrap` → `var(--surface-glass)` for the sheet, `var(--bg-raised)` for the visual area
- `var(--rule)` throughout → `var(--border)`
- `var(--fg)` throughout → `var(--text-primary)`
- `var(--fg-mute)` → `var(--text-secondary)`
- `var(--bg)`, `var(--bg-sub)` → `var(--bg-base)`, `var(--bg-raised)`
- `var(--green)` → `var(--up)`, `var(--red)` → `var(--down)`
- `var(--glass)` in `backdrop-filter` → `blur(var(--blur)) saturate(150%)`
- `var(--accent-glow)` as a color → remove the hover box-shadow or replace with `var(--glow-accent)`
- `var(--ease-apple)` → `var(--ease-out-deep)`, `var(--spring-heavy)` → `var(--ease-out-deep)`
- `var(--radius-lg)` → `var(--radius-xl)`

Also update `.up` and `.dn` utility classes (around line 737):
```css
/* Before */
.up { color: var(--green) !important; font-weight: 600; }
.dn { color: var(--red) !important; font-weight: 600; }
/* After */
.up { color: var(--up) !important; font-weight: 600; }
.dn { color: var(--down) !important; font-weight: 600; }
```

- [ ] **Step 3: Scan for compat token usages in JSX files**

```bash
grep -rn "var(--fg)\|var(--bg)\|var(--rule)\|var(--green)\|var(--red)\|var(--blue)\|var(--mono)\|var(--sans)" /home/luca/Dokumente/Docker/celex-release/src/
```

Fix any inline style hits. At minimum expect to find nothing after previous tasks, but verify.

- [ ] **Step 4: Remove dead CSS classes**

Find and delete these blocks — they are no longer referenced by any JSX after this migration:
- `.pm-panel`, `.pm-panel-header`, `.pm-panel-title`, `.pm-search` (around lines 363–381)
- `.badge` (around line 470)
- `.demo-btn`, `.demo-btn:hover` (in upload section — replaced by `.cx-btn`)
- `.guide-trigger`, `.guide-trigger:hover` (replaced by `.cx-btn--ghost`)
- `.nav__link`, `.nav__link--active`, `.nav__settings-btn` (replaced by `.cx-navitem`, `.cx-iconbtn`)

- [ ] **Step 5: Delete HoldingRow.jsx**

```bash
rm src/components/HoldingRow.jsx
```

Confirmed dead: `grep -rn "import HoldingRow" src/` returns no results.

- [ ] **Step 6: Build**

```bash
npm run build
```

Expected: exit 0 with zero `var(--xxx)` undefined warnings. If the build fails, check the grep output from Steps 2–3 for missed references and fix them.

- [ ] **Step 7: Verify in browser**

```bash
npm run dev
```

Open http://localhost:5173 and verify:
- Dark background (`--bg-base` #06080F) loads without flash
- Nav bar uses glass-tint navy tint
- Ticker shows with glass-1 background
- KPI stat blocks use cx-card surface (subtle card outlines)
- Demo mode: load demo data, confirm amber warning banner
- Open Settings panel: verify glass panel, cream toggle, cream active segs
- Open Broker Guide: verify glass panel and accordion
- Open a legal modal: verify glass container over scrim backdrop
- Load demo: hold a card in mobile view, confirm figure rule (mono tabular-nums)

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: remove compat alias block and dead code — design system migration complete"
```

---

## Self-Review

**Spec coverage check:**
- ✅ Section 1 (token layer, alias removal) → Tasks 1 + 14
- ✅ Section 2 (cx-card, celex-glass, cx-stat) → Task 1 primitives; Tasks 4, 9, 11, 12 CSS
- ✅ Section 3 (nav, ticker) → Tasks 2, 3
- ✅ Section 4 (cx-assetrow, cx-badge, figure rule, HoldingCard) → Task 1 + Task 9
- ✅ Section 5 (cx-btn, cx-switch, cx-seg, cx-input) → Tasks 1, 7, 8
- ✅ Section 6 (celex-glass panels, modals) → Tasks 8, 11
- ✅ Section 7 (landing screen) → Task 5
- ✅ Privacy mode (maskStyle unchanged mechanism) → Task 13 (blur value only)
- ✅ Dead code (HoldingRow) → Task 14

**No placeholders:** Every step has exact CSS or exact JSX diffs.

**Type/name consistency:** CSS class names used in JSX steps match exactly what is defined in the CSS steps in Task 1.
