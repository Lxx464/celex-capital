# Browser Verification Skill

## Overview
Run automated browser tests against the Celex Portfolio Tracker using Playwright inside a supported Docker container (Ubuntu Jammy). Tests never run on the host — no browser binary needed locally.

## How to run tests

**Against the live app container (default):**
```bash
./run-playwright.sh
```

**Against the public URL:**
```bash
./run-playwright.sh http://release.celexstrategy.com
```

**Against a custom URL:**
```bash
BASE_URL=http://localhost:8080 ./run-playwright.sh
```

## Prerequisites
- Docker running locally
- App container `celex-release` up and on the `sunshineelaskreativwelt_sunshineelas-network`

## Writing tests

Test files live in `tests/*.spec.js`. Always prefer the accessibility tree over coordinates:

```js
// Good — uses role-based selector
await page.getByRole('tab', { name: 'Portfolio' }).click();

// Good — uses accessible label
await page.getByLabel('Amount').fill('1000');

// Avoid — brittle coordinate click
await page.mouse.click(412, 88);
```

Use `read_page` (accessibility snapshot) to explore the live DOM before writing selectors.

## Config
`playwright.config.js` — sets `baseURL`, viewport (1280×900), and chromium as the only browser.
Override `BASE_URL` env var to change the target without editing config.
