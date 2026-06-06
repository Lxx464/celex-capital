# Project: Celex Strategy – Celex Tracker

A minimalist, highly polished portfolio management web app for private investors. Free, no login required, no data sent to any server.

**Live URL:** https://celexstrategy.com  
**Docs:** https://celexstrategy.com/docs → redirects to https://celexstrategyy.mintlify.dev  
**Current Docker version:** v57

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 (functional components + hooks) |
| Build | Vite (outputs to `/dist`) |
| Styling | Single global `style.css` (no Tailwind, no CSS modules) |
| Server | Nginx (`nginx.conf`) |
| Deployment | Docker multi-stage build, container network |
| Analytics | Umami (self-hosted, `cloud.umami.is`) |
| Language | JavaScript (ES6+), no TypeScript |

---

## Design Language

**Style:** Minimalist, institutional, Apple-hybrid aesthetic. Highly polished, zero visual clutter.

### Typography
- **Display/body:** Geist (weights 300, 400, 500, 600) — loaded async via Google Fonts
- **Serif accent:** Instrument Serif (italic variants) — used for decorative headings
- **Monospace:** JetBrains Mono (400, 500) — used for numbers, tickers, data
- **Fallback sans:** `system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto`

### Color Tokens (CSS Variables)

**Light Mode (`:root`)**
```css
--bg: #ffffff
--bg-sub: #f5f5f7        /* card/section backgrounds */
--surface: #ffffff
--fg: #000000
--fg-mute: #666666       /* secondary text — passes WCAG AA 4.5:1 */
--fg-inactive: #666666
--rule: rgba(0,0,0,0.05)
--rule-strong: rgba(0,0,0,0.1)
--green: #1a8348
--red: #c0392b
--blue: #0066cc
--accent: #000000
```

**Dark Mode (`.dark` class or `prefers-color-scheme: dark`)**
```css
--bg: #000000
--bg-sub: #1c1c1e
--surface: #1c1c1e
--fg: #ffffff
--fg-mute: #98989d
--fg-inactive: #86868b
--green: #2ecc71
--red: #e74c3c
--blue: #0a84ff
--accent: #ffffff
```

**Border radii:** `--radius-lg: 28px` · `--radius-md: 16px` · `--radius-sm: 8px`

### Theme System
- Theme is controlled via `settings.theme`: `'light'` | `'dark'` | `'auto'`
- A blocking inline script in `index.html` applies `.dark` class before first paint to prevent FOUC
- Dark mode uses `.dark` class on `<html>` OR `@media (prefers-color-scheme: dark)` when in auto mode

---

## Project Structure

