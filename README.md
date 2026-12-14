# Celex – Portfolio Tracker

Free portfolio tracker for stocks, ETFs and dividends. Live at **[celexstrategy.com](https://celexstrategy.com/)**.

- **Private by design:** your portfolio stays in your browser (`localStorage`). No account, no database.
- **CSV import** with step-by-step guides for Smartbroker+, Baader, Scalable Capital, Zero/Comdirect, Trade Republic and Interactive Brokers.
- **Minute-by-minute prices**, performance charts, dividends and portfolio analysis.
- **Three languages:** German, English, Chinese.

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

## Docker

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
