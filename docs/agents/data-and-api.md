# Data & API

## External APIs
- YF proxy via Vite/Nginx. NO direct YF calls.
- `/yf1/` -> `query1.finance.yahoo.com` (Quote, news)
- `/yf2/` -> `query2.finance.yahoo.com` (Historical, dividends)
- Impl in `src/lib/market.js`.

## Async Pattern
- `async/await`. Catch errors. No unhandled rejections.

## localStorage
- `port_v2`: Holdings.
- `port_synced`: Sync timestamp.
- `app_settings_v1`: Settings.
- `isin_*`: ISIN->ticker cache.
- `live_prices_v1`: Live price cache.
- `live_updated_at_v1`: Cache timestamp.
- Use `src/lib/settings.js` helpers. No direct `localStorage` in components.
- No sensitive data.

## Data Shapes
- Holding: `{ ticker, isin, name, shares, avgPrice, currency, type, region, sector }`
- Settings: `{ lang, density, refreshInterval, defaultSort, showTicker, privacyMode, displayCurrency }`

## CSV Parsing
- `src/lib/csv.js`. All brokers here. Never parse in components.

## Validation
- Validate at CSV boundary. Skip malformed rows, log warning. No crash.
- ISIN: 2-letter + 9 alphanum + 1 check digit.
- Shares/prices: positive numbers only.
- No schema libs. Plain checks.
