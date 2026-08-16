# Terminal Redesign — Complete Visual & IA Overhaul

**Date:** 2026-08-16
**Scope:** Full redesign of the Celex Tracker web app — visual system, information architecture, every screen, the SEO/no-JS entry in `index.html`, and the CSS/component architecture that carries them.
**Direction:** Bloomberg-style terminal, dark-only, with a user-switchable density mode. Desktop-first; mobile reduced to core screens.
**Files touched:** `index.html`, `style.css` (dissolved into `src/styles/`), every file under `src/components/` (reorganised into `src/shell/`, `src/ui/`, `src/screens/`), `src/App.jsx`, `src/main.jsx`, `src/lib/settings.js`, new `src/lib/portfolio.js` / `useLivePrices.js` / `useRoute.js` / `useHotkeys.js`, new `src/context/PortfolioCtx.js` / `BreakpointCtx.js`, `tests/`, `SKILL.md`, `public/` (self-hosted fonts).

---

## Goal

Replace the current frosted-glass, card-based dark UI with a dense, rectilinear investment terminal: monospace numerals, hairline-separated panels, a persistent KPI header, a flat sidebar, and a status bar. The redesign also flattens the navigation, promotes the holdings table to a full screen, and repairs a set of correctness, accessibility, and privacy defects found in the existing implementation.

## Non-goals

- No new product features (no accounts, no cloud sync, no watchlist, no alerts). The accounts/cloud-sync spec (`2026-07-21`) is unaffected and remains a separate future project.
- No framework change. React 18 + Vite + plain JS stay. No Tailwind, no CSS modules, no TypeScript, no new runtime dependency.
- No command palette. Keyboard shortcuts only.
- No change to the CSV parsing logic or the market-data layer beyond moving code between files.
- No light mode.

## Decisions taken during brainstorming

| Question | Decision |
|---|---|
| Scope | Full app UI + landing/entry + information architecture |
| Aesthetic | Terminal / Bloomberg |
| Density | Switchable: `comfortable` (default) and `compact` |
| Mobile | Desktop-first; mobile gets core screens only |
| Tech | Stack unchanged; `style.css` rewritten and split into layers |
| Theme | Dark only; light mode removed |
| Landing | Same visual language as the app, more generous rhythm |
| Navigation | Sidebar + status bar, flat (no nested sub-tabs) |
| Execution | Direct rebuild in place (no throwaway prototype), stepwise |

---

## 1. Visual system

### 1.1 Substrate

Frosted glass is removed entirely. `backdrop-filter: blur(24px) saturate(150%)` is expensive, soft, and the opposite of a terminal. Surfaces become opaque and are separated by 1px hairlines. Navy saturation is pulled far back; brand kinship survives as a slight blue cast in the substrate plus navy/cream in the logo and accent.

| Token | Value | Use |
|---|---|---|
| `--bg-void` | `#06070B` | Page ground |
| `--bg-panel` | `#0A0C12` | Panels, sidebar |
| `--bg-raised` | `#10131B` | Table head, row hover |
| `--bg-sunken` | `#040508` | Inputs, chart plot area |
| `--line-soft` | `#12151D` | Separation within a group |
| `--line` | `#1B1F2A` | Default hairline |
| `--line-hard` | `#2A303F` | Panel outer edge, focus |

### 1.2 Ink

| Token | Value | Contrast vs `--bg-void` |
|---|---|---|
| `--ink-1` | `#E8E6E1` | 16.14:1 |
| `--ink-2` | `#A2A7B4` | 8.36:1 |
| `--ink-3` | `#767C8B` | 4.82:1 |

`--ink-3` replaces the previously intended `#6B7180`, which measured **4.12:1 and fails WCAG AA** for body text.

### 1.3 Signal colours (reserved)

| Token | Value | Contrast | Meaning |
|---|---|---|---|
| `--up` | `#34D88E` | 10.89:1 | Gain |
| `--down` | `#FF5C61` | 6.67:1 | Loss |
| `--flat` | `#8A8F9E` | 6.24:1 | Exactly 0.00 |
| `--warning` | `#FFCB57` | 13.36:1 | Stale data, sync failure |
| `--signal` | `#6E8BFF` | 6.52:1 | Selection, focus |

`--flat` is new. Today a 0.00 % change renders green (`gainEur >= 0`), which is factually wrong.

Signal colours are **reserved**: they never appear as categorical series colours.

