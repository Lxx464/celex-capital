---
name: celex-design
description: Celex DS-v2 — the design language for Celex Terminal. Warm-black substrate, serif display + grotesk UI + mono labels, dense financial data patterns. Use for every UI, component, screen, asset or prototype in this project.
user-invocable: true
---

# Celex DS-v2 — Design Language

Derived 2026-09-13 from two references and merged into one system:

| Source | What we took |
|---|---|
| **griffin.com** | Warm near-black substrate, cream ink, light-weight serif display, mono ALL-CAPS labels for nav/buttons/eyebrows, pill buttons, hairline + dashed dividers, numbered section indices with ring-dot markers, mint/sky/red as the only chromatic accents, line-art (never photos). |
| **getquin.com** | Pure product density: net-worth hero numeral with small unit suffix + live dot, grouped account lists with header rows and sums, `↗ 14,42 %` deltas, masked identifiers `•••• 0302`, stacked opaque surfaces separated by 1px lines, small radii on data containers, white-on-black high contrast, floating bordered nav bar. |

Source of truth for values is `src/styles/02-tokens.css`. If this document and the
tokens disagree, the tokens win — update this document, not the code.
Everything below is dark-only. There is no light theme.

## 1. Character

Quiet, warm, editorial on the outside — dense and exact on the inside.
Think "private bank annual report rendered as a terminal". Opaque surfaces,
hairlines, no glass, no glow, no gradients, no drop shadows on cards, no photos.
Decoration is allowed only as line-art, ASCII texture or dashed rules, and only
in empty states, onboarding and marketing surfaces — never inside data tables.

## 2. Color

All hex values are warm-neutral (a hint of yellow, never blue). Contrast is
measured against `--bg-void`.

```css
/* Substrate — stacked, opaque, warm black */
--bg-void:   #0A0A09;   /* app background */
--bg-panel:  #0F0F0E;   /* sidebar, bars, panels */
--bg-raised: #161615;   /* cards, rows, popovers */
--bg-sunken: #060605;   /* inputs, code, wells */
--bg-hover:  #1C1C1A;
--bg-active: #232321;

/* Lines — the only way surfaces are separated */
--line-soft: #1A1A18;
--line:      #262524;
--line-hard: #363533;   /* dashed dividers use this colour, 1px dashed */

/* Ink — cream, never pure white; all ≥ 4.5:1 on --bg-void */
--ink-1: #F9F5EF;   /* 18.2:1  primary */
--ink-2: #A9A49C;   /*  8.0:1  secondary */
--ink-3: #928D86;   /*  6.0:1  tertiary, eyebrows, placeholders — ≥4.5:1 on every surface */
--ink-on-accent: #0C0C0B;

/* Direction — reserved, never used as categorical series colours */
--up:      #85EDA5;   /* mint   13.8:1 */
--down:    #F87171;   /* coral   7.2:1 */
--flat:    #8F8A84;   /* exact 0.00 is neither gain nor loss — mandatory */
--warning: #FFCB57;
--signal:  #7FB6E6;   /* sky, selection / focus / "live" — never purple */

--up-soft:      rgba(133, 237, 165, 0.12);
--down-soft:    rgba(248, 113, 113, 0.12);
--warning-soft: rgba(255, 203, 87, 0.12);
--signal-soft:  rgba(127, 182, 230, 0.14);

/* Brand + accent */
--celex-navy:  #141938;   /* logo field only — never a surface colour */
--celex-cream: #F1EBDD;
--accent: var(--celex-cream);   /* primary button fill, active edge */
```

Rules
- One accent: cream. Chromatic colour appears only as `--up`, `--down`,
  `--signal`, `--warning` and the chart categorical palette.
- Categorical chart palette (`--cat-1…5`: azure, ochre, teal, rust, steel;
  slice 6+ folds into `--cat-other`) and sequential ramp (`--seq-0…4`) are validated by
  `node scripts/validate-palette.mjs`. Run it after any colour edit.
