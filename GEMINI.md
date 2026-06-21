# Celex Developer Guide (Gemini / Antigravity)

Welcome to the **Celex Portfolio Tracker** codebase! This document serves as the primary instructions, constraints, layout details, and design system rules for development sessions.

---

## 🛠️ Stack & Architecture

- **Frontend:** React 18, functional components, plain JavaScript (no TypeScript)
- **Styling:** Single global [style.css](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/style.css) — **No Tailwind, CSS Modules, or Inline Styling** (except dynamic transforms/variables)
- **Deployment:** Hybrid Docker configuration running Nginx (static/routing/proxies) and Node.js (`server.js` for feedback API).
- **Privacy Core:** 100% client-side storage (`localStorage`) for investment assets. Minimal same-origin backend logic purely to handle form submission securely without leaking secrets.

---

## 📂 Project Structure & Layout

Every file below is linked for direct access. Please navigate surgically.

### Core Files
- [index.html](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/index.html) — Vite entry point, HTML layout, SEO tags, and JSON-LD markup
- [style.css](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/style.css) — Centralized style rules (all styling resides here)
- [src/main.jsx](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/main.jsx) — React entry point
- [src/App.jsx](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/App.jsx) — Root app layout, page tabs routing, global states, contexts setup

### Contexts
- [src/context/LangCtx.js](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/context/LangCtx.js) — Language code context (`'de'` | `'en'`)
- [src/context/CurrencyCtx.js](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/context/CurrencyCtx.js) — Display currency context (`'EUR'` | `'USD'`)
- [src/context/PrivacyCtx.js](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/context/PrivacyCtx.js) — Value-blur status context

### Utility Libraries (src/lib/)
- [src/lib/translations.js](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/lib/translations.js) — Multi-language keys (DE/EN) and the `mkT()` hook definition
- [src/lib/market.js](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/lib/market.js) — Proxy wrapper requesting data from Yahoo Finance
- [src/lib/csv.js](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/lib/csv.js) — Multi-broker CSV parse mapping rules
- [src/lib/settings.js](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/lib/settings.js) — Persistent configurations load/save helpers
- [src/lib/demoData.js](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/lib/demoData.js) — Mock holdings data
- [src/lib/brokerGuides.js](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/lib/brokerGuides.js) — Plaintext translation maps for export guides
- [src/lib/utils.js](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/lib/utils.js) — Date utilities and mathematical calculators

### UI Components (src/components/)
- [src/components/PortfolioTab.jsx](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/components/PortfolioTab.jsx) — Primary dashboard listing positions, metrics, and CSV file drops
- [src/components/AnalyseTab.jsx](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/components/AnalyseTab.jsx) — Regional allocations, sector weights, dynamic charts, and Insight blocks
- [src/components/DividendenTab.jsx](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/components/DividendenTab.jsx) — Dividend yields, payout history bars, and ex-date lists
- [src/components/NewsTab.jsx](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/components/NewsTab.jsx) — News feeds for active holdings via proxy
- [src/components/HoldingCard.jsx](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/components/HoldingCard.jsx) — Compact holdings layout card (optimized for mobile)
- [src/components/AssetAllocationCard.jsx](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/components/AssetAllocationCard.jsx) — Ring segment allocations dashboard
- [src/components/InsightSection.jsx](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/components/InsightSection.jsx) — Analysis highlight warnings and portfolio insights
- [src/components/InsightDonut.jsx](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/components/InsightDonut.jsx) — SVG micro donut component for inline stats
- [src/components/DonutChart.jsx](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/components/DonutChart.jsx) — Base interactive SVG donut chart implementation
- [src/components/PerformanceChart.jsx](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/components/PerformanceChart.jsx) — Base SVG performance line chart implementation
- [src/components/Ticker.jsx](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/components/Ticker.jsx) — Horizontal scrolling tickers representing holdings
- [src/components/SettingsPanel.jsx](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/components/SettingsPanel.jsx) — App configurations and data purging side sheet
- [src/components/GuidePanel.jsx](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/components/GuidePanel.jsx) — Side sheet layout explaining CSV export procedures
- [src/components/PortfolioManagerPanel.jsx](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/components/PortfolioManagerPanel.jsx) — Manual edit panel for positions
- [src/components/LegalModal.jsx](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/components/LegalModal.jsx) — Terms of service & privacy policies modal layout
- [src/components/NavTabs.jsx](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/components/NavTabs.jsx) — Application header & navigation switches
- [src/components/Copyright.jsx](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/components/Copyright.jsx) — Page footer legal lines
- [src/components/ErrorBoundary.jsx](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/components/ErrorBoundary.jsx) — React render safety boundary

---

## 🎨 Celex Design System Tokens

Keep interface layout clean, highly dark-mode optimized, and minimalist.

### CSS variables (`style.css` - ALWAYS use variables over raw hex)
```css
/* Background Surfaces */
--bg-base: #06080F;          /* Deep void background */
--bg-raised: #090C18;        /* Panel surface background */

/* Frosted Glass Layers (Use in combination with backdrop-filter: blur) */
--glass-1: rgba(255, 255, 255, 0.03);
--glass-2: rgba(255, 255, 255, 0.05);
--glass-3: rgba(255, 255, 255, 0.08);
--glass-tint: rgba(20, 25, 56, 0.55);

/* Colors & Semantics */
--up: #34D88E;               /* Positive growth values (green) */
--up-soft: rgba(52, 216, 142, 0.14);
--down: #FF5C61;             /* Losses / negative metrics (red) */
--down-soft: rgba(255, 92, 97, 0.14);
--signal: #6E8BFF;           /* Highlight accents (blue) */
--signal-soft: rgba(110, 139, 255, 0.16);
--warning: #FFCB57;          /* Yellow warnings */

/* Fonts */
--font-sans: 'Geist', ui-sans-serif, -apple-system, sans-serif;
--font-mono: 'Geist Mono', ui-monospace, 'SF Mono', monospace;
```

