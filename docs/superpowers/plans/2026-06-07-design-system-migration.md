# Design System Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the project's existing CSS variable system with the canonical Celex Strategy design system from `~/celex-design-system/`, dropping light mode entirely and adopting the stealth-dark navy aesthetic.

**Architecture:** The new token set is inlined into `style.css` replacing the old `:root` block; backward-compat aliases are added so all existing component rules keep working without a single-pass rewrite; in a second pass, canonical names replace the aliases throughout; light mode code is removed from CSS and JS; index.html gets a cleaned-up font import and no FOUC script.

**Tech Stack:** CSS custom properties, React 18, Vite — no new dependencies.

---

## Token mapping reference

Use this throughout the plan to know what replaces what:

| Old token | New token | Notes |
|---|---|---|
| `--bg` | `--bg-base` | `#06080F` void black |
| `--bg-sub` | `--bg-raised` | `#090C18` |
| `--surface` | `--surface-glass` | navy glass tint |
| `--fg` | `--text-primary` | cream at 96% |
| `--fg-mute` | `--text-secondary` | cream at 64% |
| `--fg-inactive` | `--text-tertiary` | cream at 42% |
| `--rule` | `--border` | `rgba(255,255,255,0.10)` |
| `--rule-strong` | `--border-strong` | `rgba(255,255,255,0.16)` |
| `--green` | `--up` | mint `#34D88E` |
| `--red` | `--down` | coral `#FF5C61` |
| `--blue` | `--signal` | blue-violet `#6E8BFF` |
| `--accent-glow` | `--glow-accent` | cream shadow |
| `--accent` | `--accent` | **same name** — value changes to cream |
| `--sans` | `--font-sans` | Geist |
| `--mono` | `--font-mono` | Geist Mono |
| `--ease-apple` | `--ease-out-deep` | same cubic-bezier |
| `--spring-heavy` | `--ease-out-deep` | same cubic-bezier |
| `--glass` (filter value) | `blur(var(--blur)) saturate(150%)` | compat alias added |
| `--radius-lg` | `--radius-xl` | both 24px |
| `--radius-sm` | `--radius-xs` | 10px → 8px |

---

## Files changed

| File | Change |
|---|---|
| `style.css` | Replace `:root` block; migrate all token names; remove `.dark` / light mode blocks |
| `src/App.jsx` | Remove theme `useEffect` |
| `src/lib/settings.js` | Remove `theme` from defaults |
| `src/components/SettingsPanel.jsx` | Remove Appearance section |
| `src/lib/translations.js` | Remove `theme` / `dark` / `light` / `auto` strings |
| `index.html` | Remove FOUC script; update theme-color meta; update font link |

---

## Task 1: Replace the `:root` token block in style.css

**Files:**
- Modify: `style.css:1-58` (the current `:root` block)

- [ ] **Step 1: Read the current root block to get the exact range**

Run: `sed -n '1,70p' style.css`

Identify the line that ends the `:root { ... }` closing brace (currently around line 24 for root, then dark mode blocks follow to ~line 58).

- [ ] **Step 2: Replace lines 1–58 of style.css with the new token block**

The new content replaces the existing `:root`, `@media (prefers-color-scheme: dark)`, and `.dark` blocks. Open `style.css` and replace everything from line 1 up to and including the `.dark { ... }` closing brace (line ~58) with:

