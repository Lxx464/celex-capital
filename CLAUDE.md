# Celex Tracker

Minimalist portfolio management web app. No login, no server-side storage — all data stays in the browser.

**Live:** https://celexstrategy.com

---

## Stack

| Layer | Detail |
|---|---|
| Frontend | React 18, functional components, plain JavaScript (no TypeScript) |
| Build | Vite → `/dist` |
| Styling | Single `style.css` — no Tailwind, no CSS modules |
| Server | Nginx (`nginx.conf`) |
| Deploy | Docker multi-stage (`node:20-alpine` → `nginx:alpine`) |
| Analytics | Umami (`cloud.umami.is`) |

---

## Commands

```bash
npm run dev        # local dev server (http://localhost:5173)
npm run build      # production build → /dist
npm run preview    # preview built output
```

No lint or test scripts. Browser tests use Playwright — see `.claude/skills/browser_verification.md`.

---

## Project Layout

```
src/
  main.jsx          # React root
  App.jsx           # All top-level state
  context/          # LangCtx · CurrencyCtx · PrivacyCtx
  lib/              # market.js · csv.js · settings.js · utils.js · translations.js · demoData.js · brokerGuides.js
  components/       # one file per component
style.css           # all styles
index.html          # Vite entry, SEO meta, JSON-LD
```

---

## Key Constraints

- **Surgical edits only** — touch only what needs to change
- **CSS variables for all colors** — never hardcode hex in JS/JSX
- **CSS in `style.css` only** — no inline style objects for layout
- **i18n always** — every visible string needs `de` + `en` keys in `src/lib/translations.js`
- **No new packages** without explicit approval
- **Dark mode is first-class** — test both light and dark before marking done
- **Privacy core** — zero user data leaves the browser (except proxied YF price lookups)
- Deploy each meaningful change as a new Docker version (increment `vNN`)

---

## Skills

| Skill | Covers |
|---|---|
| `.claude/skills/ui-components.md` | CSS variable usage, component patterns, dark mode, typography, style.css rules |
| `.claude/skills/data-and-api.md` | Yahoo Finance proxy, async patterns, localStorage keys, holding/settings shapes, CSV parsing |
| `.claude/skills/browser_verification.md` | Playwright setup, how to launch browser sessions |

---

## Color Tokens (quick ref)

**Light** (`:root`): `--bg #fff` · `--bg-sub #f5f5f7` · `--fg #000` · `--fg-mute #666` · `--green #1a8348` · `--red #c0392b` · `--blue #0066cc`  
**Dark** (`.dark`): `--bg #000` · `--bg-sub #1c1c1e` · `--fg #fff` · `--fg-mute #98989d` · `--green #2ecc71` · `--red #e74c3c` · `--blue #0a84ff`  
**Radii:** `--radius-lg 28px` · `--radius-md 16px` · `--radius-sm 8px`

---

## App State (App.jsx)

| State | Persisted | Description |
|---|---|---|
| `holdings` | `port_v2` | Portfolio positions (null = no data loaded) |
| `settings` | `app_settings_v1` | `{ lang, theme, refreshInterval, defaultSort, showTicker, privacyMode, displayCurrency }` |
| `activeTab` | — | `'portfolio'` · `'dividenden'` · `'news'` |
| `isDemo` | — | Demo mode active |
| `settingsOpen / guideOpen / legalModal` | — | Panel/modal visibility |

---

## SEO

Brand: **Celex Strategy** (company) · **Celex Tracker** (product)  
JSON-LD: `Organization`, `WebSite`, `WebApplication`, `FAQPage`  
Sitemap: `/` · `/demo` · `/docs`
