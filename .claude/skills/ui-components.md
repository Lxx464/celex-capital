# UI Components – Layout & Style Rules

## Stack
- React 18 functional components, plain JavaScript (no TypeScript)
- Single global stylesheet: `style.css` — all styles live here, never in component files
- No Tailwind, no CSS modules, no inline style objects for layout

## CSS Variables — always use, never hardcode
All colors must reference CSS variables:
```css
/* use */       color: var(--fg);
/* never */     color: #000000;
```

Key tokens: `--bg`, `--bg-sub`, `--surface`, `--fg`, `--fg-mute`, `--fg-inactive`, `--rule`, `--rule-strong`, `--green`, `--red`, `--blue`, `--accent`  
Radii: `--radius-lg` (28px) · `--radius-md` (16px) · `--radius-sm` (8px)

## Dark Mode
Dark mode is applied via `.dark` class on `<html>` (or `prefers-color-scheme: dark` in auto mode). Every visual change must work in both modes. Test both before marking done.

```css
/* light already set on :root — dark override: */
.dark .my-component { background: var(--bg-sub); }
```

## Component Rules
- Functional components only, no class components
- Props should be minimal — avoid threading state more than one level; use context for cross-tree values
- Three contexts exist: `LangCtx` (de/en), `CurrencyCtx` (EUR/USD), `PrivacyCtx` (blur mode)
- Every user-visible string goes through `translations.js` — add both `de` and `en` keys

## Typography
- Body/UI: Geist — weights 300/400/500/600
- Numbers/tickers: `font-family: 'JetBrains Mono', monospace`
- Decorative headings: `font-family: 'Instrument Serif', serif; font-style: italic`

## Patterns
- Slide-in panels: see `SettingsPanel.jsx` / `GuidePanel.jsx` for the sheet pattern
- Accordion: use `@radix-ui/react-accordion` (already installed)
- Icons: `lucide-react` (already installed) — use sparingly, functional only
- SVG charts: build inline SVG directly (see `DonutChart.jsx`, `PerformanceChart.jsx`)
- Mobile cards vs desktop rows: `HoldingCard.jsx` / `HoldingRow.jsx` pattern

## What NOT to do
- No gradients, no decorative shadows, no border animations
- No new npm packages for UI without explicit approval
- No `style={{}}` props for layout — use class names and `style.css`