### 1.4 Categorical chart palette

The existing `DS_PALETTE` in `AssetAllocationCard.jsx:32` fails validation against the new ground:

```
[FAIL] Lightness band    all 7 outside L 0.48–0.67
[FAIL] Chroma floor      #C9BFA8 reads as gray
[FAIL] CVD separation    #57F0A8 ↔ #C9BFA8  ΔE 4.9 (deutan)
```

It also reuses `--up` green and `--down` red as category colours, colliding with P&L semantics.

Replacement, derived in OKLCH with red and green hue ranges excluded, validated over **all** pairs (not just adjacent):

| Token | Value | Name |
|---|---|---|
| `--cat-1` | `#0095FC` | Azure |
| `--cat-2` | `#4F50DE` | Indigo |
| `--cat-3` | `#982F93` | Magenta |
| `--cat-4` | `#00998A` | Teal |
| `--cat-5` | `#A28D00` | Gold |
| `--cat-6` | `#9D4700` | Rust |

```
Palette (dark, surface #06070B, categorical): 6 slots — ALL CHECKS PASS
```

Series 7 and beyond are never given a generated hue; they fold into an "Other" bucket.

**Sequential ramp** (dividend heatmap): single hue (gold), light → dark, lightest step ≥ 2:1 against the ground. Replaces today's opacity stepping, which is not comparable across differing backgrounds.

### 1.5 Typography

- **UI:** Inter (400/500/600). Plus Jakarta Sans is a rounded humanist geometric and works against the terminal character.
- **Data:** JetBrains Mono (400/500) for every number, ticker, ISIN and timestamp.
- Both **self-hosted**. Today they load from `fonts.googleapis.com` (`index.html:189–194`), which sends every visitor's IP to Google — a direct contradiction of the product's privacy promise and a GDPR liability in Germany.
- Base UI size drops from 15px to 13px; table data 12–13px mono; labels 10–11px uppercase, 0.1em tracking.
- `font-variant-numeric: tabular-nums lining-nums` is enforced globally on numerals so columns align.

### 1.6 Density

`<html data-density="comfortable|compact">` switches exactly four tokens; everything else derives from them.

| Token | comfortable | compact |
|---|---|---|
| `--row-h` | 40px | 28px |
| `--cell-pad-x` | 12px | 8px |
| `--text-data` | 13px | 12px |
| `--panel-gutter` | 16px | 10px |

There is no second layout. `comfortable` is the default. On mobile the control is hidden and `comfortable` is forced.

### 1.7 Shape, effects, motion

- Radii drop to `--r-sm: 2px`, `--r-md: 4px`, `--r-lg: 6px`. Panels are rectangles with hairlines, not cards with shadows.
- One shadow token, used only for overlays.
- No hover lift, no press scale. Hover = background step + hairline. Active = 2px left accent edge.
- Motion only where it carries information: price flash 160ms, sync pulse, panel slide. `prefers-reduced-motion` reduces everything to opacity.

### 1.8 Light mode removal

The `.light` block (`style.css:150–216`), the theme row in `SettingsPanel`, and the inline theme script (`index.html:196–206`) are removed. Existing `app_settings_v1.theme` values are migrated away, not left dangling (see §4.4).

---

## 2. Shell & information architecture

### 2.1 Regions

```
┌──────────┬─────────────────────────────────────────────┐
│          │  KPI BAR    (persistent on all data screens) │
│ SIDEBAR  ├─────────────────────────────────────────────┤
│  200px   │  TICKER BAND (optional, existing setting)    │
│          ├─────────────────────────────────────────────┤
│          │  CONTEXT ROW: screen title + screen actions  │
│          ├─────────────────────────────────────────────┤
│          │  CONTENT (scrolls)                           │
├──────────┴─────────────────────────────────────────────┤
│ STATUS BAR 28px — sync · positions · EUR · privacy · v  │
└────────────────────────────────────────────────────────┘
```

The **KPI bar** is the defining change: Net Value, Unrealized P&L, Total Return and Day Change are visible on every data screen, not only on the portfolio tab. It is one row — mono numerals, 10px uppercase labels above, vertical hairlines between cells — not four cards.

### 2.2 Flat navigation

