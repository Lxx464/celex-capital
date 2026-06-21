# 00 — Scope

## What is being audited
Celex Tracker — full web app (all screens accessible post-CSV-import)
Repo path: /home/luca/Dokumente/Docker/celex-release
Live URL: https://celexstrategy.com
No running local instance — all visual evidence will be INFERRED from source files.

## Screens in scope
1. Upload / Landing Screen (no holdings)
2. Portfolio Screen — summary KPIs + holdings table (PortfolioManagerPanel)
3. Analyse sub-tab — AssetAllocationCard, PerformanceChart
4. Dividends Screen — DividendenTab
5. News Screen — NewsTab
6. Settings Panel — SettingsPanel
7. Guide Panel — GuidePanel

## Primary user
Private investor managing a personal portfolio. Non-technical. German or English speaker.

## Primary task
Import a broker CSV → see portfolio value, gain/loss, and allocation at a glance.

## Constraints
- Stack: React 18, Vite, plain global style.css (no Tailwind, no CSS modules), plain JS (no TypeScript)
- Brand: Apple-inspired minimalist — Geist typeface, no gradients, no decoration
- Accessibility floor: WCAG AA on primary text
- i18n: German + English (translations.js)
- Dark mode: first-class (`.dark` class + `prefers-color-scheme`)
- Privacy: zero data leaves browser except market price lookups

## Reference / competitors
None specified. Apple HIG is the implicit reference aesthetic.

## Audit date
2026-06-06
