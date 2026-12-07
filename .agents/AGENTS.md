# Agent Behavior & Project Rules — Celex Terminal

## Architecture & Constraints
- Stack: React 19, functional components, plain JS (no TS). Vite 8, Tailwind v4 (for library CSS only).
- Deploy: Vite → `dist/`, served by Nginx (`deploy/nginx.conf`) in one Docker image with the feedback server.
- Privacy: 100% client-side (`localStorage`). No backend DB. Nothing may reach a third-party host.
- Styling: Celex DS-v2 — `.claude/skills/celex-design/SKILL.md`. Layered CSS in `src/styles/`, tokens in `02-tokens.css`. No inline layout styles, never hardcode hex.
- Data privacy: every monetary value / quantity carries `data-private`.
- i18n: no hardcoded text. Strings in `src/data/translations.js` (and the *Translations files it merges); the app loads one language chunk via `src/lib/i18n.js` (`mkT`, `loadLang`, `useLoadedLang`) and `useLang`. Numbers: `src/lib/numfmt.js` (follows the UI language); no `toFixed` for visible text, only for inputs, CSV and SVG.
- Packages: no new npm packages without approval. Approved UI libraries: see DS-v2 §13.
- Edits: surgical only. Do not reformat unaffected code.

## Layout
```
deploy/          nginx.conf, security-headers.conf, start.sh (container entry)
docs/            agents/ (data & testing notes), superpowers/ (plans, specs), design audits, archive/
scripts/         validate-palette.mjs, run-playwright.sh, Vite plugins: seo-prerender, lang-split (one chunk per language), boot-hero (static start-page copy)
server/index.js  Express feedback API (SMTP) + Stitch proxy
src/
  main.jsx, App.jsx   root + app state
  screens/       one file per route (Overview, Positions, …)
  shell/         persistent chrome: Sidebar, KpiBar, ContextBar, StatusBar, Footer, MobileNav, MoreSheet
  overlays/      drawers & dialogs: Settings, Guide, Feedback, Legal, Changelog, CommandPalette, Shortcuts
  components/    domain components: HoldingCard, PerformanceChart, Ticker, FAQSection, ErrorBoundary;
                 sculpture/ = start-page 3D portfolio sculpture (lazy) + SVG fallback, landing/ = ProductAnatomy
  ui/            DS primitives (Overlay, Donut, BarList, EmptyState, TweenNum, MarketTerrain); ui/shadcn/ = copied-in library components
  hooks/         React hooks: useRoute, useHotkeys, useLivePrices, useNews, useDividends, useInsights, useScrollProgress
  context/       React contexts (Lang, Currency, Privacy, Portfolio, Breakpoint)
  data/          static data: translations, changelog, brokerGuides, demoData
  lib/           pure logic: market, csv, portfolio, settings, motion, utils, assetClass,
                 sculpture (pillar maths), spring (substep springs, damping), renderTier, landingData
  styles/        00–09 layered CSS, 06-screens/ per screen
tests/           Playwright specs
```
- `src/lib/market.js`: Yahoo Finance proxy `/yf1/` (query1) and `/yf2/` (query2). Direct YF blocked.
- `src/lib/csv.js`: CSV parser. `splitCSV()` for commas in quotes. `parseGerman()` for dot-thousands/comma-decimals.
- More: `docs/agents/data-and-api.md`, `docs/agents/testing.md`.

## CSV Broker Formats
- Smartbroker+ (new): `MARKTWERT`, `GEWINN ABSOLUT`, comma-delim. Uses `parseGerman`.
- Smartbroker+ (old) / Baader: `Bezeichnung`, `Bestand`, semicolon.
- Scalable: `Bezeichnung`, `Einstandskurs`, `Einstandswert`, semicolon.
- Zero/Comdirect: `Kaufkurs`, `Erfolg [EUR]`, semicolon.
- Trade Republic: `durchschn`/`avg. buy`, semicolon.
- IBKR: `Open Positions,Header`, comma.

## Changelog
- `src/data/changelog.js`: user-facing release history, shown in the in-app Changelog modal (footer).
- For every user-facing feature or fix (not internal refactors/cleanup), add a new entry at the top of `CHANGELOG` with a bumped `version` (`vN`), today's date, and de/en/zh translations — before committing.

## Backend (`server/index.js`)
- Express/SMTP feedback API. Docker ENV vars: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `FEEDBACK_TO`, `SMTP_SECURE`, `SMTP_FROM_NAME`, `STITCH_API_KEY`. See `.env.example`.
- Only `express`, `nodemailer`, `@google/stitch-sdk` are runtime `dependencies`; everything the frontend bundles is a `devDependency`.
- Sentry: privacy-filtered error monitoring (`server/sentry-event.mjs` allow-list, Debug IDs, source maps not public). Source map upload is **not done yet**. Details and checklist: `docs/agents/sentry.md`.

## Testing & CLI
- Dev: `npm run dev`. Prod: `npm run build`. Server: `npm run server`.
- Test: Playwright. `BASE_URL=http://localhost:5173 npx playwright test`, or `./scripts/run-playwright.sh` in Docker.
- Unit tests (Sentry event filter): `npm run test:unit` (node:test, also in CI).
- After colour changes: `node scripts/validate-palette.mjs`.

## Notes & Vault
- Meine Notizen liegen in `~/Documents/Vault` (Markdown). Lies dort bei Bedarf relevante Notizen (z. B. `Projekte/`, `Claude Memory/areas/taskgarden.md`), bevor du Änderungen planst.
- Schreibe nichts in den Vault, außer ich sage es.