- **No purple, anywhere.** Violet, indigo and magenta read as generic AI
  styling and are not part of any token.
  No gradients anywhere (skeletons pulse, they do not shimmer; textures are
  SVG tiles). Sole exception: the colourless transparency mask that fades a
  horizontally scrollable edge (`07-utilities.css`) — a scroll cue, not paint.
- Sculpture materials (`--sculpt-stone`, `--sculpt-stone-front`,
  `--sculpt-core`, `--sculpt-side`, `--sculpt-top`, `--sculpt-gain`,
  `--sculpt-gain-top`) are warm greys and bone for the start-page 3D chart
  and its SVG fallback only; never use them for UI surfaces or type.
- Never place type on a `--seq-*` step. Never test direction with `>= 0`;
  use `dirClass()` from `lib/portfolio.js`.

## 3. Typography

Three faces, three jobs. All self-hosted in `public/fonts` — no CDN, ever.

| Role | Face | Weights | Used for |
|---|---|---|---|
| Display | **Instrument Serif** (Cambon substitute) | 400, italic | Screen titles, hero net-worth label, empty-state headlines, onboarding, marketing. Never for data. |
| UI | **Instrument Sans** (variable 400–600; Sohne / Unica77 substitute, same foundry as the serif) | 400, 500, 600 | Body, controls, table text, dialog copy. |
| Mono | **Martian Mono** (variable weight; width axis pinned at 87.5 % in the font file, `--mono-width`; another width needs a new instance, see `00-fonts.css`) | 400, 500 | All numerals, tickers, ISINs, timestamps, **and** every eyebrow, nav item, button label and tag in ALL CAPS. |

```css
--font-display: 'Instrument Serif', 'Times New Roman', serif;
--font-sans:    'Instrument Sans', -apple-system, system-ui, sans-serif;
--font-mono:    'Martian Mono', ui-monospace, 'SF Mono', monospace;

/* Scale */
--text-hero:    40px;  /* serif 400, ls -0.02em, lh 1.05 — one per screen max */
--text-display: 32px;  /* mono 500 for the hero numeral, tabular-nums */
--text-h1:      24px;  /* serif 400, ls -0.01em */
--text-h2:      16px;  /* sans 600, ls -0.01em */
--text-h3:      14px;  /* sans 600 */
--text-body:    13px;  /* sans 400, lh 1.5 */
--text-sm:      12px;
--text-label:   11px;  /* mono 500, uppercase, ls 0.06em, --ink-3 */
--text-micro:   10px;  /* mono 500, uppercase, ls 0.08em, --lh-label */
```

Rules
- Mono labels: `text-transform: uppercase; letter-spacing: 0.06em` at 11–12px.
  This is the Griffin signature and replaces sans eyebrows everywhere.
- Serif headings are light and tight; never bold a serif.
- Every numeral: `.num` → `font-variant-numeric: tabular-nums lining-nums`,
  `letter-spacing: 0` (`--ls-mono`). Mono never inherits UI tracking.
- Currency unit renders as a small mono suffix, `--ink-2`, 0.55em, baseline
  aligned: `100.174,34 €` with the `€` visually smaller (getquin).
- Deltas: `↗ +14,42 %` / `↘ −2,10 %` — arrow glyph, true minus, thin space
  before `%`.
- Numbers follow the UI language (`src/lib/numfmt.js`, never `toFixed` or a
  hard-coded locale for text a reader sees): German `28.193,00 €` and
  `+14,42 %` (narrow no-break space before %), English and Chinese
  `€28,193.00` and `+14.42%`. USD is marked `≈` while the EUR/USD rate is only
  the built-in fallback. Form fields (`type=number`), CSV export and SVG
  coordinates keep a decimal point.

## 4. Shape

```css
--r-sm:   2px;   /* tags inside tables, focus rings */
--r-md:   4px;   /* inputs, table cells, menu items */
--r-lg:   6px;   /* panels, cards, dialogs, popovers */
--r-pill: 999px; /* buttons, segmented controls, chips, nav pill */
```