```
celex-release/
├── index.html              # Vite entry point — SEO meta, JSON-LD, static fallback HTML
├── style.css               # All styles (global, component styles, CSS variables)
├── vite.config.js          # Vite config + dev proxy for Yahoo Finance
├── nginx.conf              # Nginx server config (caching, gzip, YF proxy, /docs redirect)
├── Dockerfile              # Multi-stage: node:20-alpine build → nginx:alpine serve
├── package.json
├── public/
│   ├── favicon.ico
│   ├── icon.png            # 32x32
│   ├── apple-touch-icon.png # 180x180
│   ├── og-image.png        # 1200x630 Open Graph image
│   ├── sitemap.xml         # / · /demo · /docs
│   ├── robots.txt
│   ├── manifest.json       # PWA manifest
│   └── llms.txt            # AI crawler disclosure
└── src/
    ├── main.jsx            # React DOM root
    ├── App.jsx             # Root component, all top-level state
    ├── context/
    │   ├── LangCtx.js      # Language context (de/en)
    │   ├── CurrencyCtx.js  # Display currency context (EUR/USD)
    │   └── PrivacyCtx.js   # Privacy/blur mode context
    ├── lib/
    │   ├── translations.js # All UI strings — both 'de' and 'en'
    │   ├── market.js       # Yahoo Finance API calls, price fetching, dividends
    │   ├── utils.js        # Number formatting, currency, maskStyle
    │   ├── csv.js          # CSV parsing for broker imports
    │   ├── settings.js     # localStorage persistence for settings
    │   ├── demoData.js     # Demo portfolio holdings
    │   └── brokerGuides.js # Broker guide data for GuidePanel
    └── components/
        ├── NavTabs.jsx           # Top navigation bar (desktop + mobile)
        ├── PortfolioTab.jsx      # Main tab — upload, portfolio table, demo
        ├── PortfolioManagerPanel.jsx # Holdings table with sort/edit
        ├── HoldingRow.jsx        # Single row in holdings table
        ├── HoldingCard.jsx       # Mobile card view for a holding
        ├── AnalyseTab.jsx        # Analysis tab — allocation, insights
        ├── AssetAllocationCard.jsx # Donut chart + breakdown by type/region/sector
        ├── DonutChart.jsx        # SVG donut chart primitive
        ├── InsightDonut.jsx      # Insight-specific donut variant
        ├── InsightSection.jsx    # Insight card wrapper
        ├── PerformanceChart.jsx  # Historical performance area chart
        ├── DividendenTab.jsx     # Dividends tab — timeline, calendar
        ├── NewsTab.jsx           # News tab — Yahoo Finance news feed
        ├── Ticker.jsx            # Live scrolling price ticker bar
        ├── SettingsPanel.jsx     # Slide-in settings sheet
        ├── GuidePanel.jsx        # Broker CSV guide (Radix accordion)
        ├── FAQSection.jsx        # FAQ accordion on upload/landing screen
        ├── LegalModal.jsx        # Privacy policy + Terms of service modal
        ├── Copyright.jsx         # Footer (© · Docs · Privacy · Terms)
        └── ErrorBoundary.jsx     # React error boundary
```

---

## App State (App.jsx)

| State | Type | Persisted | Description |
|---|---|---|---|
| `holdings` | array\|null | `localStorage: port_v2` | Portfolio positions |
| `syncedAt` | string\|null | `localStorage: port_synced` | Last CSV sync timestamp |
| `settings` | object | `localStorage: app_settings_v1` | User preferences |
| `activeTab` | string | — | `'portfolio'` \| `'dividenden'` \| `'news'` |
| `isDemo` | boolean | — | Whether demo mode is active |
| `settingsOpen` | boolean | — | Settings panel visibility |
| `guideOpen` | boolean | — | Guide panel visibility |
| `legalModal` | string\|null | — | `'privacy'` \| `'terms'` \| null |

**localStorage keys:**
- `port_v2` — holdings array
- `port_synced` — sync timestamp
- `app_settings_v1` — settings object
- `isin_*` — cached ISIN→symbol lookups (cleared by "Clear Cache")
- `live_prices_v1`, `live_updated_at_v1` — price cache

---

## Settings Object

```js
{
  lang: 'de',              // 'de' | 'en'
  theme: 'light',          // 'light' | 'dark' | 'auto'
  refreshInterval: 60,     // 0 (off) | 30 | 60 | 120 (seconds)
  defaultSort: 'value',    // 'value' | 'return' | 'gain'
  showTicker: true,        // show/hide live ticker bar
  privacyMode: false,      // blur sensitive numbers
  displayCurrency: 'EUR',  // 'EUR' | 'USD'
}
```

---

## Navigation Tabs

| Tab ID | Label (DE) | Shown when |
|---|---|---|
| `portfolio` | Portfolio | Always |
| `dividenden` | Divid. | Only when holdings loaded |
| `news` | News | Only when holdings loaded |

The **Analyse** tab is part of PortfolioTab, not a top-level nav tab. It appears as sub-navigation within the portfolio view.

---

## Pages / Screens

### 1. Upload / Landing Screen
Shown when no holdings are loaded (`holdings === null`).
- Drag-and-drop or click to import CSV
- "Demo laden" button to enter demo mode
- "Broker Guide" button to open GuidePanel
- FAQ section (`FAQSection.jsx`)

### 2. Portfolio Screen (`activeTab === 'portfolio'`)
Shown after CSV import or demo load.
- Summary KPI cards (total value, gain, return, positions)
- `PortfolioManagerPanel` — sortable holdings table
- Sub-tabs: Asset Allocation, Performance chart

