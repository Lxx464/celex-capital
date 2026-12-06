# Browser Verification

## Run tests
- Docker/Ubuntu Jammy container. No local browser needed.
- Default: `./scripts/run-playwright.sh`
- Public URL: `./scripts/run-playwright.sh http://release.celexstrategy.com`
- Custom URL: `BASE_URL=http://localhost:8080 ./scripts/run-playwright.sh`

## Prerequisites
- Docker running.
- `celex-release` container up on `sunshineelaskreativwelt_sunshineelas-network`.

## Writing tests
- `tests/*.spec.js`.
- Use accessible selectors (e.g. `getByRole`, `getByLabel`).
- NO coordinate clicks (`mouse.click(x,y)`).
- Use `read_page` for DOM snapshot.

## Config
- `playwright.config.js`: `baseURL`, viewport 1280x900, chromium only.
- Two projects: `unit` runs the pure calculation and parser specs (`PURE` in the config: `*_math`, `*-math`, `csv_*`, `pdf_parser`) with no page and no server, ~3 s via `npm run test:math`; CI runs it right after lint, before the build. `chromium` runs everything else against `BASE_URL`. A new pure spec must match `PURE` (name it `*_math.spec.js`), or it runs in the browser project.

## Accessibility and layout regressions
- `tests/a11y-regression.spec.js` pins the contracts found by an axe-core audit (Dec 2026): named landmarks with one banner, mobile nav semantics, a holding card whose buttons are not nested in a `role=button`, keyboard-reachable scroll regions, a dark `theme-color`, no horizontal overflow at 320 px.
- The project does not ship axe. To re-run a full audit, install `axe-core` outside the repo (e.g. `npm i axe-core --prefix <tmp>`), inject `axe.min.js` with Playwright's `addScriptTag` on each route (demo screens, legal pages, `/hilfe/portfolio-csv-import/`, desktop and 375 px, de/en) and with each dialog open. The last run had 0 violations on 44 page states and 48 overlay checks.
- `deploy/nginx.conf` lists the client routes that answer 200; every other URL answers 404 with the app shell. `tests/seo.spec.js` compares that list with `src/hooks/useRoute.js`, so a new route must be added to both.
