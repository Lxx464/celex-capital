// @ts-check
const { defineConfig, devices } = require('@playwright/test');

// Pure calculation and parser tests: no page, no server, no browser. CI runs
// them as project "unit" before the build so a logic error fails in seconds;
// the browser project skips them.
const PURE = /(_math|-math|csv_parser|csv_security|csv_templates|pdf_parser)\.spec\.js$/;
// Specs are compiled to CommonJS, so `import 'three'` loads three's CJS build,
// which warns once per worker that it is deprecated. The app bundle uses the
// ES module; only this one warning code is silenced, for test workers only.
process.env.NODE_OPTIONS = [process.env.NODE_OPTIONS, '--disable-warning=THREE_CJS_DEPRECATED'].filter(Boolean).join(' ');
const SKIPPED = ['**/pm-detail.spec.js', '**/mobile-pm.spec.js'];

module.exports = defineConfig({
  testDir: './tests',
  testIgnore: SKIPPED,
  timeout: 30000,
  retries: 1,
  use: {
    baseURL: process.env.BASE_URL || 'http://celex-release',
    headless: true,
    viewport: { width: 1280, height: 900 },
    ignoreHTTPSErrors: true,
    locale: 'en-US',
  },
  projects: [
    { name: 'unit', testMatch: PURE, testIgnore: SKIPPED },
    {
      name: 'chromium',
      testIgnore: [...SKIPPED, PURE],
      use: {
        ...devices['Desktop Chrome'],
        // Use a preinstalled browser when the bundled one is missing (cloud sessions):
        // PW_CHROMIUM=/opt/pw-browsers/chromium-*/chrome-linux/chrome
        ...(process.env.PW_CHROMIUM ? { launchOptions: { executablePath: process.env.PW_CHROMIUM } } : {}),
      },
    },
  ],
});
