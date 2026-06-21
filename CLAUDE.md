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
| Deploy | Git push to production remote (auto-builds via server hook) |
| Analytics | Umami (`cloud.umami.is`) |

---

## Commands

```bash
npm run dev        # local dev server (http://localhost:5173)
npm run build      # production build → /dist
npm run preview    # preview built output
npm run server     # start feedback API backend locally (http://localhost:3000)
```

**Deploy:**
```bash
git add -A && git commit -m "vN"
git push production main
```

No lint or test scripts. Browser tests use Playwright — see `.claude/skills/browser_verification.md`.

---

## Feedback API Backend (`server.js`)

The app includes a Node.js/Express backend server that processes feedback and sends emails via SMTP. 

### Environment Variables
When running the Docker container in production, pass the following environment variables to configure the feedback service:
* `SMTP_HOST`: Hostname of the mail server (e.g. `smtp.gmail.com`)
* `SMTP_PORT`: Port of the mail server (e.g. `587` or `465`)
* `SMTP_USER`: Email username for authentication (e.g. `user@gmail.com`)
* `SMTP_PASS`: Password or App Password for authentication
* `FEEDBACK_TO`: Destination email address to receive feedback (e.g. `mielis160@gmail.com`)
* `SMTP_SECURE`: `true` to force TLS (or defaults to true if port is 465)
* `SMTP_FROM_NAME`: Display name for sender (defaults to `"Celex Feedback"`)
* `SMTP_REJECT_UNAUTHORIZED`: Set to `false` to ignore self-signed certificate issues on private mail servers.

---

## Project Layout

```
src/
  main.jsx          # React root
  App.jsx           # All top-level state; app-root has .celex-ambient class
  context/          # LangCtx · CurrencyCtx · PrivacyCtx
  lib/              # market.js · csv.js · settings.js · utils.js · translations.js · demoData.js · brokerGuides.js
  components/       # one file per component
style.css           # all styles — single source of truth, DS v1 tokens
index.html          # Vite entry, SEO meta, JSON-LD
public/
  celex-mark.svg    # Stealth Nexus mark (squircle + gradient growth vector + zinc precision vector)
  favicon.ico / icon.png / apple-touch-icon.png / icon-512.png
tests/
  csv_parser.spec.js  # Playwright-based CSV parser tests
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
- Deploy by committing and pushing to the `production` remote (`git push production main`)

---

## Skills

| Skill | Covers |
|---|---|
| `.claude/skills/ui-components.md` | CSS variable usage, component patterns, dark mode, typography, style.css rules |
| `.claude/skills/data-and-api.md` | Yahoo Finance proxy, async patterns, localStorage keys, holding/settings shapes, CSV parsing |
| `.claude/skills/browser_verification.md` | Playwright setup, how to launch browser sessions |

---

## Design System (DS v1)

Design tokens live in `style.css` under `:root`. The app is dark-mode-first with a `.light` override.

**Brand palette:**
- Void background: `--navy-1000: #06080F`
- Navy substrate ramp: `--navy-950` → `--navy-500`
- Cream ink ramp: `--cream-50: #FBF8F1` → `--cream-700`

**Text hierarchy (dark):**
- `--ink-1: rgba(241,235,221,0.96)` — primary
- `--ink-2: rgba(241,235,221,0.64)` — secondary
- `--ink-3: rgba(241,235,221,0.42)` — tertiary (labels, captions)
- `--ink-4: rgba(241,235,221,0.26)` — disabled

**Glass surfaces (dark):**
- `--glass-1/2/3`: `rgba(255,255,255,0.03/0.05/0.08)` — card / hover layers
- `--glass-tint: rgba(20,25,56,0.55)` — nav / sheet frosted glass
- `--surface-card: var(--glass-2)` — card background

**Glass surfaces (light):**
- `--surface-card: #FFFFFF` — white cards on `#F2F2F7` substrate
- Shadows recalibrated to soft (6–10% black opacity)
- Dark navy ambient gradient suppressed: `.light .celex-ambient { background: var(--bg-base) }`

**Financial signals:**
- `--up: #34D88E` / `--down: #FF5C61` (dark) · `#1a8348` / `#c0392b` (light)
- `--signal: #6E8BFF` (dark) · `#3355CC` (light)
- `--warning: #FFCB57` (dark) · `#B8860B` (light)

**Frosted glass pattern (nav, sheets, overlays):**
```css
background: var(--glass-tint);
backdrop-filter: blur(24px) saturate(150%);
border: 1px solid var(--border);         /* rgba(255,255,255,0.10) */
box-shadow: var(--inset-hairline), var(--shadow-xl);
```

