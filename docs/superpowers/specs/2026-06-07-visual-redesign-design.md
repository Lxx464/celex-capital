# Celex Tracker — Visual Redesign Spec
**Date:** 2026-06-07  
**Scope:** Full-app visual refresh using the Celex Strategy design system  
**Approach:** Option 2 — CSS + JSX class migration (no layout restructuring, no component API changes)

---

## Goal

Apply the Celex Strategy design system (at `~/celex-design-system/`) across the entire app. Every component adopts the design system's `cx-*` CSS class naming, token usage, and visual patterns. The backward-compat alias block is removed from `style.css`. The result is a visually premium, cohesive app whose CSS is intentional and directly maps to the design system.

No React component APIs change. No new screens are added. Layout structure (top nav, tab routing, panel slide-ins) stays as-is.

---

## Section 1 — Token Layer & CSS Structure

### Compat alias removal
The backward-compat alias block in `style.css` (lines 140–159) maps legacy names (`--bg`, `--fg`, `--sans`, `--ease-apple`, `--spring-heavy`, `--glass`, `--radius-lg`, `--radius-sm`, etc.) to canonical design system tokens. This block is removed once all component CSS and JSX references are updated to use canonical names.

**Alias → canonical mapping:**
| Alias | Canonical |
|---|---|
| `--bg` | `--bg-base` |
| `--bg-sub` | `--bg-raised` |
| `--surface` | `--surface-glass` |
| `--fg` | `--text-primary` |
| `--fg-mute` | `--text-secondary` |
| `--fg-inactive` | `--text-tertiary` |
| `--rule` | `--border` |
| `--rule-strong` | `--border-strong` |
| `--green` | `--up` |
| `--red` | `--down` |
| `--blue` | `--signal` |
| `--sans` | `--font-sans` |
| `--mono` | `--font-mono` |
| `--ease-apple` | `--ease-out-deep` |
| `--spring-heavy` | `--ease-out-deep` |
| `--glass` | use `backdrop-filter: blur(var(--blur)) saturate(150%)` directly |
| `--accent-glow` | `--glow-accent` |
| `--radius-lg` (compat override = 24px) | `--radius-xl` (24px) — use this name, same value |
| `--radius-sm` (compat override = 10px) | `--radius-sm` (12px) — accept the 2px delta, it's within squircle intent |

### style.css structure after migration
1. `@import` — Google Fonts (Geist + Geist Mono)
2. `:root` — all design system tokens (colors, type, spacing, effects, motion, privacy)
3. Base reset — `*`, `html`, `.celex-ambient`, `::selection`, scrollbars
4. Layout primitives — `.app-root`, `.app-main`, `.shell`
5. Component styles — one clearly labelled region per component, ordered: nav → ticker → landing → portfolio → analyse → dividends → news → settings → guide → legal → FAQ → error
6. Animations & utilities at the bottom

---

## Section 2 — Core Surfaces & Cards

### Standard card — `.cx-card`
```css
background: var(--surface-card);       /* rgba(255,255,255,0.05) */
border: 1px solid var(--border);       /* rgba(255,255,255,0.10) */
box-shadow: var(--inset-hairline), var(--shadow-md);
border-radius: var(--radius-xl);       /* 24px */
```

### Interactive card hover
```css
background: var(--surface-hover);      /* rgba(255,255,255,0.08) */
/* text color does NOT change on hover */
```

### Frosted panel — `.celex-glass`
Used for Settings, Guide, and Legal modal surfaces:
```css
background: var(--surface-glass);      /* rgba(20,25,56,0.55) */
backdrop-filter: blur(var(--blur)) saturate(150%);
-webkit-backdrop-filter: blur(var(--blur)) saturate(150%);
border: 1px solid var(--border);
box-shadow: var(--inset-hairline), var(--shadow-xl);
border-radius: var(--radius-2xl);      /* 32px */
```

