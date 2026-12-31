# Celex – Portfolio Tracker

**All your brokers on one screen. No account. Quantities and values stay in your browser.**

Celex is a free, open-source (MIT) portfolio tracker for stocks, ETFs and dividends. You import the CSV export from your broker, and Celex shows value, gains, allocation, dividends and history. Your portfolio is stored in your browser, not on a server.

**[Open the demo with sample data →](https://celexstrategy.com/en/demo)** · no sign-up, nothing to install · [four sample portfolios](https://celexstrategy.com/en/sample-portfolios/) · [celexstrategy.com](https://celexstrategy.com/en)

![Celex overview with sample data: portfolio value, gain since cost, positions split into stocks and ETFs, and history chart](docs/screenshots/01-overview-en.jpg)

## Why Celex

Most investors end up with holdings spread over several brokers. Cloud trackers combine them, but you need an account and your holdings live on someone else's server. Desktop tools keep data local, but you install and set them up first. Celex sits in between.

| | Cloud trackers | Desktop tools | **Celex** |
| --- | --- | --- | --- |
| Account needed | Yes | No | **No** |
| Where holdings are stored | Provider's server | Your computer | **Your browser** |
| Install | No | Yes | **No** (or self-host with Docker) |
| Source code | Usually closed | Often open | **Open, MIT** |
| Sync between devices | Yes | Via files | Not yet (backup file) |

## What stays private

- **No account, no portfolio database.** Holdings live in your browser (`localStorage`), unencrypted like other website data. If you clear the browser storage, they are gone, so keep a backup.
- **Prices without quantities.** To load prices, dividends and news, the identifiers of your securities (ISIN, WKN or ticker, or the name as a search term) go through the proxy of the site to Yahoo Finance. Quantities and values are not sent. Yahoo sees the address of the server, not yours. The Nginx config in this repo writes no access log ([nginx.conf](deploy/nginx.conf)); celexstrategy.com is delivered through Cloudflare.
- **Statistics only if you agree.** celexstrategy.com asks before it loads cookieless page statistics (Umami). Crash reports go to Sentry with error type and code location, without portfolio data. A copy you host yourself sends neither.
- **Backups are files you keep.** Export a full backup and restore it on another device.

## Import from your broker

The app has guides for 26 brokers. How well each one is covered differs:

| Brokers | What works |
| --- | --- |
| Interactive Brokers (Flex Query), Fidelity | Positions export, path confirmed by public sources |
| Trade Republic, Scalable Capital, Revolut, Trading 212 | Transaction export. Celex works the positions out from all purchases and sales and names every position that does not add up. Tried with public sample files |
| finanzen.net zero, comdirect, Smartbroker+, DEGIRO, ING, Schwab and 7 more | Celex reads the expected columns, but the export path is not confirmed |
| Robinhood, Vanguard, Webull, E\*TRADE, Lightyear, XTB, Tiger Brokers | No export that Celex can read: CSV template or manual entry |

- **Match columns yourself** if a file uses names Celex does not know. It remembers them for the next export.
- **PDF purchase confirmations** from Trade Republic and Scalable Capital (text PDFs, one purchase per file).
- **CSV template** for every other broker or a spreadsheet you already keep.
- **Preview before import.** You check positions, quantities and prices before anything is saved.

[Step-by-step guides](https://celexstrategy.com/en/help/): [Trade Republic](https://celexstrategy.com/en/help/import-trade-republic/) · [Scalable Capital](https://celexstrategy.com/en/help/import-scalable-capital/) · [comdirect](https://celexstrategy.com/en/help/import-comdirect/) · [Consorsbank](https://celexstrategy.com/en/help/import-consorsbank/) · [Smartbroker+](https://celexstrategy.com/en/help/import-smartbroker-plus/) · [Interactive Brokers](https://celexstrategy.com/en/help/import-interactive-brokers/) · [CSV template](https://celexstrategy.com/en/help/import-portfolio-csv/)

[Also available in German](https://celexstrategy.com/hilfe/): [Trade Republic](https://celexstrategy.com/hilfe/trade-republic-depot-importieren/) · [Scalable Capital](https://celexstrategy.com/hilfe/scalable-capital-depot-importieren/) · [comdirect](https://celexstrategy.com/hilfe/comdirect-depot-importieren/) · [Consorsbank](https://celexstrategy.com/hilfe/consorsbank-depot-importieren/) · [Smartbroker+](https://celexstrategy.com/hilfe/smartbroker-plus-depot-importieren/) · [Interactive Brokers](https://celexstrategy.com/hilfe/interactive-brokers-depot-importieren/) · [CSV template](https://celexstrategy.com/hilfe/portfolio-csv-import/)

## Features

- Prices from Yahoo Finance, refreshed every minute (some exchanges are delayed, Xetra by about 15 minutes)
- Performance and history charts, gain/loss since purchase
- Dividend calendar and expected yearly income
- Allocation by asset class, sector and region, with target weights
- Savings-plan simulation
- News for your holdings
- Privacy mode that blurs numbers
- German, English and Chinese

| Positions | Allocation |
| --- | --- |
| ![Positions table with sample data](docs/screenshots/02-positions-en.jpg) | ![Allocation by asset class with sample data](docs/screenshots/03-allocation-en.jpg) |

Screenshots show the demo with sample data.

### Limits

- No sync between devices and no broker connection. You import a file again or add purchases yourself.
- Celex calculates in euros and shows euros or US dollars. Other currencies are converted to euros at the current rate.
- Prices depend on public Yahoo Finance endpoints without a contract. If Yahoo changes or limits them, Celex keeps the last known prices and marks them as old.
- No tax report and no investment advice.

## Free calculators

Public pages that need no portfolio and no account. The numbers you type stay in the browser.

[Average share price](https://celexstrategy.com/en/calculators/average-share-price/) · [Dividend income](https://celexstrategy.com/en/calculators/dividend-income/) · [Portfolio rebalancing](https://celexstrategy.com/en/calculators/portfolio-rebalancing/) · [Vorabpauschale (German fund tax)](https://celexstrategy.com/en/calculators/vorabpauschale/) · [ETF savings plan](https://celexstrategy.com/en/calculators/savings-plan/) · [in German](https://celexstrategy.com/rechner/)

## Tech stack

React 19 · Vite 8 · plain JavaScript · Express (feedback API) · Nginx · Docker · Playwright

## Getting started

Requires Node.js 22.

```bash
npm install
npm run dev        # dev server at http://localhost:5173
```

Optional feedback server (SMTP):

```bash
cp .env.example .env   # fill in your SMTP settings
npm run server
```

For Resend, use `SMTP_HOST=smtp.resend.com`, `SMTP_PORT=465`, `SMTP_SECURE=true`, `SMTP_USER=resend`, a domain-restricted sending-only key in a read-only runtime-mounted file referenced by `SMTP_PASS_FILE`, and a verified `SMTP_FROM_ADDRESS` (e.g. `noreply@mail.celexstrategy.com`). Set `FEEDBACK_TO` to a confirmed, single receiving mailbox. Keep the key out of Git and Vite variables. Check the provider's [data processing terms](https://resend.com/security/gdpr), quota and retention settings before enabling `FEEDBACK_DIRECT_ENABLED=true`. Set `FEEDBACK_BUDGET_DIR` to an absolute, private, writable persistent directory shared across Tracker container restarts/workers. The endpoint fails closed when the directory is absent or unwritable. Atomic empty reservation files enforce at most 30 send attempts per UTC day (including failed/uncertain sends); keep the current UTC day's files across deploys. This cap is separate from the provider account quota.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build to `dist/` |
| `npm run lint` | ESLint |
| `npm run test:unit` | Server unit tests |
| `npm run test:math` | Calculation and CSV parser tests |
| `npx playwright test` | End-to-end tests (needs a running server, set `BASE_URL`) |

## Self-hosting with Docker

```bash
docker build -t celex .
docker run -p 8080:80 celex
```

Then open http://localhost:8080. The image serves the build with Nginx as a non-root user and runs the feedback server alongside it.

- The container needs outgoing access to Yahoo Finance for prices.
- To receive the feedback form by email, fill in `.env` (see `.env.example`) and add `--env-file .env`. Direct delivery is disabled unless `FEEDBACK_DIRECT_ENABLED=true`, SMTP is configured, and the persistent feedback budget directory is writable. If unavailable, the form offers a manual email/copy fallback. No automatic reply emails are sent.
- Plain HTTP works, for example `http://192.168.1.20:8080` in your home network. Browsers only allow three things over HTTPS (e.g. behind a reverse proxy): opening Celex offline, installing it as an app, and copying or sharing the portfolio picture (saving it always works). Without HTTPS, traffic between your device and the server is not encrypted.

## Project structure

```
src/                    React app (screens, components, hooks, lib, styles, data)
src/calculators/        Arithmetic and behaviour of the public calculators
en/help/                Static broker import guides (German: hilfe/)
en/calculators/         Static calculator pages (German: rechner/)
en/sample-portfolios/   Static overview of the demo portfolios (German: beispieldepots/)
server/                 Express feedback API
deploy/                 Nginx config and container start script
scripts/                Build plugins and checks
tests/                  Playwright specs
```

## Contributing

Bug reports and ideas are welcome. Open an [issue](https://github.com/Lxx464/celex-capital/issues) first before larger pull requests.

The most useful contribution if you use a broker we don't read well yet: send the **column headers** of its export (no values) in an issue or via “Feedback” in the app.

## Security

See [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