### Typography Rules
* **UI Labels:** Geist Sans (or fallbacks)
* **Numeric Values & Tickers:** Geist Mono (forces tabular alignment: `font-variant-numeric: tabular-nums`)
* **Display Amounts:** `56px`, font weight `600`, tracking `-0.03em`
* **Eyebrows:** `12px`, font weight `500`, uppercase (`text-transform: uppercase`), tracking `0.12em`

### Component Classes in [style.css](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/style.css)
* **Buttons:** `cx-btn` (modifiers: `--primary`, `--secondary`, `--ghost`, `--danger`, `--sm`, `--lg`, `--full`)
* **Cards:** `cx-card` (interactive: `--interactive` lifts 2px up on hover)
* **Badges:** `cx-badge` (modifiers: `--neutral`, `--up`, `--down`, `--signal`, `--warning`, `--solid`)
* **Nav Links:** `cx-navitem` (active: `--active`)
* **Data Rows:** `cx-assetrow` (contains `__name`, `__ticker`, `__price`, `__chg`, `__chg--up`, `__chg--down`)
* **Privacy Toggle:** `cx-privacy` (checked: `aria-checked="true"`)

---

## 🔒 Privacy Blur Mode Rules

Every monetary amount, total value, purchase cost, dividend payout, or percentage change must support blurring when privacy mode is active.
- **Rule:** Attach the `data-private` attribute to any element presenting private asset values.
- **Implementation:**
  ```jsx
  <span data-private>{formatCurrency(val)}</span>
  ```

---

## 🇺🇸 / 🇩🇪 Localization (i18n) Rules

Hardcoded text literals in React elements are strictly prohibited.
1. All client-visible copy must exist in [src/lib/translations.js](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/lib/translations.js).
2. Every key must define translation values in both German (`de`) and English (`en`).
3. Consume translations inside React files via `mkT` hook:
   ```jsx
   import { mkT } from '../lib/translations';
   // ...
   const t = mkT(lang);
   return <div>{t('my_key_name')}</div>;
   ```

---

## ⚡ Data Models & Schema References

### 1. Position Object (Holding)
Stored in local storage inside the key `port_v2`:
```javascript
{
  ticker: 'AAPL',            // Yahoo Finance identification ticker
  isin: 'US0378331005',      // 12-character alphanumeric code
  name: 'Apple Inc.',
  shares: 10.452,            // Positive integer/decimal
  avgPrice: 150.00,          // Average buy price in transaction currency
  currency: 'USD',           // Asset original currency
  type: 'stock',             // 'stock' | 'etf' | 'bond' | 'crypto' | 'other'
  region: 'North America',   // Geographical mapping
  sector: 'Technology'       // Sector categorization
}
```

### 2. Settings Object
Stored in local storage inside `app_settings_v1`:
```javascript
{
  lang: 'de',                // 'de' | 'en'
  theme: 'dark',             // 'dark' | 'light' | 'auto'
  refreshInterval: 0,        // Live update interval in seconds (0 = off)
  defaultSort: 'value',      // 'value' | 'return' | 'gain'
  showTicker: true,          // Ticker display toggled
  privacyMode: false,        // Privacy screen blur toggled
  displayCurrency: 'EUR'     // Active conversion target
}
```

---

## 📝 Coding Guidelines & Surgical Modification Rules

* **Do not rewrite unaffected code:** When updating components, target modifications to the exact block, hook, or function parameter needed. Do not perform global formatting or layout changes.
* **Yahoo Finance Endpoint Proxies:** Raw third-party domain endpoints are blocked by client browser policies. Always invoke endpoints via proxy definitions:
  - `/yf1/` redirects to `query1.finance.yahoo.com` (Snapshots & RSS news)
  - `/yf2/` redirects to `query2.finance.yahoo.com` (Dividends & historical tracking charts)
  - Perform all fetch tasks inside [src/lib/market.js](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/lib/market.js).
* **Package constraints:** Avoid installing npm libraries. Radix elements or custom SVG designs must be utilized.

---

## 💻 CLI Commands Cheat Sheet

### Developer server commands
```bash
npm run dev        # Launches Vite hot-reloading at http://localhost:5173
npm run build      # Produces optimized production bundle inside /dist
npm run preview    # Local preview of the production build output
```

### Local Playwright verification tests
Run automated browser tests against the Celex Portfolio container:
```bash
./run-playwright.sh                              # Runs against default network
./run-playwright.sh http://release.celexstrategy.com  # Runs against staging/prod URL
```

### Docker Deployments
Build and replace running containers using the internal releases system:
```bash
# 1. Build release (increment vNN version tag)
docker build -t celex-release:vNN .

# 2. Start container on the local network structure
docker run -d --name celex-release --network sunshineelaskreativwelt_sunshineelas-network celex-release:vNN
```
