# Agent Behavior & Project Rules — Celex Strategy Tracker

## Architecture & Constraints
- Stack: React 18, functional, no TS.
- Deploy: Vite -> `/dist`. Nginx (`nginx.conf`). Git push `production` `main`.
- Privacy: 100% client-side (`localStorage`). No backend DB.
- Styling: Single `style.css`. No Tailwind, modules, inline styles.
- Data Privacy: Elements showing values must have `data-private` attr. `<span><span data-private>{val}</span></span>`.
- i18n: No hardcoded text. Use `src/lib/translations.js`. `mkT` hook.
- Packages: No new npm packages without approval. Use Radix/Lucide.
- Edits: Surgical only. Do not reformat unaffected code.

## Layout & API
- `index.html`: Vite entry, SEO.
- `style.css`: DS v1 tokens (`:root`). `.light` class for light mode.
- `src/main.jsx`: React root. `App.jsx`: State (`holdings`, `settings`, `activeTab`).
- `src/lib/market.js`: Yahoo Finance proxy `/yf1/` (query1) and `/yf2/` (query2). Direct YF blocked.
- `src/lib/csv.js`: CSV parser. `splitCSV()` for commas in quotes. `parseGerman()` for dot-thousands/comma-decimals.

## CSV Broker Formats
- Smartbroker+ (new): `MARKTWERT`, `GEWINN ABSOLUT`, comma-delim. Uses `parseGerman`.
- Smartbroker+ (old) / Baader: `Bezeichnung`, `Bestand`, semicolon.
- Scalable: `Bezeichnung`, `Einstandskurs`, `Einstandswert`, semicolon.
- Zero/Comdirect: `Kaufkurs`, `Erfolg [EUR]`, semicolon.
- Trade Republic: `durchschn`/`avg. buy`, semicolon.
- IBKR: `Open Positions,Header`, comma.

## Design Tokens (style.css)
- Colors: NEVER hardcode hex. Use variables.
- Base: `--bg-base`, `--surface-card`.
- Text: `--ink-1` to `--ink-4`.
- Glass: `--glass-1/2/3`, `--glass-tint`.
- Signals: `--up`, `--down`, `--signal`, `--warning`.
- Fonts: `--font-sans` (Plus Jakarta Sans), `--font-mono` (JetBrains Mono - tabular-nums).
- Classes: `.cx-btn`, `.cx-card`, `.cx-navitem`, `.cx-iconbtn`, `.cx-input`, `.cx-switch`, `.cx-seg`. No shared badge primitive — badges are component-scoped (e.g. `.pm-ticker-badge`, `.h-card__badge`).

## Changelog
- `src/lib/changelog.js`: user-facing release history, shown in the in-app Changelog modal (footer).
- For every user-facing feature or fix (not internal refactors/cleanup), add a new entry at the top of `CHANGELOG` with a bumped `version` (`vN`), today's date, and de/en/zh translations — before committing.

## Backend (`server.js`)
- Express/SMTP feedback API. Docker ENV vars: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `FEEDBACK_TO`, `SMTP_SECURE`, `SMTP_FROM_NAME`.

## Testing & CLI
- Dev: `npm run dev`. Prod: `npm run build`. Server: `npm run server`.
- Test: Playwright. `BASE_URL=http://localhost:5173 npx playwright test`.
