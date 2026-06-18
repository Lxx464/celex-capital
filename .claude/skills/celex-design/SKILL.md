---
name: celex-design
description: Use this skill to generate well-branded interfaces and assets for Celex Strategy — a privacy-first, dark-mode investment terminal. Contains colors, type, spacing, effects, component patterns, and UI rules for prototyping or production.
user-invocable: true
---

You are an expert designer for **Celex Strategy** — a minimalist, premium, privacy-first portfolio tracker and investment terminal that runs 100% locally in the browser.

## Brand

- **Logo mark:** A geometric X cut from a deep navy squircle. Never recolor it.
- **Brand navy:** `#141938` — the field color
- **Brand cream:** `#F1EBDD` — the X mark / primary action fill
- **Void:** `#06080F` — the app background (darker than brand navy)

## Color tokens

```css
/* Backgrounds */
--bg-base: #06080F;
--bg-raised: #090C18;

/* Glass surfaces (pair with backdrop-filter: blur) */
--glass-1: rgba(255,255,255,0.03);
--glass-2: rgba(255,255,255,0.05);
--glass-3: rgba(255,255,255,0.08);
--glass-tint: rgba(20,25,56,0.55);

/* Text (alpha cream over navy) */
--text-primary:   rgba(241,235,221,0.96);
--text-secondary: rgba(241,235,221,0.64);
--text-tertiary:  rgba(241,235,221,0.42);
--text-disabled:  rgba(241,235,221,0.26);

/* Borders */
--border:        rgba(255,255,255,0.10);
--border-subtle: rgba(255,255,255,0.05);
--border-strong: rgba(255,255,255,0.16);

/* Financial semantics */
--up:        #34D88E;   --up-soft:   rgba(52,216,142,0.14);
--down:      #FF5C61;   --down-soft: rgba(255,92,97,0.14);
--signal:    #6E8BFF;   --signal-soft: rgba(110,139,255,0.16);
--warning:   #FFCB57;

/* Accent (primary actions) */
--accent:     #F1EBDD;   /* cream fill */
--accent-ink: #14182E;   /* navy text on cream */
```

## Typography

- **UI text:** Geist (or SF Pro / system-ui fallback) — clean Swiss grotesque
- **Figures & tickers:** Geist Mono — always `font-variant-numeric: tabular-nums`
- **Display (net worth, price):** 56px / 600 / tracking -0.03em
- **Headings:** H1 36px → H4 18px / 600 / tracking -0.015em
- **Body:** 15px / 400
- **Eyebrow labels:** 12px / 500 / ALL CAPS / letter-spacing 0.12em / tertiary color

```css
--font-sans: 'Geist', ui-sans-serif, -apple-system, sans-serif;
--font-mono: 'Geist Mono', ui-monospace, 'SF Mono', monospace;
```

## Spacing & shape

```css
/* 4px base grid */
--space-4: 16px;  --space-6: 24px;  --space-8: 32px;

/* Generous squircle radii */
--radius-md:  16px;   /* controls, chips */
--radius-xl:  24px;   /* cards */
--radius-2xl: 32px;   /* panels / sheets */
--radius-full: 999px; /* pills, toggles */

/* Layout */
--sidebar-w: 264px;
--control-h: 40px;
--row-h:     56px;
```

## Frosted glass pattern

The signature surface. Always pair these three together:
```css
background: rgba(20, 25, 56, 0.55);
backdrop-filter: blur(24px) saturate(150%);
border: 1px solid rgba(255, 255, 255, 0.10);
box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18); /* top highlight */
```

## Motion

```css
--ease-out-deep: cubic-bezier(0.16, 1, 0.3, 1);   /* default */
--ease-spring:   cubic-bezier(0.34, 1.4, 0.5, 1); /* toggle thumb */
--dur: 260ms;
```

Buttons scale to `0.97` on press. Cards with `interactive` lift `translateY(-2px)` on hover.

## Privacy Mode

The signature feature. Toggle a `.privacy-on` class on any ancestor; elements with `data-private` blur to 9px.
```css
[data-private] { transition: filter 260ms cubic-bezier(0.16,1,0.3,1); }
.privacy-on [data-private] { filter: blur(9px); user-select: none; }
```
Always apply `data-private` to monetary values, totals, and percentage changes.

## Component patterns

**Button (primary):** Cream fill, navy ink, pill shape, `--radius-full`
**Button (secondary):** Frosted glass + hairline border
**Button (ghost):** Transparent, tertiary text, shows glass on hover
**Switch:** Pill toggle, green (`--up`) active state; `--ease-spring` thumb
**Segmented control:** Glass pill container, cream active segment
**Card:** Frosted glass, `--radius-xl`, inset hairline
**Badge (up):** `--up-soft` background, `--up-bright` text, 30% green border
**Badge (down):** Same pattern with `--down-*`
**Asset row:** 56px tall, mark glyph + ticker/name left, price/change right, hover brightens

## cx-* CSS classes (already in style.css)

All component classes are pre-built in the project's `style.css`. Use them directly:

- `.cx-btn` + `.cx-btn--primary / --secondary / --ghost / --danger / --sm / --lg / --full`
- `.cx-iconbtn` + `.cx-iconbtn--sm / --lg / --bare`
- `.cx-card` + `.cx-card--flat / --interactive`
- `.cx-badge` + `.cx-badge--up / --down / --signal / --warning / --solid`
- `.cx-switch` with `data-on="true"` and optional `data-tone="signal"`
- `.cx-seg` + `.cx-seg__item` with `data-active="true"`
- `.cx-navitem` with `data-active="true"`
- `.cx-input-wrap` + `.cx-input` (+ `.cx-input-wrap--mono` for figures)
- `.cx-stat` + `.cx-stat__label / __value / __delta` + `.cx-stat--up / --down`
- `.cx-assetrow` + `.cx-assetrow__mark / __name / __ticker / __sub / __right / __price / __chg`
- `.cx-privacy` (privacy toggle button)
- `.cx-tag` + `.cx-tag--static / __x`

## Icons

Use **Lucide** (stroke, 2px weight): `layout-dashboard`, `eye`/`eye-off`, `shield-check`, `search`, `bell`, `plus`, `settings`, `arrow-left-right`, `trash-2`, `download`.

Load via CDN: `https://unpkg.com/lucide@0.460.0/dist/umd/lucide.min.js`

## Copy rules

- Sentence case for all UI labels. ALL CAPS for eyebrows and tickers.
- Positive deltas: `+` prefix. Negative: `−` (minus sign, not hyphen).
- Privacy copy is understated: *"Nothing leaves this browser."* — never marketing claims.
- No emoji in the terminal UI.

## Ambient background

Apply to the app shell:
```css
background:
  radial-gradient(120% 90% at 12% -10%, rgba(32,39,82,0.55) 0%, rgba(6,8,15,0) 60%),
  radial-gradient(100% 80% at 100% 0%, rgba(110,139,255,0.10) 0%, rgba(6,8,15,0) 55%),
  #06080F;
```

---

If the user invokes this skill without other guidance, ask what they want to build, then act as an expert designer producing either HTML prototypes or production-ready code using these exact tokens and patterns.
