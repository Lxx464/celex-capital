import { test, expect } from '@playwright/test';

// Regressions found by an axe-core audit of every screen (December 2026).
// The project does not ship axe, so these assert the concrete DOM contracts.

async function demo(page, path, { width = 1280, height = 900 } = {}) {
  await page.setViewportSize({ width, height });
  await page.addInitScript(() => localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', showTicker: false })));
  await page.route('**/yf*/**', route => route.fulfill({ status: 503, body: '{}' }));
  await page.goto(path);
  await expect(page.locator('.contextbar')).toBeVisible();
}

test('mobile navigation is a labelled nav with aria-current, not a half-filled tablist', async ({ page }) => {
  await demo(page, '/demo', { width: 375, height: 812 });
  const nav = page.locator('nav.mobilenav');
  await expect(nav).toHaveAttribute('aria-label', 'Main navigation');
  await expect(nav).not.toHaveAttribute('role', 'tablist');
  await expect(nav.locator('[role=tab]')).toHaveCount(0);
  await expect(nav.locator('[aria-current=page]')).toHaveCount(1);
  await expect(nav.locator('[aria-current=page]')).toContainText('Overview');
  await nav.getByRole('button', { name: 'Positions' }).click();
  await expect(nav.locator('[aria-current=page]')).toContainText('Positions');
});

test('a holding card toggles from its header only and its buttons are not nested in a role=button', async ({ page }) => {
  await demo(page, '/demo/positionen', { width: 375, height: 812 });
  const card = page.locator('.h-card').first();
  const header = card.locator('.h-card__row');
  await expect(header).toHaveAttribute('role', 'button');
  await expect(card).not.toHaveAttribute('role', 'button');
  await header.focus();
  await page.keyboard.press('Enter');
  await expect(card).toHaveClass(/h-card--exp/);
  await expect(header).toHaveAttribute('aria-expanded', 'true');
  expect(await card.locator('[role=button] button').count()).toBe(0);
  // Clicking inside the opened detail (e.g. to select the ISIN) must not collapse the card.
  await card.locator('.h-detail__num--isin').click();
  await expect(card).toHaveClass(/h-card--exp/);
  await card.getByRole('button', { name: /^Edit/ }).focus();
  await expect(card.getByRole('button', { name: /^Edit/ })).toBeFocused();
  await header.click();
  await expect(card).not.toHaveClass(/h-card--exp/);
});

test('scrollable tables are keyboard reachable named regions and the actions header has text', async ({ page }) => {
  await demo(page, '/demo/dividenden', { width: 375, height: 812 });
  const regions = page.locator('.u-scroll-x[role=region]');
  await expect(regions.first()).toBeVisible();
  for (const region of await regions.all()) {
    await expect(region).toHaveAttribute('tabindex', '0');
    expect(((await region.getAttribute('aria-label')) || '').trim().length).toBeGreaterThan(0);
  }
  await demo(page, '/demo/positionen', { width: 1280, height: 900 });
  await expect(page.locator('th.s-pos__col-actions')).toHaveText('Actions');
});

test('landmarks: one banner, the status bar is a named region, the input help sits inside main, dialogs add no banner', async ({ page }) => {
  await demo(page, '/demo');
  expect(await page.locator('header, [role=banner]').evaluateAll(els => els.filter(el => !el.closest('article, aside, main, nav, section, [role=dialog]')).length)).toBe(1);
  await expect(page.locator('.statusbar')).toHaveAttribute('role', 'region');
  await expect(page.locator('.statusbar')).toHaveAttribute('aria-label', 'Status');
  await expect(page.locator('main #input-help')).toHaveCount(1);
  await page.getByText(/^v\d+$/).first().click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  // Neither the dialog head nor the changelog cards may use <header>: outside <main> each one is a banner landmark.
  await expect(dialog.locator('header')).toHaveCount(0);
  await expect(dialog.locator('.dialog__head')).toHaveCount(1);
});

test('theme colour is dark on every document, also with a light system theme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  for (const path of ['/', '/hilfe/portfolio-csv-import/']) {
    await page.goto(path);
    const metas = await page.locator('meta[name=theme-color]').evaluateAll(els => els.map(el => ({ content: el.content, media: el.media })));
    expect(metas, path).toEqual([{ content: '#101010', media: '' }]);
  }
});

for (const route of ['/', '/demo', '/demo/positionen', '/demo/allokation', '/demo/dividenden', '/demo/simulation']) {
  test(`no horizontal overflow at 320 px in German: ${route}`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'de', showTicker: false })));
    await page.route('**/yf*/**', r => r.fulfill({ status: 503, body: '{}' }));
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(route);
    await page.waitForTimeout(400);
    const over = await page.evaluate(() => {
      const root = document.querySelector('.app-shell__inner, .s-import');
      const stray = [...root.querySelectorAll('button, a, .cx-tag, .cx-seg')].filter(el => {
        // Deliberate sideways scrollers: tables, the start page's position tape and feature row, and the position filter chips.
        if (el.closest('.u-scroll-x, .sculpture__tape, .anatomy__list, .s-pos__chips, [aria-hidden=true]')) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.right > root.getBoundingClientRect().right + 3;
      }).map(el => el.textContent.trim().slice(0, 30));
      return { page: document.documentElement.scrollWidth - document.documentElement.clientWidth, stray };
    });
    expect(over.page).toBeLessThanOrEqual(1);
    expect(over.stray).toEqual([]);
  });
}
