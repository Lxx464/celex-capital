const { test, expect } = require('@playwright/test');

/* Regression for the crash after "Exit Demo" (live test 16.12.2026): the
   start page showed "This view crashed" with "THREE.WebGLRenderer: Error
   creating WebGL context". Cause (reproduced on v125): the footer ridge
   lines mounted their own WebGL canvas without an error boundary, so one
   refused context took the whole page down. Since PR 74 the footer lines
   are plain SVG; the only WebGL left is the hero sculpture, which has its
   own boundary and SVG fallback. These tests keep it that way: the 3D part
   is decoration, and without it the headline, demo, import and keyboard
   use must keep working. */

const EN = () => localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', showTicker: false }));

/** Wraps getContext so a test can refuse WebGL: always ('none'), only for
 *  canvases in the page while the detached probe still works ('render'),
 *  or from a later moment on (window.__refuseWebgl = true). Also keeps every
 *  context, so a test can count the ones still alive. */
const GUARD = mode => {
  const original = HTMLCanvasElement.prototype.getContext;
  window.__gl = [];
  HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
    if (/webgl/.test(kind)) {
      if (mode === 'none' || (mode === 'render' && this.isConnected) || window.__refuseWebgl) return null;
      const gl = original.call(this, kind, ...args);
      if (gl && !window.__gl.includes(gl)) window.__gl.push(gl);
      return gl;
    }
    return original.call(this, kind, ...args);
  };
};

// The hero's demo button (its label may change: "Try Demo", "View demo" …).
const demoButton = page => page.locator('.sculpture__copy').getByRole('button', { name: /demo/i });

async function demoRound(page) {
  await page.evaluate(() => { document.querySelectorAll('.app-shell__scroll').forEach(el => { el.scrollTop = 0; }); window.scrollTo(0, 0); });
  // Back at the top the intro is interactive again (it is inert while the
  // scroll story shows a later step).
  // (The prerendered boot copy is replaced right after load: wait for one.)
  await expect(page.locator('.sculpture__copy')).toHaveCount(1);
  await expect(page.locator('.sculpture__copy')).not.toHaveAttribute('inert', /.*/);
  await demoButton(page).click();
  await page.getByRole('tab', { name: /^Positions/ }).click();
  const search = page.locator('input[type=search], input[placeholder*="earch" i], input[aria-label*="earch" i]').first();
  await search.fill('Microsoft');
  await expect(page.getByText(/Microsoft/).first()).toBeVisible();
  await page.getByRole('tab', { name: /^Dividends/ }).click();
  await page.getByRole('button', { name: /Exit Demo/ }).first().click();
  await expect(page.locator('#sculpture-title')).toBeAttached();
  // Bring the footer (and its ridge lines) into view, as a visitor would.
  await page.locator('footer').last().scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
}

async function expectUsable(page) {
  await expect(page.getByText('This view crashed')).toHaveCount(0);
  await expect(page.locator('#sculpture-title')).toContainText(/\S/);
  await expect(page.locator('.s-import-dock')).toHaveCount(1);
  expect(await page.evaluate(() => localStorage.getItem('port_v2'))).toBeNull();
}

test('exit demo three times in a row: no crash, WebGL contexts are released', async ({ page }) => {
  await page.addInitScript(EN);
  await page.addInitScript(GUARD, 'normal');
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/');
  for (let round = 0; round < 3; round++) await demoRound(page);
  await expectUsable(page);
  // Each scene frees its context when it unmounts; at most the sculpture and
  // the footer lines hold one at a time (plus slack for a pending teardown).
  const alive = await page.evaluate(() => window.__gl.filter(gl => !gl.isContextLost()).length);
  expect(alive).toBeLessThanOrEqual(3);
  expect(errors).toEqual([]);
});

test('WebGL refused after the demo: start page falls back to the static version', async ({ page }) => {
  await page.addInitScript(EN);
  await page.addInitScript(GUARD, 'normal');
  await page.goto('/');
  await demoButton(page).click();
  await page.getByRole('tab', { name: /^Dividends/ }).click();
  await page.evaluate(() => { window.__refuseWebgl = true; });
  await page.getByRole('button', { name: /Exit Demo/ }).first().click();
  await page.mouse.move(300, 300);
  await page.mouse.move(400, 420);
  await page.locator('footer').last().scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);
  await expectUsable(page);
  await expect(page.locator('.sculpture__visual svg').first()).toBeVisible();
  await expect(page.locator('.cx-footer__watermark')).toBeAttached();
});

for (const mode of ['none', 'render']) {
  test(`without WebGL (${mode === 'none' ? 'no WebGL at all' : 'context creation fails'}): demo, exit and import by keyboard`, async ({ page }) => {
    await page.addInitScript(EN);
    await page.addInitScript(GUARD, mode);
    // Also covers reduced motion: no scroll story, the intro stays in place.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.mouse.move(200, 200);
    await page.mouse.move(320, 340);
    await page.waitForTimeout(1200);
    await expectUsable(page);
    await expect(page.locator('.sculpture__visual svg').first()).toBeVisible();
    await expect(page.locator('canvas')).toHaveCount(0);

    // Keyboard only: reach the demo button with Tab and open it with Enter.
    const demo = demoButton(page);
    for (let i = 0; i < 40 && !(await demo.evaluate(el => el === document.activeElement)); i++) await page.keyboard.press('Tab');
    await expect(demo).toBeFocused();
    await page.keyboard.press('Enter');
    const exit = page.getByRole('button', { name: /Exit Demo/ }).first();
    await expect(exit).toBeVisible();
    await exit.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#sculpture-title')).toBeAttached();

    await demoRound(page);
    await demoRound(page);
    await expectUsable(page);
    await expect(page.locator('canvas')).toHaveCount(0);
  });
}
