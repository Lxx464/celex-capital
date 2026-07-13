# Browser Verification

## Run tests
- Docker/Ubuntu Jammy container. No local browser needed.
- Default: `./run-playwright.sh`
- Public URL: `./run-playwright.sh http://release.celexstrategy.com`
- Custom URL: `BASE_URL=http://localhost:8080 ./run-playwright.sh`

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
