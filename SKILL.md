---
name: celex-design
description: Design skill for Celex Strategy. Tokens, colors, type, patterns for dark-mode investment terminal.
user-invocable: true
---

# Celex Design Rules

## Brand
- Logo: Geometric X on navy squircle. No recolor.
- Navy: `#141938`
- Cream: `#F1EBDD`
- Void: `#06080F` (app background)

## Colors
- `--bg-base`: `#06080F`, `--bg-raised`: `#090C18`
- Glass: `--glass-1/2/3` (alpha white), `--glass-tint` (alpha navy)
- Text: `--text-primary/secondary/tertiary/disabled` (alpha cream)
- Borders: `--border`, `--border-subtle`, `--border-strong`
- Signals: `--up` (`#34D88E`), `--down` (`#FF5C61`), `--signal` (`#6E8BFF`), `--warning` (`#FFCB57`)
- Accent: `--accent` (cream), `--accent-ink` (navy)

## Typography
- UI: Geist (sans)
- Nums: Geist Mono (tabular-nums)
- Display: 56px / 600 / -0.03em
- Headings: H1 36px -> H4 18px
- Body: 15px / 400
- Eyebrow: 12px / 500 / CAPS / 0.12em / tertiary

## Spacing & Shape
- 4px grid (`--space-4/6/8`)
- Radii: `--radius-md` (16px, controls), `--radius-xl` (24px, cards), `--radius-2xl` (32px, panels), `--radius-full` (999px)

## Frosted Glass
```css
background: rgba(20, 25, 56, 0.55);
backdrop-filter: blur(24px) saturate(150%);
border: 1px solid rgba(255, 255, 255, 0.10);
box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18);
```

## Motion
- `--dur`: 260ms
- Buttons scale `0.97` on press. Interactive cards lift `-2px`.

## Privacy Mode
- `.privacy-on` ancestor -> `[data-private]` blurs 9px. Always use for monetary values/chg.

## Component Classes (`style.css`)
- `cx-btn`, `cx-iconbtn`, `cx-card`, `cx-badge`, `cx-tag`, `cx-switch`, `cx-seg`, `cx-input`, `cx-navitem`, `cx-assetrow`
- Labels: `cx-stat__label`, `cx-stat__value`

## Icons
- Lucide (stroke 2px). `layout-dashboard`, `eye`, `eye-off`, etc. CDN unpkg.

## Copy Rules
- Sentence case UI. CAPS eyebrows/tickers.
- Deltas: `+` or `−` (minus sign).
- No marketing fluff. No emoji.

## Ambient BG
- App shell uses `radial-gradient` (navy + signal) over `#06080F`.

---
Act as expert designer. Output HTML/CSS or React using these tokens exactly.
