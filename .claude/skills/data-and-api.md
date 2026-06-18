# Data & API – Async Patterns and Storage Rules

## External APIs
All external calls go through the Vite dev proxy (development) or Nginx proxy (production). Never call Yahoo Finance directly from the browser.

| Endpoint prefix | Target | Used for |
|---|---|---|
| `/yf1/` | `query1.finance.yahoo.com` | Quote snapshots, news |
| `/yf2/` | `query2.finance.yahoo.com` | Historical data, dividends |

Implementation lives in `src/lib/market.js`. Add new YF calls there, not in components.

## Async Pattern
Use `async/await` with explicit error handling. Never leave unhandled promise rejections.

```js
async function fetchQuote(symbol) {
  try {
    const res = await fetch(`/yf1/v8/finance/chart/${symbol}`);
    if (!res.ok) throw new Error(`YF ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error('fetchQuote:', err);
    return null;  // caller checks for null
  }
}
```

## localStorage – Keys and Rules
| Key | Purpose |
|---|---|
| `port_v2` | Holdings array (primary data) |
| `port_synced` | Last sync timestamp |
| `app_settings_v1` | Settings object |
| `isin_*` | ISIN→ticker symbol lookup cache |
| `live_prices_v1` | Cached live prices |
| `live_updated_at_v1` | Price cache timestamp |

- Read/write helpers live in `src/lib/settings.js` — use them, don't call `localStorage` directly in components
- Never store anything sensitive; all data stays in the browser
- Cache keys prefixed `isin_` are safe to purge (settings "Clear Cache")

## Data Shapes

**Holding object:**
```js
{
  ticker: 'AAPL',   // YF symbol
  isin: 'US0378331005',
  name: 'Apple Inc.',
  shares: 10,
  avgPrice: 150.00,
  currency: 'USD',
  type: 'stock',    // 'stock' | 'etf' | 'bond' | 'crypto' | 'other'
  region: 'North America',
  sector: 'Technology',
}
```

**Settings object:**
```js
{ lang, theme, refreshInterval, defaultSort, showTicker, privacyMode, displayCurrency }
```

## CSV Parsing
`src/lib/csv.js` handles all broker CSV imports. Add new broker formats there. Never parse CSV in components or App.jsx.

## Validation Rules
- Validate at the CSV parse boundary — if a row is malformed, skip it and log a warning; never crash
- ISIN format: 2-letter country code + 9 alphanumeric + 1 check digit (12 chars total)
- Shares and prices must be positive numbers; reject zero or negative silently
- No schema libraries — plain conditional checks are sufficient for this project's scale