Data containers are square-ish (getquin); actions are pills (Griffin).
Never mix: a pill never holds data, a card never has a pill radius.

## 5. Spacing & layout

Every margin, padding and gap is a multiple of 4 (prefer 8) and uses the
`--s-*` tokens; only positional nudges (`top`/`left` of a 6px dot) may be
finer. Phones keep a 16px side margin. Text contrast is checked against the
surface it actually sits on, not just `--bg-void`.

4px grid: `--s-1` 4 · `--s-2` 8 · `--s-3` 12 · `--s-4` 16 · `--s-6` 24 ·
`--s-8` 32 · `--s-12` 48 · `--s-16` 64.

- Shell: `--sidebar-w` 200 · `--statusbar-h` 28 · `--kpi-h` 60 ·
  `--contextbar-h` 40 · `--content-max` 1440 · `--drawer-w` 380.
- **Left rail:** a panel's title, its table header and its first column start on
  one vertical line. Flush bodies pad with `--panel-gutter`, not `--cell-pad-x`.
- **Section index:** long screens number their sections `01 OVERVIEW`,
  `02 POSITIONS` in `--text-label` mono with a 6px ring-dot marker; active
  section fills the dot with `--ink-1`.
- **Dividers:** 1px solid `--line` between rows; 1px dashed `--line-hard`
  between groups; never a double line, never a shadow as separator.
- **Section seam** (`ui/SectionSeam`, start page): page-level sections are
  divided like a chart axis — ring-dot + `01` index + mono label left, a tick
  ruler across (SVG mask in `--line-hard`, major tick every 64px, minor every
  8px), running count `01 / 05` right. The ruler draws in on scroll, the dot
  fills when reached. The seam *is* the section eyebrow: do not repeat the
  index or label inside the section.
- **Grid strips** (logo walls, KPI tiles): every cell has a full 1px border,
  cells share edges (collapse), no gap.
- Density: `<html data-density="comfortable|compact">` switches exactly
  `--row-h`, `--cell-pad-x`, `--cell-pad-y`, `--text-data`, `--panel-gutter`.
  Mobile forces comfortable.

## 6. Components

**Button**
- Primary: cream fill `--accent`, ink `--ink-on-accent`, pill, mono label
  11px uppercase 0.06em, padding 8px 16px, height `--control-h`. Optional
  trailing `→`.
- Secondary: transparent, 1px `--line-hard` border, `--ink-1`, pill.
- Ghost: transparent, `--ink-2`, pill; hover → `--bg-hover`.
- Danger: `--down-soft` fill, `--down` ink, 1px `--down` at 30%.
- Press: `scale(0.98)` on `:active` as tactile confirmation; no lift. Hover
  is a background step; focus is a 2px `--signal` ring at `--r-pill`.

**Nav** (sidebar): mono uppercase 11px, `--ink-2`; active → `--ink-1`,
`--bg-active`, 2px left edge in `--accent`.

**Floating nav bar** (marketing / onboarding only): pill container,
`--bg-panel`, 1px `--line`, 40px tall, logo left, mono links centre, primary
+ secondary pill buttons right.

**Panel / card**: `--bg-raised`, 1px `--line`, `--r-lg`. Header row 40px:
title `--text-h2` left, mono meta right, 1px `--line` below.

**Hero stat** (net worth): eyebrow mono label → numeral `--text-display` mono
500 with small unit suffix → delta pill; a 6px `--up` dot with a slow 2s
opacity pulse indicates live data. The only animated decoration in the app.

**Account group** (getquin pattern): group header row = name `--ink-2` left,
delta + sum + `›` right; child rows 48px = 28px mark glyph, name `--ink-1`,
masked id `•••• 0302` in mono `--ink-3` beneath; right column delta + amount.
Groups separated by `--s-3`, not by lines.

**Table**: `cx-table`; header mono uppercase `--ink-3`; numeric columns right,
mono; row hover `--bg-hover`; selected row 2px left `--accent`.