| # | Screen | Origin | Change |
|---|---|---|---|
| 1 | Overview | `PortfolioTab` | KPI bar, history chart, top-5 positions, compact allocation |
| 2 | Positions | `PortfolioManagerPanel` | Becomes a full-width screen of its own |
| 3 | History | `AnalyseTab` → Verlauf | Large `PerformanceChart`, range selector |
| 4 | Allocation | `AnalyseTab` → Einblicke | Asset / sector / region + drilldown table |
| 5 | Dividends | `DividendenTab` | Content unchanged, re-laid out |
| 6 | Simulation | `SimulationTab` | Leaves the Analyse sub-menu, becomes visible |
| 7 | News | `NewsTab` | Content unchanged, re-laid out |

Below a hairline in the sidebar: Settings, Guide, Feedback as icon+label rows (today they are icon buttons in the header).

### 2.3 Routing

Today only `/` and `/demo` exist; the active tab lives solely in `useState`, so a reload loses context and nothing is linkable. A small `useRoute` hook on the History API synchronises path ↔ screen (`/positionen`, `/verlauf`, `/allokation`, `/dividenden`, `/simulation`, `/news`). No router dependency. `/demo` keeps working exactly as today.

### 2.4 Empty state

Without holdings, screens 2–7 are visible in the sidebar but disabled (dimmed, not clickable), so the user sees what awaits after import. Content shows the import screen. This replaces the silent fallback in `App.jsx:119`.

### 2.5 Mobile

- Sidebar becomes a bottom bar with four entries: Overview · Positions · Dividends · More. "More" opens a sheet containing History, Allocation, Simulation, News, Settings, Guide.
- Status bar is dropped; sync state becomes a compact chip below the KPI bar.
- Tables render as the existing `HoldingCard` list.
- Density control hidden; `comfortable` forced.
- Simulation and the allocation drilldown show results only, no multi-chart grids.

### 2.6 Overlays

Five hand-built overlays (Settings, Guide, Feedback, Legal, Changelog) collapse onto two primitives: `Drawer` (right, 380px) for Settings/Guide/Feedback and `Dialog` (centred) for Legal/Changelog. Focus trap, Esc-to-close and scroll lock then exist once instead of five times.

### 2.7 Keyboard

`1`–`7` jump to screens, `p` privacy, `d` density, `r` sync, `Esc` closes overlays, `?` shows the shortcut list — all inert while an input is focused.

---

## 3. Screens

### 3.1 Import / empty state

Upload zone becomes a rectangle with a dashed hairline; icon, title, broker list. The four-step progress indicator stays but is **decoupled from the timer**: today the steps are hard-wired to `setTimeout` at 350/750/1150/1500 ms (`PortfolioTab.jsx:197`), simulating work that has already finished. It must reflect real parse progress and skip ahead when the import is faster.

Below: CTAs (Import / Demo / Guide), the feature list as a two-column hairline list, then `FAQSection`.

### 3.2 Overview

KPI bar (persistent) · history chart at full width · below, two columns: **Top-5 positions** as a compact table with "show all →", and **allocation** as a stacked weight bar with legend. The `overview-left` / `overview-right` split is retired.

The chart collapse toggle (`chartCollapsed`, localStorage `pref_chart_collapsed`) is removed — there is nothing left to collapse on a dedicated screen.

### 3.3 Positions

Full width, dense table, sticky header.

Columns: `Position · Symbol · Qty · Price · Value · Weight % · P&L € · P&L % · Day %`

Today value and P&L are stacked inside one cell (`pm-pnl__top` / `pm-pnl__sub`, `PortfolioManagerPanel.jsx:163`), which prevents sorting by P&L and breaks column alignment. One number per cell, right-aligned, mono, tabular.

New: click-to-sort on every column, column chooser, and a totals row. Row hover = background step; arrow keys move selection; Enter opens the detail.

The dividend sub-tab of this table (`pmTab === 'dividenden'`, lines 207–253) is **removed** — it duplicates the Dividends screen and re-fetches the same data on switch.

### 3.4 History

One chart, full width. Range segments (`1W · 1M · 3M · 1Y · Max`) in a row above; benchmark selector on the right.

Portfolio and benchmark share **one axis**, both plotted as percentage change from the start of the range. *Correction to the brainstorming note: the existing `PerformanceChart` already normalises this way (`PerformanceChart.jsx:275`) — there is no dual-axis bug to fix, only the rule to preserve.*

Marks: 2px line, portfolio in `--cat-1`, benchmark in `--ink-3` dashed; crosshair with tooltip; the last value is labelled directly at the line end instead of in a legend box. Under privacy mode both the y-axis labels and the tooltip are masked — otherwise the axis reveals exactly what the mode hides.

