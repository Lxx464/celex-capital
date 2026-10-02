> **Archived.** Superseded by Celex DS-v2 (`.claude/skills/celex-design/SKILL.md`). Kept for history only — do not follow.

# UI Components

## Stack
- React 18 func components, plain JS.
- Single `style.css`. No Tailwind, CSS modules, inline layout styles.

## CSS Variables
- NEVER hardcode hex. Use `var(--color)`.
- Keys: `--bg`, `--bg-sub`, `--surface`, `--fg`, `--fg-mute`, `--fg-inactive`, `--rule`, `--rule-strong`, `--green`, `--red`, `--blue`, `--accent`.
- Radii: `--radius-lg` (28px) · `--radius-md` (16px) · `--radius-sm` (8px).

## Dark Mode
- `.dark` on `<html>`. Must work both modes. Test both.

## Component Rules
- Func components only.
- Minimize prop drilling. Contexts: `LangCtx`, `CurrencyCtx`, `PrivacyCtx`.
- i18n: All text through `translations.js` (`de` + `en`).

## Typography
- Body: Geist (300/400/500/600).
- Nums/tickers: `JetBrains Mono`.
- Decorative headings: `Instrument Serif`, italic.

## Patterns
- Slide panels: `SettingsPanel.jsx` / `GuidePanel.jsx`.
- Accordion: `@radix-ui/react-accordion`.
- Icons: `lucide-react`. Sparingly.
- SVG charts: Inline SVG (`DonutChart.jsx`).
- Mobile/Desktop: `HoldingCard.jsx` / `HoldingRow.jsx`.

## Anti-patterns
- No gradients, decorative shadows, border animations.
- No new npm packages without approval.
- No `style={{}}` for layout.
