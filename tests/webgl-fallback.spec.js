const { test, expect } = require('@playwright/test');

/* Regression for the crash after "Exit Demo" (live test 16.12.2026): the
   footer mounted a WebGL canvas without an error boundary, so one refused
   context took the whole start page down. Since v131 the start page has no
   WebGL at all (the hero sculpture is gone, the footer brand line is HTML and SVG).
   These tests keep it that way: no context is ever requested, and demo,
   exit and import work by mouse and by keyboard. */

const EN = () => localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', showTicker: false }));

/** Counts every request for a WebGL context. */
const COUNT = () => {
  const original = HTMLCanvasElement.prototype.getContext;
  window.__webglAsked = 0;
  HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
    if (/webgl/.test(kind)) window.__webglAsked += 1;
    return original.call(this, kind, ...args);
  };
};

// The hero's demo button (its label may change: "Try Demo", "View demo" …).
const demoButton = page => page.locator('.lp-hero__copy').getByRole('button', { name: /demo/i });

async function demoRound(page) {
  await page.evaluate(() => { document.querySelectorAll('.app-shell__scroll').forEach(el => { el.scrollTop = 0; }); window.scrollTo(0, 0); });
  // The prerendered boot copy is replaced right after load: wait for one.
  await expect(page.locator('.lp-hero__copy')).toHaveCount(1);
  await demoButton(page).click();
  await page.getByRole('tab', { name: /^Positions/ }).click();
  const search = page.locator('input[type=search], input[placeholder*="earch" i], input[aria-label*="earch" i]').first();
  await search.fill('Microsoft');
  await expect(page.getByText(/Microsoft/).first()).toBeVisible();
  await page.getByRole('tab', { name: /^Dividends/ }).click();
  await page.getByRole('button', { name: /Exit Demo/ }).first().click();
  await expect(page.locator('#hero-title')).toBeAttached();
  // Bring the footer (and its brand line) into view, as a visitor would.
  await page.locator('footer').last().scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
}

async function expectUsable(page) {
  await expect(page.getByText('This view crashed')).toHaveCount(0);
  await expect(page.locator('#hero-title')).toContainText(/\S/);
  await expect(page.locator('.s-import-dock')).toHaveCount(1);
  expect(await page.evaluate(() => localStorage.getItem('port_v2'))).toBeNull();
}

test('exit demo three times in a row: no crash, no WebGL', async ({ page }) => {
  await page.addInitScript(EN);
  await page.addInitScript(COUNT);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/');
  for (let round = 0; round < 3; round++) await demoRound(page);
  await expectUsable(page);
  await expect(page.locator('.cx-brandline')).toBeAttached();
  expect(await page.evaluate(() => window.__webglAsked)).toBe(0);
  expect(errors).toEqual([]);
});

test('demo and exit by keyboard with reduced motion', async ({ page }) => {
  await page.addInitScript(EN);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('#cx-boot')).toHaveCount(0);
  await expectUsable(page);

  // Keyboard only: reach the demo button with Tab and open it with Enter.
  const demo = demoButton(page);
  for (let i = 0; i < 40 && !(await demo.evaluate(el => el === document.activeElement)); i++) await page.keyboard.press('Tab');
  await expect(demo).toBeFocused();
  await page.keyboard.press('Enter');
  const exit = page.getByRole('button', { name: /Exit Demo/ }).first();
  await expect(exit).toBeVisible();
  await exit.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#hero-title')).toBeAttached();
  await demoRound(page);
  await expectUsable(page);
});