### KPI stat block — `.cx-stat`
- Label: `--text-tertiary`, `--text-caption`, uppercase spaced (`.celex-eyebrow` treatment)
- Value: `--text-h2`, weight 600, `--font-mono`, `tabular-nums`
- Delta: `cx-badge--up` or `cx-badge--down` pill

---

## Section 3 — Navigation

### Nav bar (`NavTabs.jsx`)
```css
background: var(--glass-tint);
backdrop-filter: blur(var(--blur)) saturate(150%);
border-bottom: 1px solid var(--border);
```

### Nav items — `.cx-navitem`
- **Resting:** `--text-secondary`, no background
- **Hover:** `--surface-hover` pill background, `--text-primary`
- **Active:** `--text-primary` + 2px `--signal` bottom indicator line

### Settings / icon buttons — `.cx-iconbtn`
- 40×40px, `border-radius: var(--radius-full)`
- Resting: `--surface-card` background, `--text-tertiary` icon
- Hover: `--surface-hover` background, `--text-primary` icon

### Ticker bar (`Ticker.jsx`)
```css
background: var(--glass-1);            /* rgba(255,255,255,0.03) */
border-top: 1px solid var(--border);
font-family: var(--font-mono);
font-variant-numeric: tabular-nums;
```
Positive values: `--up`. Negative values: `--down`.

---

## Section 4 — Data Display

### Holding rows — `.cx-assetrow` (`HoldingRow.jsx`)
- Height: `var(--row-h)` — 56px
- Left: ticker in `--text-primary` weight 600; name in `--text-tertiary` `--text-caption`
- Right: value in `--font-mono` tabular; return % as `cx-badge--up` / `cx-badge--down` pill
- Hover: background `--surface-hover`, text unchanged
- Separator: `1px solid var(--border-subtle)` between rows

### Figure rule (global)
Every monetary value, percentage, price, or numeric quantity across the entire app uses:
```css
font-family: var(--font-mono);
font-variant-numeric: tabular-nums;
```
No exceptions.

### Mobile cards (`HoldingCard.jsx`)
`cx-card` surface, 2-column grid for detail values, same figure rule.

### Badges — `.cx-badge`
- Gain: `.cx-badge--up` — mint green `--up` on `--up-soft` background
- Loss: `.cx-badge--down` — coral `--down` on `--down-soft` background
- Live: `.cx-badge--signal` — signal blue
- Warning: `.cx-badge--warning` — amber

---

## Section 5 — Interactive Controls

### Buttons — `.cx-btn`
| Variant | Background | Text | Hover |
|---|---|---|---|
| `cx-btn--primary` | `--accent` (cream) | `--accent-ink` (navy) | brightness up + `--glow-accent` |
| `cx-btn--secondary` | `--surface-card` glass | `--text-primary` | `--surface-hover` |
| `cx-btn--ghost` | transparent | `--text-secondary` | subtle fill |
| `cx-btn--danger` | `--down-soft` | `--down` | deeper `--down-soft` |

All buttons scale to `0.97` on press (`:active`). Small variant: `cx-btn--sm`.

### Switches — `.cx-switch` (`SettingsPanel.jsx`)
- Track off: `--surface-card` + `--border`
- Track on: `--accent` cream fill
- Thumb: cream circle, `--ease-spring 260ms` transition

### Segmented controls — `.cx-seg`
Chart range pickers (1D / 1W / 1M / 1Y). Active segment: cream fill. Container: glass pill.

### Inputs — `.cx-input`
- Background: `--surface-card`
- Border: `--border` resting, `--border-strong` focus
- Focus ring: `--ring` (3px signal-blue at 45%)
- Mono variant (numeric fields): `font-family: var(--font-mono)`

---

## Section 6 — Panels & Modals

### Settings & Guide panels
Both use `.celex-glass` surface (defined in Section 2). Slide in from right with `appleSlideUp` animation.

- Header: title in `--text-h4` weight 600; close as `cx-iconbtn--bare`
- Rows: label left `--text-secondary`, control right (switch / seg / select)
- Group dividers: `1px solid var(--border-subtle)`
- Destructive zone: separated by divider at bottom, `cx-btn--danger` buttons

