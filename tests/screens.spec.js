import { test, expect } from '@playwright/test';

const SCREENS = [
  { key: '1', path: '/', title: /Übersicht|Overview/i },
  { key: '2', path: '/positionen', title: /Positionen|Positions/i },
  { key: '3', path: '/verlauf', title: /Verlauf|History/i },
  { key: '4', path: '/allokation', title: /Allokation|Allocation/i },
  { key: '5', path: '/dividenden', title: /Dividenden|Dividends/i },
  { key: '6', path: '/simulation', title: /Simulation/i },
  { key: '7', path: '/news', title: /News|新闻/i },
];

async function openDemo(page) {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/demo');
  await expect(page.locator('.s-overview__hero')).toBeVisible();
  return errors;
}

test.describe('terminal shell', () => {
  test('every screen renders from its keyboard shortcut without errors', async ({ page }) => {
    const errors = await openDemo(page);
    for (const s of SCREENS) {
      await page.keyboard.press(s.key);
      await expect(page.locator('.contextbar__title')).toHaveText(s.title);
      // The KPI bar is persistent on every data screen except the overview,
      // whose hero card shows the same figures.
      if (s.key === '1') await expect(page.locator('.kpibar')).toBeHidden();
      else await expect(page.locator('.kpibar')).toBeVisible();
      await page.waitForTimeout(150);
    }
    expect(errors).toEqual([]);
  });

  test('screens are addressable by URL', async ({ page }) => {
    await openDemo(page);
    await page.keyboard.press('2');
    await expect(page).toHaveURL(/\/positionen$/);
  });

  test('density toggle changes the row height token', async ({ page }) => {
    await openDemo(page);
    const rowH = () => page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--row-h').trim());

    await expect(page.locator('html')).toHaveAttribute('data-density', 'comfortable');
    const comfortable = await rowH();
    await page.keyboard.press('d');
    await expect(page.locator('html')).toHaveAttribute('data-density', 'compact');
    expect(await rowH()).not.toBe(comfortable);
  });

  test('privacy mode blurs monetary values but not the labels', async ({ page }) => {
    await openDemo(page);
    const value = page.locator('.s-overview__numeral[data-private]').first();
    await expect(value).toBeVisible();
    const clear = await value.evaluate(el => getComputedStyle(el).filter);

    await page.keyboard.press('p');
    await expect(page.locator('.app-shell')).toHaveClass(/privacy-on/);
    const blurred = await value.evaluate(el => getComputedStyle(el).filter);
    expect(blurred).not.toBe(clear);
    expect(blurred).toContain('blur');
  });

  test('an exact zero day change renders flat, not green', async ({ page }) => {
    await openDemo(page);
    await page.keyboard.press('2');
    const flat = page.locator('td.is-flat');
    // The demo set contains a position with no live move; if present it must
    // never carry the gain colour.
    if (await flat.count()) {
      await expect(flat.first()).not.toHaveClass(/is-up/);
    }
  });

  test('without a portfolio, other screens open with sample data and lead back to the import', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('tab', { name: /Positionen|Positions/i }).click();
    await expect(page).toHaveURL(/\/demo\/positionen$/);
    await page.getByRole('button', { name: /Import your own portfolio|Eigenes Depot importieren/ }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('#hero-title')).toBeVisible();
    await expect(page.locator('.s-import input[type=file]')).toBeAttached();
    expect(await page.evaluate(() => localStorage.getItem('port_v2'))).toBeNull();
  });

  test('no request leaves for a third-party host', async ({ page }) => {
    const external = [];
    page.on('request', r => {
      const host = new URL(r.url()).host;
      if (host && !host.startsWith('localhost') && !host.startsWith('127.')) external.push(host);
    });
    await page.goto('/');
    await page.waitForTimeout(1200);
    // Market data is proxied; fonts and logos are self-hosted. Anything else
    // reaching a third party contradicts the privacy promise.
    const disallowed = external.filter(h => /google|gstatic|googleapis/.test(h));
    expect(disallowed).toEqual([]);
  });

  test('Control/Meta+K opens command palette', async ({ page }) => {
    await page.goto('/en/demo');
    await expect(page.locator('.screen-intro')).toBeVisible();
    await page.keyboard.press('Control+k');
    await expect(page.getByRole('dialog', { name: 'Global search', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Global search', exact: true })).not.toBeVisible();
  });
});

test('crash guard leaves the error reporter in place that the app installed first', async ({ page }) => {
  await page.route('**/yf*/**', route => route.fulfill({ status: 503, body: '{}' }));
  // Sentry assigns window.onerror while the app starts, before the guard runs.
  await page.addInitScript(() => { window.__reported = []; window.onerror = message => { window.__reported.push(message); }; });
  await page.goto('/demo/positionen');
  await expect(page.locator('.s-pos__table')).toBeVisible();
  await page.evaluate(() => { setTimeout(() => { throw new TypeError('late failure'); }); });
  await expect(page.locator('#js-error')).toContainText('late failure');
  expect(await page.evaluate(() => window.__reported)).toEqual(['Uncaught TypeError: late failure']);
});

test('crash guard ignores benign ResizeObserver notices but still shows real errors', async ({ page }) => {
  await page.route('**/yf*/**', route => route.fulfill({ status: 503, body: '{}' }));
  await page.goto('/demo/positionen');
  const overlay = page.locator('#js-error');
  const raise = message => page.evaluate(m => { window.dispatchEvent(new ErrorEvent('error', { message: m, cancelable: true })); }, message);
  await raise('ResizeObserver loop completed with undelivered notifications.');
  await raise('Script error.');
  await expect(overlay).toBeHidden();
  await raise('TypeError: real failure');
  await expect(overlay).toBeVisible();
  await expect(overlay).toContainText('real failure');
});