### 3.5 Allocation

**Only asset classes stay a donut** (three segments — ETF/Stock/Crypto). **Sectors and regions become horizontal, descending-sorted bars.** A twelve-segment donut is guesswork; a sorted bar is readable. Donut segments get a 2px ground-coloured gap; bars get direct value labels at the end. The drilldown table stays as today.

**Privacy defect:** `AssetLogo` (`AssetAllocationCard.jsx:78`) loads favicons from `https://www.google.com/s2/favicons?domain=…`, sending one request to Google per held position — leaking exactly the data the product promises never leaves the browser. A **second instance** of the same leak sits in `GuidePanel.jsx:78`, which fetches a favicon per broker. Both are removed in favour of locally drawn tiles, and `tests/screens.spec.js` asserts that no request reaches a Google host.

### 3.6 Dividends

KPI row (annual dividend, avg yield, next payout) · monthly bars · heatmap · table. Heatmap uses the sequential gold ramp from §1.4. Monthly bars: 4px rounded data ends anchored to the baseline.

### 3.7 Simulation

Two columns: chart on the left (wealth vs contributions, both in €, one axis — correct as is), controls on the right. Sliders gain a mono number field alongside so exact values are enterable. The three result tiles move above the chart.

### 3.8 News

Dense list instead of cards: timestamp (mono, relative) · source · headline · related symbol as a tag. Filter by position in the context row.

### 3.9 SEO / no-JS entry in `index.html`

The `#app-fallback` block keeps its purpose but loses its ~40 inline `style` attributes in favour of classes from the new stylesheet. The inline theme script is removed (no light mode). Google Fonts links are replaced by self-hosted `@font-face` rules. All meta tags, structured data and fallback copy are preserved verbatim.

`index.html:217` and the `sr-only` heading in `App.jsx` both carry an H1. *Correction: they are not simultaneous — React replaces the `#app-fallback` block on mount, so exactly one exists at a time.* The real defect is that their wording differs, which splits the crawled headline between JS and no-JS renderings. They are aligned to identical copy rather than one being deleted.

---

## 4. Architecture

### 4.1 CSS layers

```css
@layer reset, tokens, base, primitives, layout, screens, utilities, legacy;
```

```
src/styles/
  index.css          layer declaration + imports (single entry point)
  01-reset.css
  02-tokens.css      colour · type · grid · radii · motion · density
  03-base.css        html/body, base typography, focus, scrollbars, selection
  04-primitives.css  cx-* — button, input, tag, badge, segment, switch, table
  05-layout.css      shell · sidebar · KPI bar · context row · status bar · drawer · dialog
  06-screens/        import · positions · overview · history · allocation ·
                     dividends · simulation · news
  07-utilities.css
  99-legacy.css      the old stylesheet, bottom layer, shrinks to zero
```

`99-legacy.css` is what makes an in-place rebuild safe: the entire old stylesheet moves there and sits **below** everything new in the cascade. The app runs at every point, each migration step deletes only the block it replaced, and the file's remaining size is the progress metric. It is deleted at the end.

**Delivery.** Today `index.html` loads `/style.css` via `<link>`, bypassing Vite — unminified, unhashed. `main.jsx` will import `src/styles/index.css` so Vite bundles it. A small critical block stays inline in `<head>` (ground colour, font family, base ink) to prevent a flash before JS.

**Naming.** The parallel prefixes `pm-`, `ins-`, `n-`, `sim-`, `dash-`, `summary__`, `cx-` reduce to two: `cx-` for primitives, `s-<screen>__element` for screen-specific rules.

### 4.2 Component structure

```
src/shell/     AppShell · Sidebar · KpiBar · ContextBar · StatusBar
src/ui/        Drawer · Dialog · DataTable · Sparkline · Donut · BarList
src/screens/   Import · Overview · Positions · History · Allocation ·
               Dividends · Simulation · News
src/lib/       portfolio.js · useLivePrices.js · useRoute.js · useHotkeys.js
src/context/   PortfolioCtx · BreakpointCtx  (+ existing Lang/Currency/Privacy)
```

### 4.3 Extracting the data layer

`refreshLive`, the polling interval and the `visibilitychange` handler live in `PortfolioTab.jsx:60–166` — inside a view. That is precisely why a global KPI bar is impossible today: the data exists only within that one tab. They move into `useLivePrices.js` and are exposed via `PortfolioCtx`.

