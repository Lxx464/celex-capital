# Celex – Portfolio Tracker

**All your brokers on one screen. No account. Your holdings never leave your browser.**

Celex is a free, open-source (MIT) portfolio tracker for stocks, ETFs and dividends. You import the CSV export from your broker, and Celex shows value, gains, allocation, dividends and history. Everything is stored locally in your browser.

**[Open the demo with sample data →](https://celexstrategy.com/en/demo)** · no sign-up, nothing to install · [four sample portfolios](https://celexstrategy.com/en/sample-portfolios/) · [celexstrategy.com](https://celexstrategy.com/en)

![Celex overview with sample data: portfolio value, gain since cost, positions ring and history chart](docs/screenshots/01-overview-en.jpg)

## Why Celex

Most investors end up with holdings spread over several brokers. Cloud trackers combine them, but you need an account and your holdings live on someone else's server. Desktop tools keep data local, but are slow to learn. Celex sits in between.

| | Cloud trackers | Desktop tools | **Celex** |
| --- | --- | --- | --- |
| Account needed | Yes | No | **No** |
| Where holdings are stored | Provider's server | Your computer | **Your browser** |
| Install | No | Yes | **No** (or self-host with Docker) |
| Source code | Usually closed | Often open | **Open, MIT** |
| Sync between devices | Yes | Via files | Not yet (backup file) |

## What stays private

- **No account, no portfolio database.** Holdings live in your browser (`localStorage` / IndexedDB).
- **Prices without your positions.** To fetch quotes, only security identifiers (ISIN, WKN or ticker, or the name as a search term) go through a same-origin proxy. Quantities and values are never sent.
- **Backups are files you keep.** Export a full backup and restore it on another device.

## Import from your broker

- **CSV import with in-app guides for 26 brokers**, e.g. Interactive Brokers (Flex Query), Fidelity, finanzen.net zero, comdirect, Smartbroker+ and DEGIRO.
- **Holdings from a transaction list.** Trade Republic, Scalable Capital, Revolut and Trading 212 export bookings, not positions. Celex works the positions out from all purchases and sales and names every position that does not add up.
- **Match columns yourself** if a file uses names Celex does not know. It remembers them for the next export.
- **PDF purchase confirmations** from Trade Republic and Scalable Capital (text PDFs, one purchase per file).
- **CSV template** for every other broker or a spreadsheet you already keep.
- **Preview before import.** You check positions, quantities and prices before anything is saved.

[Step-by-step guides](https://celexstrategy.com/en/help/): [Trade Republic](https://celexstrategy.com/en/help/import-trade-republic/) · [Scalable Capital](https://celexstrategy.com/en/help/import-scalable-capital/) · [comdirect](https://celexstrategy.com/en/help/import-comdirect/) · [Consorsbank](https://celexstrategy.com/en/help/import-consorsbank/) · [Smartbroker+](https://celexstrategy.com/en/help/import-smartbroker-plus/) · [Interactive Brokers](https://celexstrategy.com/en/help/import-interactive-brokers/) · [CSV template](https://celexstrategy.com/en/help/import-portfolio-csv/)

[Also available in German](https://celexstrategy.com/hilfe/): [Trade Republic](https://celexstrategy.com/hilfe/trade-republic-depot-importieren/) · [Scalable Capital](https://celexstrategy.com/hilfe/scalable-capital-depot-importieren/) · [comdirect](https://celexstrategy.com/hilfe/comdirect-depot-importieren/) · [Consorsbank](https://celexstrategy.com/hilfe/consorsbank-depot-importieren/) · [Smartbroker+](https://celexstrategy.com/hilfe/smartbroker-plus-depot-importieren/) · [Interactive Brokers](https://celexstrategy.com/hilfe/interactive-brokers-depot-importieren/) · [CSV template](https://celexstrategy.com/hilfe/portfolio-csv-import/)

## Features

- Live prices, refreshed every minute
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

## Free calculators

Public pages that need no portfolio and no account. The numbers you type stay in the browser.

[Average share price](https://celexstrategy.com/en/calculators/average-share-price/) · [Dividend income](https://celexstrategy.com/en/calculators/dividend-income/) · [Portfolio rebalancing](https://celexstrategy.com/en/calculators/portfolio-rebalancing/) · [ETF savings plan](https://celexstrategy.com/en/calculators/savings-plan/) · [in German](https://celexstrategy.com/rechner/)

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
docker run -p 8080:80 --env-file .env celex
```

The image serves the build with Nginx and runs the feedback server alongside it.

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
