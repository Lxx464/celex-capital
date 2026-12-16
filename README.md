# Celex – Portfolio Tracker

**Every account. One screen.** A free, open-source portfolio tracker for stocks, ETFs and dividends that runs in your browser. No sign-up, your import stays on your device.

**[Try the live demo →](https://celexstrategy.com/demo)** · [celexstrategy.com](https://celexstrategy.com/)

![Celex overview screen with sample data](docs/screenshots/01-overview-en.jpg)

## Why Celex

Most investors end up with holdings spread over several brokers. Cloud trackers combine them, but you need an account and your holdings live on someone else's server. Desktop tools keep data local, but are slow to learn. Celex sits in between:

- **No account, no portfolio database.** Holdings are stored in your browser (`localStorage` / IndexedDB). To fetch prices, only security identifiers (ISIN, WKN or ticker) go through a same-origin proxy. Quantities and values are never sent.
- **CSV import from many brokers.** Step-by-step guides for 26 brokers, e.g. Interactive Brokers, Fidelity, finanzen.net zero, Comdirect, Smartbroker+ and DEGIRO. Trade Republic and Scalable Capital PDF statements are read too; any other broker works with the CSV template.
- **Self-hostable.** One Docker image with Nginx and an optional feedback server.

## Features

- Live prices, refreshed every minute
- Performance and history charts, gain/loss since purchase
- Dividend calendar and expected yearly income
- Allocation by asset class, sector and region
- Savings-plan simulation
- News for your holdings
- Privacy mode that blurs numbers
- German, English and Chinese

| Positions | Allocation |
| --- | --- |
| ![Positions table](docs/screenshots/02-positions-en.jpg) | ![Allocation view](docs/screenshots/03-allocation-en.jpg) |

Screenshots show sample data.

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
src/        React app (screens, components, hooks, lib, styles, data)
server/     Express feedback API
deploy/     Nginx config and container start script
scripts/    Build plugins and checks
tests/      Playwright specs
```

## Contributing

Bug reports and ideas are welcome. Open an [issue](https://github.com/Lxx464/celex-capital/issues) first before larger pull requests.

## Security

See [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