```css
/* ── Design System Tokens (Celex Strategy v1) ─────────────────────── */

@import url('https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700&family=Geist+Mono:wght@400;500;600&display=swap');

:root {
  /* ---- Brand anchors ---- */
  --celex-navy: #141938;
  --celex-cream: #F1EBDD;

  /* ---- Navy substrate ramp ---- */
  --navy-1000: #06080F;
  --navy-950:  #090C18;
  --navy-900:  #0D1122;
  --navy-850:  #11152C;
  --navy-800:  #141938;
  --navy-750:  #191F44;
  --navy-700:  #202752;
  --navy-600:  #2B3361;
  --navy-500:  #3A4377;

  /* ---- Cream / ink ramp ---- */
  --cream-50:  #FBF8F1;
  --cream-100: #F1EBDD;
  --cream-300: #D8D2C4;
  --cream-500: #B0AA9C;
  --cream-700: #6E6A60;

  /* ---- Alpha inks (text hierarchy) ---- */
  --ink-1: rgba(241, 235, 221, 0.96);
  --ink-2: rgba(241, 235, 221, 0.64);
  --ink-3: rgba(241, 235, 221, 0.42);
  --ink-4: rgba(241, 235, 221, 0.26);
  --ink-on-cream: #14182E;

  /* ---- Hairlines & glass borders ---- */
  --line-subtle: rgba(255, 255, 255, 0.05);
  --line:        rgba(255, 255, 255, 0.10);
  --line-strong: rgba(255, 255, 255, 0.16);
  --line-top:    rgba(255, 255, 255, 0.18);

  /* ---- Glass surfaces ---- */
  --glass-1: rgba(255, 255, 255, 0.03);
  --glass-2: rgba(255, 255, 255, 0.05);
  --glass-3: rgba(255, 255, 255, 0.08);
  --glass-tint: rgba(20, 25, 56, 0.55);
  --scrim: rgba(6, 8, 15, 0.62);

  /* ---- Financial semantics ---- */
  --up:        #34D88E;
  --up-bright: #57F0A8;
  --up-soft:   rgba(52, 216, 142, 0.14);
  --down:        #FF5C61;
  --down-bright: #FF7E82;
  --down-soft:   rgba(255, 92, 97, 0.14);

  /* ---- Signal accents ---- */
  --signal:      #6E8BFF;
  --signal-soft: rgba(110, 139, 255, 0.16);
  --warning:      #FFCB57;
  --warning-soft: rgba(255, 203, 87, 0.16);

  /* ---- Semantic aliases ---- */
  --bg-base:       var(--navy-1000);
  --bg-raised:     var(--navy-950);
  --surface-card:  var(--glass-2);
  --surface-hover: var(--glass-3);
  --surface-glass: var(--glass-tint);
  --text-primary:   var(--ink-1);
  --text-secondary: var(--ink-2);
  --text-tertiary:  var(--ink-3);
  --text-disabled:  var(--ink-4);
  --border:        var(--line);
  --border-subtle: var(--line-subtle);
  --border-strong: var(--line-strong);
  --accent:        var(--celex-cream);
  --accent-ink:    var(--ink-on-cream);
  --focus-ring:    var(--signal);

  /* ---- Typography ---- */
  --font-sans: 'Geist', ui-sans-serif, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  --font-mono: 'Geist Mono', ui-monospace, 'SF Mono', 'JetBrains Mono', monospace;
  --fw-light: 300; --fw-regular: 400; --fw-medium: 500; --fw-semibold: 600; --fw-bold: 700;
  --text-display:  3.5rem;
  --text-h1:       2.25rem;
  --text-h2:       1.75rem;
  --text-h3:       1.375rem;
  --text-h4:       1.125rem;
  --text-body-lg:  1.0625rem;
  --text-body:     0.9375rem;
  --text-sm:       0.8125rem;
  --text-caption:  0.75rem;
  --text-micro:    0.6875rem;
  --lh-tight: 1.05; --lh-snug: 1.2; --lh-normal: 1.45; --lh-loose: 1.6;
  --ls-tighter: -0.03em; --ls-tight: -0.015em; --ls-normal: 0;
  --ls-wide: 0.04em; --ls-wider: 0.12em;
  --figs-tabular: 'tnum' 1, 'lnum' 1;

  /* ---- Spacing (4px grid) ---- */
  --space-0: 0; --space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px;
  --space-5: 20px; --space-6: 24px; --space-8: 32px; --space-10: 40px;
  --space-12: 48px; --space-16: 64px; --space-20: 80px; --space-24: 96px;
  --gutter: var(--space-6);
  --content-max: 1200px;
  --sidebar-w: 264px;
  --row-h: 56px;
  --control-h: 40px; --control-h-sm: 32px; --control-h-lg: 48px;

  /* ---- Radii ---- */
  --radius-xs: 8px; --radius-sm: 12px; --radius-md: 16px; --radius-lg: 20px;
  --radius-xl: 24px; --radius-2xl: 32px; --radius-3xl: 40px; --radius-full: 999px;

  /* ---- Blur ---- */
  --blur-sm: 12px; --blur: 24px; --blur-lg: 40px; --blur-xl: 64px;

  /* ---- Shadows ---- */
  --shadow-sm: 0 1px 2px rgba(0,0,0,0.40);
  --shadow-md: 0 8px 24px -8px rgba(0,0,0,0.55);
  --shadow-lg: 0 24px 64px -16px rgba(0,0,0,0.65);
  --shadow-xl: 0 40px 100px -24px rgba(0,0,0,0.72);
  --inset-hairline: inset 0 1px 0 0 var(--line-top);
  --inset-edge: inset 0 0 0 1px var(--line);

  /* ---- Glows ---- */
  --glow-up:     0 0 0 1px rgba(52,216,142,0.30), 0 8px 28px -6px rgba(52,216,142,0.35);
  --glow-down:   0 0 0 1px rgba(255,92,97,0.30), 0 8px 28px -6px rgba(255,92,97,0.35);
  --glow-signal: 0 0 0 1px rgba(110,139,255,0.40), 0 8px 28px -6px rgba(110,139,255,0.40);
  --glow-accent: 0 8px 32px -6px rgba(241,235,221,0.22);
  --ring: 0 0 0 3px rgba(110,139,255,0.45);

  /* ---- Motion ---- */
  --ease-out-deep: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-out-soft: cubic-bezier(0.22, 0.61, 0.36, 1);
  --ease-spring:   cubic-bezier(0.34, 1.4, 0.5, 1);
  --ease-inout:    cubic-bezier(0.65, 0, 0.35, 1);
  --dur-instant: 90ms; --dur-fast: 160ms; --dur: 260ms; --dur-slow: 440ms; --dur-chart: 700ms;

  /* ---- Privacy ---- */
  --privacy-blur: 9px;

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
  --accent-glow: var(--glow-accent);
  --sans: var(--font-sans);
  --mono: var(--font-mono);
  --ease-apple: var(--ease-out-deep);
  --spring-heavy: var(--ease-out-deep);
  --glass: blur(var(--blur)) saturate(150%);
}
```