### 3. Dividends Screen (`activeTab === 'dividenden'`)
- Monthly dividend timeline
- Annual dividend calendar
- Dividend yield per position

### 4. News Screen (`activeTab === 'news'`)
- Yahoo Finance news feed for held tickers

### 5. Demo Mode (`/demo` route)
- Loads `DEMO_HOLDINGS` from `demoData.js`
- URL stays at `/demo` while active
- Yellow banner shown to indicate demo state
- Exit via logo click or "Exit Demo" button

### 6. Settings Panel (slide-in sheet)
- Language, Display Currency, Auto-Refresh, Default Sort, Ticker, Appearance
- Clear ISIN Cache, Delete Portfolio

### 7. Guide Panel (slide-in sheet)
- Radix UI accordion with broker-specific CSV export instructions
- Broker logos via Clearbit API (with fallback initials)

### 8. Legal Modals
- Privacy Policy
- Terms of Service

---

## External APIs

| API | Usage | How |
|---|---|---|
| Yahoo Finance (query1 + query2) | Live prices, history, news | Proxied via nginx `/yf1/` and `/yf2/` to avoid CORS |
| Google Favicon API | Asset logos in allocation card | `google.com/s2/favicons?sz=64&domain=...` |
| Clearbit Logo API | Broker logos in guide panel | `logo.clearbit.com/{domain}` |
| Google Fonts | Geist, Instrument Serif, JetBrains Mono | Async preload, `display=swap` |
| Umami Analytics | Page/event analytics | `cloud.umami.is`, `defer` attribute |

---

## Build & Deployment

```bash
# Local dev
npm run dev

# Build
npm run build          # outputs to /dist

# Docker build (increment vNN each release — currently v57)
docker build -t celex-release:vNN .

# Docker deploy
docker stop celex-release && docker rm celex-release
docker run -d --name celex-release \
  --network sunshineelaskreativwelt_sunshineelas-network \
  celex-release:vNN
```

**Running containers:**
- `celex-release` — the app (port 80, internal only)
- `sunshineelas-proxy` — nginx reverse proxy (exposes 80/443, handles SSL, routes domains)
- `sunshineelas` — second site on same server

**Domain:** `celexstrategy.com` → Cloudflare proxy → sunshineelas-proxy → celex-release

---

## Coding Guidelines

- **Surgical edits only** — modify only the precise block needed; never rewrite surrounding working code
- **No TypeScript** — plain JavaScript throughout
- **CSS stays in `style.css`** — no inline styles for layout, no component-level CSS files
- **CSS variables for all colors** — never hardcode hex values in component files
- **i18n always** — every user-visible string needs both `de` and `en` keys in `translations.js`
- **No comments** unless the WHY is non-obvious
- **No unnecessary abstractions** — three similar lines beats a premature helper

---

## User Preferences

- Minimalist UI — no visual noise, no gradients, no decorative elements
- Apple-style design system (clean, institutional, functional)
- Surgical code changes — never rewrite what isn't broken
- Deploy every meaningful change as a new Docker version (increment vNN)
- No feature flags, no backwards-compat shims — just change the code
- Dark mode is a first-class concern — always test both modes
- Privacy is a core value — zero data leaves the browser except market price lookups

---

## Browser Verification & Testing

- **Tooling:** Local Playwright / Headless Chromium setup
- **Rule:** Refer to `.claude/skills/browser_verification.md` before launching browser sessions
- Always use the accessibility tree via `read_page` over raw coordinates for UI interaction

---

## SEO & Discovery

- Brand names: **Celex Strategy** (company) + **Celex Tracker** (product)
- Title format: `Celex Tracker – Celex Strategy | Kostenloser Portfolio Manager…`
- JSON-LD schemas: `Organization`, `WebSite`, `WebApplication`, `FAQPage`
- Sitemap: `/` · `/demo` · `/docs`
- Google Search Console: connected
- `llms.txt`: present for AI crawlers