**Tag / chip**: pill, `--bg-sunken`, 1px `--line`, mono 10px uppercase.
Direction tags use `--up-soft`/`--down-soft` fill with `--up`/`--down` ink.

**Input**: `--bg-sunken`, 1px `--line`, `--r-md`, sans 13px; focus →
1px `--line-hard` + 2px `--signal-soft` ring. Mono variant for figures.

**Segmented control**: pill track `--bg-sunken`, 1px `--line`; active segment
`--bg-active` with `--ink-1`; labels mono 11px uppercase.

**Switch**: pill, thumb cream, track `--line-hard` → `--up` when on.

**Dialog / drawer**: `--bg-panel`, 1px `--line-hard`, `--r-lg`,
`--shadow-overlay` — the one shadow in the system. Scrim `--scrim`.

**Empty state**: serif headline `--text-h1`, one sentence `--ink-2`, one
primary pill. May carry a line-art or ASCII texture in `--line-hard`.

## 7. Charts

Donut only for ≤ 4 slices; larger → sorted `BarList`. One axis, always;
comparisons indexed to a common base. 2px lines, 2px gaps between adjacent
fills, direct labels over legends, crosshair + tooltip on time series.
Axis labels and tooltips carry `data-private`. Line colour for a single
series is `--ink-1`, filled area `--ink-1` at 6% — never green by default;
green/red appear only in deltas and direction tags.

## 8. Motion

`--dur-fast` 90ms · `--dur` 160ms · `--dur-slow` 240ms ·
`--ease: cubic-bezier(0.2, 0, 0.2, 1)`.
Motion only where it carries information (state change, reveal). Hover =
colour step. Motion must never make the user wait: a view enters with one
`--dur-fast` fade (`src/styles/10-motion.css`), no staggered delays, tables
appear instantly, chart draw-ins ≤ `--dur-slow`, number tweens ≤ 240ms.
Screens and overlays are preloaded on idle so switching never shows a
fallback. State changes inside a view use **Framer Motion** (`motion/react`,
presets in `src/lib/fm.js`: `SNAP` = spring, bounce 0, 240ms; `FADE`;
`TOAST`): the selected fill of segmented controls, chip rows, chart pills
and both navs is a `ui/SlideMark` that slides between items via a shared
`layoutId`; position rows/cards and `BarList` rows glide to their new place
when their rank changes (`layout="position"`); bars resize and donut arcs
grow or shrink in place when values change, so the reader sees what moved;
toasts and notices enter/exit through
`AnimatePresence`; the FAQ accordion animates height. `MotionConfig
reducedMotion="user"` (main.jsx) honours reduced motion.

**Smooth scroll (Lenis)** runs on the start page only, where the scroll
drives the sculpture: one instance (`components/SmoothScroll`, rendered once
in `App`) on `.app-shell__scroll`, driven by its own `autoRaf` (no other
frame loop scrolls), `lerp` 0.14, only for a mouse or trackpad
(`(hover: hover) and (pointer: fine)`); touch devices, reduced motion and
the working screens keep native scrolling. Programmatic scrolls go through
`scrollToTarget` (`lib/smoothScroll.js`) and stay native (scroll anchoring
keeps the target in place while content above it settles); Lenis follows. Nested scroll areas carry
`data-lenis-prevent` (drawer/dialog bodies, command palette, sidebar) or
`data-lenis-prevent-horizontal` (horizontal strips).

**Test for every animation: what does it show?** A change of data or state,
a relation (rank → group, part → whole), the direction of time (left to
right) or progress through the page. Motion that only decorates is cut:
no scroll-in rises of cards, no staggered footer reveals, no line art that
drifts forever. Scroll-driven motion is allowed where it tells position
(section seams fill as you pass them; the start-page sculpture).
When one representation replaces another (skeleton → content, SVG → WebGL),
both share geometry so the swap is a crossfade, never a jump; a swap waits
until the scroll rests. Status dots say what they mean: mint pulsing only
while prices are live, sky while loading, coral on error, `--flat` when
stale or offline. Loading is a skeleton in the shape of the content (`ui/Skeleton`,
opacity pulse) or the 2px `.cx-progress` line — never a bare spinner or a
sentence. Crashes use the empty-state pattern (`components/ErrorBoundary`). No lift, no scale, no spring. `prefers-reduced-motion` reduces
everything to opacity. Exception: the live dot pulse (2s, opacity only).