- [ ] **Step 3: Build and check for obvious breakage**

Run: `npm run build`
Expected: build succeeds with no errors. Warnings about unused vars are fine.

- [ ] **Step 4: Start dev server and visually verify the app renders**

Run: `npm run dev` then open `http://localhost:5173`
Expected: App renders — it will look dark/navy now with the new background but existing layout intact.

- [ ] **Step 5: Commit**

```bash
git add style.css
git commit -m "feat: add Celex design system tokens to style.css (compat aliases active)"
```

---

## Task 2: Remove light mode blocks from style.css

The `.dark` overrides and `@media (prefers-color-scheme: dark)` blocks in style.css are now dead code — the design system is always dark. Remove them.

**Files:**
- Modify: `style.css` (the dark mode override sections)

- [ ] **Step 1: Identify dark mode blocks**

Run: `grep -n '\.dark\b\|prefers-color-scheme' style.css`
Expected output: lines containing `.dark .card`, `.dark .nav__link`, `@media (prefers-color-scheme: dark)` etc.

- [ ] **Step 2: Remove the `@media (prefers-color-scheme: dark)` block**

In `style.css`, find and delete the block starting with:
```css
@media (prefers-color-scheme: dark) {
  :root:not(.light) {
```
and ending with its closing `}` (this is approximately lines 26–42 in the original file, but verify the exact range first). The entire block is dead — the design system provides no light mode.

- [ ] **Step 3: Remove the `.dark { ... }` root override block**

Find and delete the `.dark { ... }` block (was lines 44–58) that overrides all color tokens. With the new single-mode token system this block is obsolete.

- [ ] **Step 4: Remove scattered `.dark` selector rules in style.css**

Run: `grep -n '^\.' style.css | grep dark`

Delete each remaining `.dark .*` rule found. These include:
- `.dark .card { ... }`
- `.dark .card__header { ... }`
- `.dark .donut-card { ... }`
- `.dark .alloc-chevron { ... }`
- `.dark .upload-zone { ... }`
- `.dark .upload-zone:hover { ... }`
- `.dark .s-section { ... }`
- `.dark .nav__link:hover { ... }`
- `.dark .nav__link--active { ... }`
- `.dark .nav__settings-btn:hover { ... }`