**Ambient background** (dark mode only — applied via `.celex-ambient` on `app-root`):
```css
background:
  radial-gradient(120% 90% at 12% -10%, rgba(32,39,82,0.55) 0%, rgba(6,8,15,0) 60%),
  radial-gradient(100% 80% at 100% 0%,  rgba(110,139,255,0.10) 0%, rgba(6,8,15,0) 55%),
  var(--bg-base);
```

**Typography:** `Instrument Sans` (sans) + `JetBrains Mono` (mono, tabular nums for financials)

---

## Logo — Stealth Nexus Mark

Inline SVG in `NavTabs.jsx` (26×26, `viewBox="0 0 512 512"`):
- **Growth vector**: curved path `M72,448 C160,448 380,72 440,60` — indigo→purple→magenta gradient
- **Precision vector**: straight diagonal `M72,64 L440,448` — zinc `#A1A1AA` at 72% opacity, masked behind the growth vector

Static asset at `public/celex-mark.svg` (same mark on `#141938` squircle, `rx="112"`).

---

## CSV Parsing (`src/lib/csv.js`)

Two key helpers:

**`splitCSV(line, delimiter)`** — RFC-4180 compliant; handles quoted fields containing the delimiter (e.g. `"Name with, comma"`). Replaces naive `split(',')`.

**`parseGerman(s)`** — Always treats `.` as thousands separator and `,` as decimal. Use for German-locale CSVs (Smartbroker+). The generic `parseDE` is ambiguous for numbers like `"4.031"` (four thousand vs 4.031).

### Supported broker formats

| Broker | Detection | Notes |
|---|---|---|
| **Smartbroker+** (new) | `MARKTWERT` + `GEWINN ABSOLUT` headers | Comma-delimited, ALL CAPS, quoted fields may contain commas. Uses `parseGerman`. Name = `NAME 1` + `NAME 2` combined. |
| **Smartbroker+ / Baader Bank** (old) | `Bezeichnung` + `Bestand`/`Einstandskurs` | Semicolon-delimited |
| **Scalable Capital** | `Bezeichnung` + `Einstandskurs` + `Einstandswert` (no `Bestand`) | Semicolon-delimited |
| **Zero / Comdirect** | `Kaufkurs` + `Erfolg [EUR]` | Semicolon-delimited |
| **Trade Republic** | `durchschn`/`ø Kaufpreis`/`avg. buy` header | Semicolon-delimited |
| **Interactive Brokers** | `Open Positions,Header` / `Positions,Header` | Comma-delimited, multi-section |
| **Robinhood** | `Average Buy Price` + `Equity` + `Symbol` | |
| **Fidelity** | `Average Cost Basis` + `Description` | |
| **Schwab** | `Security Type` + `Market Value` + `Symbol` | |
| **Webull** | `Cost/Share` + `Market Price` + `Market Value` | |

### Holding shape (output)

```js
{
  name, isin, wkn, type,          // string
  qty, buyPrice, buyCost,          // numbers
  price, priceDate, value,         // numbers / string
  gainEur, gainPct                 // numbers
}
```

### 24h change

Not in any CSV — comes exclusively from live Yahoo Finance lookups (`isinToSymbol` → `fetchBulkQuotes`). German derivatives (`DE000...`) are not indexed by YF; their 24h column always shows `—`.

---

## Live Price Flow

```
App mount
  → PortfolioTab.refreshLive()
    → parallelMap(holdings, isinToSymbol(isin|wkn|name))   // resolves to YF symbol
    → fetchBulkQuotes(symbols)                              // /yf2/v8/finance/chart/
    → livePrices[isin|name] = { price, pct, currency }
    → holdings enriched with: price, value, gainEur, gainPct, livePct, isLive
```

Cached in `localStorage`: `live_prices_v1`, `live_updated_at_v1`, `isin_<query>`.

---

## App State (App.jsx)

| State | Persisted | Description |
|---|---|---|
| `holdings` | `port_v2` | Portfolio positions (null = no data loaded) |
| `settings` | `app_settings_v1` | `{ lang, theme, refreshInterval, defaultSort, showTicker, privacyMode, displayCurrency }` |
| `activeTab` | — | `'portfolio'` · `'analyse'` · `'dividenden'` · `'news'` |
| `isDemo` | — | Demo mode active |
| `settingsOpen / guideOpen / legalModal` | — | Panel/modal visibility |

---

## SEO

Brand: **Celex Strategy** (company) · **Celex Tracker** (product)  
JSON-LD: `Organization`, `WebSite`, `WebApplication`, `FAQPage`  
Sitemap: `/` · `/demo` · `/docs`