## 9. Privacy

`data-private` on every monetary value, quantity, masked id and chart axis.
Brand marks (broker icons) are bundled line-art (`src/data/brokerIcons.js`,
Arcticons, CC BY-SA 4.0, credited in the guide) — never fetched at runtime.
An ancestor with `.privacy-on` blurs them (9px). Nothing reaches a third-party
host: no CDN fonts, no favicon lookups, no external logos.
`tests/screens.spec.js` asserts it. The single, owner-approved exception is
cookieless page statistics (Umami Cloud), **only after consent** (§ 25
TDDDG; `lib/statsConsent.js`): `/analytics.js` injects
`cloud.umami.is/script.js` on the production host only, once the visitor chose
"Allow" in the consent panel (`components/StatsConsent`, non-modal, bottom
right / above the mobile nav, "Decline" and "Allow" in the same button style)
or switched statistics on in Settings. Nothing loads before that, on Do Not
Track, after "Decline" or the Settings switch (`umami.disabled`), and it never
sends portfolio data. No other analytics, no new third-party hosts.

## 10. Copy

Sentence case in prose and controls. ALL CAPS only via mono labels (nav,
eyebrows, buttons, tags, tickers). Deltas use `+` and `−` (true minus).
Privacy copy is understated and exact: *"Stored in your browser."* Never an
absolute promise ("nothing leaves", "100 %") — prices and statistics do.
No emoji, no exclamation marks, no marketing fluff inside the terminal.

## 11. Layers & classes

`@layer legacy, reset, tokens, base, primitives, layout, screens, utilities;`
declared once in `src/styles/index.css`. Never `!important`.

Primitives: `cx-btn`, `cx-iconbtn`, `cx-panel`, `cx-input`, `cx-seg`, `cx-tag`, `cx-table`, `cx-spinner`, `cx-empty`, `cx-stat`, `cx-group`.
Shell: `app-shell`, `sidebar`, `navitem`, `kpibar`, `contextbar`, `statusbar`,
`drawer`, `dialog`, `row`. Screen-specific: `s-<screen>__element`.

## 12. Never

- Blue-tinted blacks, pure `#000`, pure `#FFF`.
- Glass, blur backgrounds, gradients, glows, card shadows.
- Bold serif, sans eyebrows, tracked-out sans caps.
- Pill-shaped data containers or square buttons.
- Green as a "positive" decoration outside deltas.
- Photos, illustrations with fill, emoji.

## 13. Libraries

All installed, all themed through Celex tokens — never their own palettes.
Load order is fixed in `src/styles/index.css`: library CSS lives in the
`heroui.*` sub-layers, below `tokens`, so Celex always wins.