The derived metrics (`totalValue`, `totalGainEur`, `totalGainPct`, `dayChange`) from `PortfolioTab.jsx:332–338` become pure functions in `lib/portfolio.js`, testable without a browser.

Breakpoint logic exists **three times** today — `usePlatformHook` (`NavTabs.jsx:6`), an identical `usePlatform` (`PortfolioTab.jsx:17`), plus media queries — running two resize listeners for the same information. One `BreakpointCtx` at app level replaces both. Thresholds: 600 / 1024, plus 1440 as the terminal's max width.

Oversized files are split: `AssetAllocationCard.jsx` (534 lines) → donut, weight bar, table, detail. `PortfolioTab.jsx` (435 lines) → import, overview, positions. Inline styles in components are removed in favour of classes.

### 4.4 Settings migration

`app_settings_v1` → `app_settings_v2`: `theme` removed, `density` added. A migration function reads the old value and rewrites once. Portfolio keys (`port_v2`, `port_synced`, `live_prices_v1`, `isin_*`) are **not touched** — no existing user loses data.

### 4.5 Design-system source of truth

`SKILL.md` currently documents Geist and 16px radii while `style.css` implements Plus Jakarta Sans and 8px radii. After the rebuild, `SKILL.md` is regenerated from `02-tokens.css` so the two cannot drift again.

---

## 5. Execution order

Each step leaves the app runnable.

| # | Step | Visible? |
|---|---|---|
| 1 | Layer scaffold, tokens, self-hosted fonts, old stylesheet → `legacy` | no |
| 2 | New primitives (`cx-*`) | partly |
| 3 | Shell: sidebar, KPI bar, context row, status bar, routing, breakpoint/density context | **major** |
| 4 | Data layer: `PortfolioCtx`, `useLivePrices`, `lib/portfolio.js` | no |
| 5–12 | Screens one at a time: import · positions · overview · history · allocation · dividends · simulation · news | per screen |
| 13 | Overlays onto `Drawer`/`Dialog`, settings migration | yes |
| 14 | Remove light mode; `index.html` (fallback, fonts, critical CSS) | yes |
| 15 | Close privacy leaks, keyboard, a11y pass | yes |
| 16 | Empty and delete `legacy.css`, dead rules, changelog entry | no |

## 6. Verification

Playwright is already configured (`tests/`, reference screenshots in `tests/screenshots/dark-*.png`). `baseURL` points at `http://celex-release`; locally use `BASE_URL=http://localhost:5173`.

- **Pure logic:** tests for `lib/portfolio.js` and `lib/csv.js` without a browser — metrics, zero values, empty portfolio, negative holdings.
- **Per screen:** a Playwright run against `/demo` asserting the screen renders, the KPI bar values are correct, and no console errors occur.
- **Both densities:** every screen once in `comfortable` and once in `compact`.
- **Mobile:** a 390×844 run for Overview, Positions, Dividends and the "More" sheet.
- **Colour:** the palette validator runs as a repo script against the token file, so the palette cannot silently regress.
- **A11y:** focus order through the shell, focus trap in drawer and dialog, `prefers-reduced-motion`, contrast spot checks.
- **Screenshots:** the reference images are re-captured after completion, not before — they document the target state.

## 7. Risks

**SEO.** The site depends on organic traffic (meta tags, `sitemap.xml`, FAQ markup). The two H1 variants are aligned to identical copy; all meta tags, structured data and fallback copy are preserved verbatim.

**Data loss.** Only `app_settings_v1` is migrated; portfolio keys are untouched. Users who had light mode active land on dark — the deliberate decision from §1.8.

**Bundle.** Self-hosted fonts cost roughly 150–200 KB of WOFF2 but remove two third-party connections and two DNS lookups. Only the weights actually used ship (Inter 400/500/600, JetBrains Mono 400/500).

**Size.** Sixteen steps is a lot. `legacy.css` plus the stepwise order mean work can stop at any point without leaving a broken app.

**The terminal style itself.** The accessibility trade-off is deliberate and accepted, softened by `comfortable` as the default density.

## 8. Open follow-ups

- Re-capture `tests/screenshots/*` after step 16.
- Decide whether the removed dividend sub-table in Positions should return as a column toggle instead.
- `AGENTS.md`/`SKILL.md` regeneration is part of step 16, not a separate project.