For each, check whether the light-mode base rule needs to be updated to match the dark values (since we're now always dark). For example, if `.nav__link:hover` has `background: rgba(0,0,0,0.04)` and the deleted `.dark` override was `rgba(255,255,255,0.06)`, update the base rule to the dark value.

- [ ] **Step 5: Update base rules that had dark overrides**

Audit the light-mode base rules for each class that had a `.dark` override:

| Selector | Old light value | Replace with (was dark) |
|---|---|---|
| `.nav__link:hover` | `rgba(0,0,0,0.04)` | `rgba(255,255,255,0.06)` |
| `.nav__link--active` | `rgba(0,0,0,0.04)` | `rgba(255,255,255,0.08)` |
| `.nav__settings-btn:hover` | `rgba(0,0,0,0.04)` | `rgba(255,255,255,0.06)` |
| `.card` | keep existing | add `backdrop-filter: var(--glass)` |
| `.upload-zone` | `rgba(255,255,255,0.03)` border | `rgba(255,255,255,0.08)` |
| `.upload-zone:hover` | update to dark values |

- [ ] **Step 6: Build and verify**

Run: `npm run build`
Expected: successful build.

- [ ] **Step 7: Commit**

```bash
git add style.css
git commit -m "refactor: remove light mode CSS blocks — design system is stealth-dark only"
```

---

## Task 3: Migrate old token names in style.css body

Replace all remaining old `var(--*)` names with canonical design system names throughout style.css, then delete the backward-compat alias block.

**Files:**
- Modify: `style.css`

- [ ] **Step 1: Run mechanical sed replacements (order matters — do multi-word names first)**

```bash
cd /home/luca/Dokumente/Docker/celex-release

# Multi-word first (avoid partial matches)
sed -i 's/var(--fg-inactive)/var(--text-tertiary)/g' style.css
sed -i 's/var(--fg-mute)/var(--text-secondary)/g' style.css
sed -i 's/var(--fg)/var(--text-primary)/g' style.css
sed -i 's/var(--bg-sub)/var(--bg-raised)/g' style.css
sed -i 's/var(--bg)/var(--bg-base)/g' style.css
sed -i 's/var(--rule-strong)/var(--border-strong)/g' style.css
sed -i 's/var(--rule)/var(--border)/g' style.css
sed -i 's/var(--accent-glow)/var(--glow-accent)/g' style.css
sed -i 's/var(--green)/var(--up)/g' style.css
sed -i 's/var(--red)/var(--down)/g' style.css
sed -i 's/var(--blue)/var(--signal)/g' style.css
sed -i 's/var(--sans)/var(--font-sans)/g' style.css
sed -i 's/var(--mono)/var(--font-mono)/g' style.css
sed -i 's/var(--ease-apple)/var(--ease-out-deep)/g' style.css
sed -i 's/var(--spring-heavy)/var(--ease-out-deep)/g' style.css
sed -i 's/var(--surface)/var(--surface-glass)/g' style.css
sed -i 's/var(--radius-lg)/var(--radius-xl)/g' style.css
sed -i 's/var(--radius-sm)/var(--radius-xs)/g' style.css
```

- [ ] **Step 2: Verify no old names remain (except inside the compat alias block)**

```bash
grep -n 'var(--bg)\|var(--fg)\|var(--rule)\|var(--green)\|var(--red)\|var(--blue)\|var(--sans)\|var(--mono)\|var(--ease-apple)\|var(--spring-heavy)\|var(--surface)\b' style.css
```
Expected: only the compat alias definitions at the bottom of `:root` (e.g. `--bg: var(--bg-base);`). Zero usage lines.

- [ ] **Step 3: Remove the backward-compat alias block from `:root`**

Find the comment `/* ── Backward-compat aliases` in `style.css` and delete from it to the end of `:root` closing `}`. These lines are no longer needed.

- [ ] **Step 4: Build and verify**

Run: `npm run build`
Expected: successful build. Open dev server and check the app renders correctly.

- [ ] **Step 5: Commit**

```bash
git add style.css
git commit -m "refactor: migrate style.css to canonical design system token names"
```

---

## Task 4: Update JSX inline var() references

Several component files use `var(--*)` in inline styles. Migrate these to the new names.

**Files:**
- Modify: `src/components/PerformanceChart.jsx`
- Modify: `src/components/DonutChart.jsx`
- Modify: `src/components/DividendenTab.jsx`
- Modify: `src/components/SettingsPanel.jsx`
- Modify: `src/components/ErrorBoundary.jsx`
- Modify: `src/components/InsightDonut.jsx`

- [ ] **Step 1: Run sed over all JSX/JS source files**

```bash
cd /home/luca/Dokumente/Docker/celex-release/src

# Apply same renaming order as Task 3
for f in $(grep -rl "var(--fg\|var(--bg\|var(--rule\|var(--green\|var(--red\|var(--blue\|var(--sans\|var(--mono\|var(--surface\|var(--accent-glow" . --include="*.jsx" --include="*.js"); do
  sed -i \
    -e 's/var(--fg-inactive)/var(--text-tertiary)/g' \
    -e 's/var(--fg-mute)/var(--text-secondary)/g' \
    -e 's/var(--fg)/var(--text-primary)/g' \
    -e 's/var(--bg-sub)/var(--bg-raised)/g' \
    -e 's/var(--bg)/var(--bg-base)/g' \
    -e 's/var(--rule-strong)/var(--border-strong)/g' \
    -e 's/var(--rule)/var(--border)/g' \
    -e 's/var(--accent-glow)/var(--glow-accent)/g' \
    -e 's/var(--green)/var(--up)/g' \
    -e 's/var(--red)/var(--down)/g' \
    -e 's/var(--blue)/var(--signal)/g' \
    -e 's/var(--sans)/var(--font-sans)/g' \
    -e 's/var(--mono)/var(--font-mono)/g' \
    -e 's/var(--surface)/var(--surface-glass)/g' \
    "$f"
done
```

- [ ] **Step 2: Fix the hardcoded hex in DividendenTab.jsx**

`src/components/DividendenTab.jsx` has a hardcoded `#0066FF` for the highest dividend bar. Replace:

```jsx
background: isHighest ? '#0066FF' : 'var(--blue)',
```
with:
```jsx
background: 'var(--signal)',
```

- [ ] **Step 3: Verify no old names remain in source**

```bash
grep -rn "var(--fg)\|var(--bg)\b\|var(--green)\|var(--red)\b\|var(--blue)\|var(--sans)\|var(--mono)\|var(--surface)\b\|var(--rule)\b" src/ --include="*.jsx" --include="*.js"
```
Expected: zero results.

- [ ] **Step 4: Build and verify**

Run: `npm run build`
Expected: successful build.

- [ ] **Step 5: Commit**

```bash
git add src/
git commit -m "refactor: migrate JSX inline styles to canonical design system tokens"
```

---

## Task 5: Remove theme management

Drop the `theme` setting entirely — the app is always dark.

**Files:**
- Modify: `src/App.jsx`
- Modify: `src/lib/settings.js`
- Modify: `src/components/SettingsPanel.jsx`
- Modify: `src/lib/translations.js`

- [ ] **Step 1: Remove theme useEffect from App.jsx**

In `src/App.jsx`, find and delete the `useEffect` block (approximately lines 44–55):

```js
useEffect(() => {
  const root = document.documentElement;
  if (settings.theme === 'dark') {
    root.classList.add('dark');
    root.classList.remove('light');
  } else if (settings.theme === 'light') {
    root.classList.add('light');
    root.classList.remove('dark');
  } else {
    // Auto
    root.classList.remove('dark', 'light');
  }
}, [settings.theme]);
```

- [ ] **Step 2: Remove `theme` from settings defaults in settings.js**

In `src/lib/settings.js`, find the defaults object and remove the `theme: 'auto'` line. Also remove any `theme` from the settings schema/merge logic.

- [ ] **Step 3: Remove Appearance section from SettingsPanel.jsx**

In `src/components/SettingsPanel.jsx`, find and delete the Appearance / Theme section (approximately lines 114–130):

```jsx
{/* Appearance / Theme */}
<div className="s-section">
  <div className="s-row">
    <span className="s-label">{t('appearance')}</span>
    <div className="segmented-control">
      {[['light',t('light')],['dark',t('dark')],['auto',t('auto')]].map(([v,l]) => (
        <button 
          key={v} 
          className={`segmented-btn${(settings.theme||'auto')===v?' segmented-btn--active':''}`} 
          onClick={() => set('theme',v)}
        >
          {l}
        </button>
      ))}
    </div>
  </div>
</div>
```

- [ ] **Step 4: Remove theme strings from translations.js**

In `src/lib/translations.js`, remove the following keys from both `de` and `en` locale objects:
- `theme`
- `dark`
- `light`
- `auto`
- `appearance` (if only used for the theme toggle — check first with `grep -n 'appearance' src/`)

- [ ] **Step 5: Build and verify**

Run: `npm run build`
Expected: successful build, no references to removed keys.

- [ ] **Step 6: Commit**

```bash
git add src/App.jsx src/lib/settings.js src/components/SettingsPanel.jsx src/lib/translations.js
git commit -m "feat: remove light/dark theme toggle — design system is always stealth-dark"
```

---

## Task 6: Update index.html

Remove the FOUC-prevention theme script, update the font import to include Geist Mono, and update theme-color meta tags.

**Files:**
- Modify: `index.html`

- [ ] **Step 1: Remove the FOUC prevention script**

In `index.html`, find and delete the blocking `<script>` that reads localStorage and applies `.dark` (approximately lines 157–166):

```html
<script>
  try {
    const s = JSON.parse(localStorage.getItem('app_settings_v1') || '{}');
    const theme = s.theme;
    if (theme === 'dark' || (theme !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark');
    }
  } catch(e) {}
</script>
```

- [ ] **Step 2: Update the `<meta name="theme-color">` tags**

Find the two `theme-color` meta tags:
```html
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)" />
<meta name="theme-color" content="#000000" media="(prefers-color-scheme: dark)" />
```
Replace with a single always-dark value:
```html
<meta name="theme-color" content="#06080F" />
```

- [ ] **Step 3: Update font preload link**

Find the Google Fonts link for Geist in `<head>`. Replace it with the design system font import that includes Geist Mono:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700&family=Geist+Mono:wght@400;500;600&display=swap" rel="stylesheet">
```

- [ ] **Step 4: Remove `html.dark` fallback styles**

In `index.html` find the `<style>` block in the static fallback section that contains `html.dark #app-fallback` rules (around line 168) and delete those selectors — the fallback should just be dark by default. Update `#app-fallback` base styles to use navy background:

Change:
```css
#app-fallback{background:#ffffff;color:#1d1d1f; ...}
```
To:
```css
#app-fallback{background:#06080F;color:rgba(241,235,221,0.96); ...}
```
And delete the `html.dark #app-fallback` and `html.dark #app-fallback li` overrides.

- [ ] **Step 5: Build and verify**

Run: `npm run build`
Expected: successful build.

Open `http://localhost:5173` — page should load dark without any flash.

- [ ] **Step 6: Commit**

```bash
git add index.html
git commit -m "feat: update index.html for always-dark design system — remove FOUC script, update fonts and theme-color"
```

---

## Task 7: Update CLAUDE.md to mandate design system use

**Files:**
- Modify: `CLAUDE.md`

- [ ] **Step 1: Update the Design System section**

In `CLAUDE.md`, update the Design System section to reflect that adoption is complete and the design system is mandatory for all new work:

Find the current Design System section and update it to:

```markdown
## Design System

The canonical design system lives at **`~/celex-design-system/`**. This is the **single source of truth** for all visual decisions.

- **Full adoption complete** — the app uses the design system tokens throughout
- **Mandatory for new features** — all new components, styles, and UI must use `~/celex-design-system/` tokens and patterns
- Use the `/celex-design` skill when building or designing anything

**Authoritative token source:** `~/celex-design-system/tokens/` — these are inlined into `style.css` at the top.

**Design direction:** Stealth-dark terminal. Always dark. Navy void base (`#06080F`), cream ink (`#F1EBDD`), glass surfaces, Geist + Geist Mono.

No light mode. No theme toggle.
```

- [ ] **Step 2: Update the Design Language section**

Update the Color Tokens table to reflect the new token names and remove the light/dark split. Replace the two-column light/dark table with the semantic token names from the design system.

- [ ] **Step 3: Remove theme-related rows from the Settings Object**

In the Settings Object section, remove the `theme` row from the table and the `theme: 'light'` line from the code block.

- [ ] **Step 4: Commit**

```bash
git add CLAUDE.md
git commit -m "docs: update CLAUDE.md — design system adoption complete, mandatory for new features"
```

---

## Self-review

**Spec coverage:**
- ✅ Replace `:root` with design system tokens — Task 1
- ✅ Drop light mode CSS — Task 2
- ✅ Migrate old token names in style.css — Task 3
- ✅ Migrate old token names in JSX — Task 4
- ✅ Remove theme management (App.jsx, settings, panel, translations) — Task 5
- ✅ Update index.html (FOUC script, fonts, meta) — Task 6
- ✅ CLAUDE.md mandate — Task 7

**Placeholder scan:** All steps have specific file paths, exact code blocks, and exact commands. No TBDs.

**Type consistency:** Token names are consistent across all tasks. The backward-compat alias block in Task 1 enables Tasks 2–4 to be done independently without breaking the build at any intermediate step.