| Library | Use for | How it gets the DS |
|---|---|---|
| **HeroUI v3** (`@heroui/react`) | Default for new controls; in use for `Switch` (all toggles) and `Button` (settings, import, empty states) | Variable bridge in `02-tokens.css`, shape/type fixes in `09-vendor-adapt.css` |
| **Radix UI** (`radix-ui`) | Headless primitives; `ui/Overlay` (Drawer, Dialog) and the guide panel accordion | Style with `cx-*` classes or Tailwind token utilities |
| **PrimeReact 10** (unstyled, MIT) | Data-heavy widgets HeroUI lacks; in use for the simulation `Slider` | `PrimeReactProvider unstyled` in `main.jsx`; style via `pt` / `className` |
| **shadcn/ui · Magic UI · Aceternity** | Magic UI `Marquee` drives the ticker band. Copy-in components: `npx shadcn add <name>`, `@magicui/<name>`, `@aceternity/<name>` → `src/ui/shadcn/` | shadcn variable bridge in `02-tokens.css`; review every addition against §12 |
| **Framer Motion** (`motion` package, `motion/react`) | UI state changes: sliding selection marks (`ui/SlideMark`), list reorder, toast enter/exit, accordion height | Presets in `src/lib/fm.js` (no overshoot, ≤ 240ms); `MotionConfig reducedMotion="user"` |
| **Lenis** (`lenis`, pinned) | Smooth wheel scrolling on the start page only (§8) | `components/SmoothScroll`; CSS for its classes in `05-layout.css`, not `lenis.css` (no `!important`) |
| **Number tweens** (`useTween` in `lib/motion.js`) | Motion that carries information (§8): `useTween` / `TweenNum` tick figures to their new value | requestAnimationFrame, cubic ease-out (= GSAP power2.out); reduced motion → instant. GSAP was dropped in v118: it was only used here and cost ~60 kB gzip on the first screen |
| **Three.js** (`three`, `@react-three/fiber`) | Marketing and empty states only, never inside the working screens. Line art: `ui/MarketTerrain` (lazy) behind the footer wordmark: it draws once, left to right, when the footer first shows, then rests (`frameloop="demand"`). One data sculpture: `components/sculpture` on the start page (see rules) | Line art: `--ink-1` / `--line-hard` wireframes, no fills. Sculpture: `--sculpt-*` tokens read at runtime, `RoomEnvironment` built locally, no HDRIs or maps from CDNs |

Rules
- Magic UI and Aceternity lean on glows, gradients, blur and spotlight
  effects. Strip those on import (§12) — keep only the structure and motion.
- Copied components must not fetch remote assets (images, fonts, HDRIs) —
  §9 forbids any third-party host (Umami statistics are the only exception).
- `bg-muted` from shadcn resolves to HeroUI's `--muted` (a text colour):
  replace it with `bg-secondary`.
- Framer Motion owns UI state changes; number tweens use `useTween`; canvas
  scenes run their own frame loop. Never two of them on the same element.
- Only import a library where it is used; nothing loads globally except the
  CSS and the PrimeReact provider.
- The start-page sculpture is the one place with lit, filled 3D. It is a
  chart, so §7 applies: heights come from `lib/sculpture.js` (value and cost
  on one scale, gain as the light segment, loss as a `--down` outline), the
  data is the labelled demo portfolio, no invented history. Its contract:
  lazy chunk loaded at the first interaction (or after load on strong
  devices), render on demand (`frameloop="demand"`, nothing drawn at rest),
  paused off-screen and in hidden tabs, DPR and dust by `lib/renderTier.js`,
  physical clear coat only on the high tier, an SVG fallback
  (`SculptureFallback`) for no WebGL, Save-Data, context loss and before
  the chunk arrives, and a 2D tape that mirrors every 3D interaction for
  keyboard and screen readers. Motion: substep springs and frame-rate
  independent damping from `lib/spring.js`; reduced motion → one still view.
  Every motion must carry meaning: the scroll moves the pillars from a rank
  line (by value) into rows by asset class (depth first, then sideways, so
  none cross), the SVG fallback plays the entrance and the same two
  arrangements, and the 3D scene only replaces it while the scroll rests.
  On phones the camera fits the pillars into the free band under the text
  (`cameraPath` frame), never behind copy or buttons.
  Narrow FOV (24° side, 30° stacked) to keep perspective from distorting the
  height comparison; one soft canvas shadow per pillar that moves with it.
  The SVG fallback draws through the same camera (`sculpture/project.js`,
  tested against three.js to < 1 px), so the hand-over only adds light.
- Product showcases use the app's real primitives (`kpibar`, `cx-table`,
  `DeltaTag`) filled from the demo data, never screenshots or mock numbers
  (`components/landing/ProductAnatomy`).

---
Act as an expert designer. Output HTML/CSS or React using these tokens and
patterns exactly. The owner allows adapting this system when a change needs
it: change the tokens/code and this document together, never one alone. When a value is missing here, read `src/styles/02-tokens.css`.