### Legal modal (`LegalModal.jsx`)
- Backdrop: `--scrim` (`rgba(6,8,15,0.62)`) + `backdrop-filter: blur(16px)`
- Surface: `.celex-glass` centered panel, `--radius-2xl`
- Entry: `appleSlideUp` at `var(--ease-out-deep) 260ms`

### FAQ accordion (`FAQSection.jsx`)
- Each item: `cx-card` row
- Collapsed: question in `--text-primary`, chevron in `--text-tertiary`
- Expanded body: grid-row height transition at `var(--ease-out-deep)`

### Error boundary (`ErrorBoundary.jsx`)
- Background: `--bg-base`
- Error text: `--down`
- Stack trace: `--font-mono` `--text-caption`

---

## Section 7 — Landing / Empty State (`PortfolioTab.jsx`)

### Upload zone
- Container: `cx-card` with `2px dashed var(--border-strong)` inner border, `--radius-2xl`
- Drag-over state: `--glow-signal` box-shadow
- Logo mark centered above headline
- Headline: `--text-h2` weight 600 — "Your portfolio. Nothing leaves this browser."
- Subtext: `--text-body` `--text-secondary`

### CTAs
- "Import CSV": `cx-btn--primary` (cream)
- "Load demo": `cx-btn--secondary`
- "Broker guide": `cx-btn--ghost`

### Feature grid
2-column grid, 6 items max. Each: `·` bullet glyph in `--text-tertiary` left, label `--text-sm` `--text-secondary` right. No icon library dependency.

### Demo banner
Slim `cx-badge--warning` amber strip at top of content area. Text: "Demo mode — no real data." Inline `cx-btn--ghost` "Exit" button.

### FAQ
Below upload card. Glass accordion per Section 6.

---

## Files Changed

| File | Change |
|---|---|
| `style.css` | Remove compat alias block; rewrite all component CSS to `cx-*` and canonical tokens; restructure into labelled regions |
| `src/components/NavTabs.jsx` | Adopt `cx-navitem`, `cx-iconbtn` class names |
| `src/components/Ticker.jsx` | Apply `--font-mono` tabular-nums, glass surface |
| `src/components/PortfolioTab.jsx` | Landing screen redesign, demo banner |
| `src/components/PortfolioManagerPanel.jsx` | Adopt `cx-card` container |
| `src/components/HoldingRow.jsx` | Adopt `cx-assetrow`, `cx-badge` |
| `src/components/HoldingCard.jsx` | Adopt `cx-card`, figure rule |
| `src/components/AnalyseTab.jsx` | Adopt `cx-card` sections |
| `src/components/AssetAllocationCard.jsx` | Adopt `cx-card`, figure rule |
| `src/components/DividendenTab.jsx` | Adopt `cx-card` sections |
| `src/components/NewsTab.jsx` | Adopt `cx-assetrow` pattern |
| `src/components/SettingsPanel.jsx` | Adopt `.celex-glass`, `cx-switch`, `cx-seg`, `cx-btn` |
| `src/components/GuidePanel.jsx` | Adopt `.celex-glass` |
| `src/components/FAQSection.jsx` | Adopt `cx-card` accordion |
| `src/components/LegalModal.jsx` | Adopt `.celex-glass`, `--scrim` backdrop |
| `src/components/ErrorBoundary.jsx` | Adopt `--bg-base`, `--down`, `--font-mono` |
| `src/lib/utils.js` | Update `maskStyle` to use `--privacy-blur` token |

---

## Out of Scope

- No layout changes (top nav stays, routing stays)
- No new screens
- No React component API changes
- No TypeScript migration
- No Lucide icon library integration into existing components (feature icons stay as-is unless already present)
- Privacy mode mechanism stays as inline `maskStyle()` — not migrated to `[data-private]` / `.privacy-on` CSS approach
