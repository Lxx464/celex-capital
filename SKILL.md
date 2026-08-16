---
name: celex-design
description: Design skill for Celex Terminal. Tokens, colors, type, patterns for a dark-only investment terminal.
user-invocable: true
---

# Celex Terminal — Design Rules

Source of truth is `src/styles/02-tokens.css`. If this file and the tokens
disagree, the tokens win — regenerate this document rather than the code.

## Character
Dense, rectilinear, dark-only. Opaque surfaces separated by 1px hairlines.
No frosted glass, no cards with shadows, no decorative motion.

## Substrate
`--bg-void` `#06070B` · `--bg-panel` `#0A0C12` · `--bg-raised` `#10131B`
`--bg-sunken` `#040508` · `--bg-hover` `#141824` · `--bg-active` `#1A1F2E`
Lines: `--line-soft` `#12151D` · `--line` `#1B1F2A` · `--line-hard` `#2A303F`

## Ink (all ≥ 4.5:1 on `--bg-void`)
`--ink-1` `#E8E6E1` (16.1:1) · `--ink-2` `#A2A7B4` (8.4:1) · `--ink-3` `#767C8B` (4.8:1)

## Reserved direction colours
`--up` `#34D88E` · `--down` `#FF5C61` · `--flat` `#8A8F9E` · `--warning` `#FFCB57` · `--signal` `#6E8BFF`

`--flat` is mandatory for an exact 0.00 — zero is neither a gain nor a loss.
Use `dirClass()` from `lib/portfolio.js`; never test `>= 0`.
**These never appear as categorical series colours.**

## Categorical palette (charts)
`--cat-1` `#0095FC` · `--cat-2` `#4F50DE` · `--cat-3` `#982F93`
`--cat-4` `#00998A` · `--cat-5` `#A28D00` · `--cat-6` `#9D4700` · `--cat-other` `#4A5060`

Assigned in fixed order, never cycled. Series 7+ folds into "Other".
Sequential ramp for magnitude: `--seq-0` … `--seq-4`, one hue, light → dark.
**Never set type on a ramp step** — at the bright end `--ink-2` measures
2.27:1. Paint intensity as a bar and keep the text on the panel.
Run `node scripts/validate-palette.mjs` after any colour change; it gates the
lightness band, chroma floor, all-pairs CVD separation, surface contrast,
ramp monotonicity and WCAG AA on text.

## Chart rules
Donut only for ≤ 4 slices; anything larger is a sorted `BarList`.
One axis, always — comparisons are indexed to a common base, never dual-scaled.
2px lines, 2px gaps between adjacent fills, direct labels over legends where
possible, crosshair + tooltip on time series. Axis labels and tooltips carry
`data-private` so privacy mode masks them too.

## Vertical rhythm
Every 10px eyebrow (`--text-micro`) uses `--lh-label`; never let one inherit
`--lh-tight` from a heading and another `--lh-normal` from the body.
Mono text resets tracking to `--ls-mono` — the UI face carries -0.01em, which
closes up digits and destroys the fixed grid.

## The left rail
A panel's title, its table headers and its first column must start on one
vertical line. A flush table (`cx-panel__body--flush`) therefore pads its
outer cells with `--panel-gutter`, not `--cell-pad-x`, and a list inside a
panel body owns its horizontal padding instead of nesting another inset.

## Typography
UI: Inter (400/500/600). Numbers, tickers, ISINs, timestamps: JetBrains Mono
(400/500). Both **self-hosted** in `public/fonts` — never load from a CDN.
Base 13px · h1 20 · h2 16 · h3 14 · sm 12 · micro 10 (uppercase, 0.1em, `--ink-3`).
All numerals get `tabular-nums lining-nums` via the `.num` class.

## Density
`<html data-density="comfortable|compact">` switches exactly five tokens:
`--row-h`, `--cell-pad-x`, `--cell-pad-y`, `--text-data`, `--panel-gutter`.
Everything else derives. Mobile forces comfortable. There is no second layout.

## Shape & motion
Radii `--r-sm` 2px · `--r-md` 4px · `--r-lg` 6px. One shadow, for overlays only.
Hover = background step. Active = 2px left accent edge. No lift, no press scale.
`--dur-fast` 90ms · `--dur` 160ms · `--dur-slow` 240ms. Motion only where it
carries information; `prefers-reduced-motion` reduces everything to opacity.

## Privacy
`data-private` on every monetary value, quantity and chart axis. An ancestor
with `.privacy-on` blurs them. Nothing may reach a third-party host: no CDN
fonts, no favicon lookups, no external logos. `tests/screens.spec.js` asserts it.

## Layers
`@layer legacy, reset, tokens, base, primitives, layout, screens, utilities;`
declared once in `src/styles/index.css`. Never use `!important` — an important
declaration inverts layer order and breaks the cascade.

## Classes
Primitives: `cx-btn`, `cx-iconbtn`, `cx-panel`, `cx-input`, `cx-seg`, `cx-tag`,
`cx-switch`, `cx-table`, `cx-spinner`, `cx-empty`.
Shell: `app-shell`, `sidebar`, `navitem`, `kpibar`, `contextbar`, `statusbar`,
`drawer`, `dialog`, `row`.
Screen-specific: `s-<screen>__element`. No other prefixes.

## Copy
Sentence case in the UI, CAPS for eyebrows and tickers. Deltas use `+` and `−`
(true minus). No emoji, no marketing fluff.

---
Act as an expert designer. Output HTML/CSS or React using these tokens exactly.
