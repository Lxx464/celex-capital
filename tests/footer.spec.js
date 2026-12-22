import { test, expect } from '@playwright/test';

async function openDemo(page) {
  await page.goto('/demo');
  await expect(page.locator('.s-overview__hero')).toBeVisible();
  await page.locator('.cx-footer__resources > summary').click();
  await page.waitForTimeout(500);
}

test.describe('footer component', () => {
  test('start page footer: statement, links, dot wordmark, legal row', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.cx-footer')).toBeVisible();

    await expect(page.locator('.cx-footer__hero-title')).toHaveText(/CSV/);
    await expect(page.locator('.cx-footer__cta-btn')).toBeVisible();
    await expect(page.locator('.cx-footer__guide-btn')).toBeVisible();
    await expect(page.locator('.cx-footer__hero-side')).toContainText(/Browser/i);
    await expect(page.locator('.cx-footer__facts')).toContainText(/Yahoo Finance/i);

    await expect(page.locator('.cx-footer__col')).toHaveCount(4);

    // The sign-off is the brand name in dots; at rest nothing animates.
    const wordmark = page.locator('svg.cx-footer__wordmark');
    await expect(wordmark).toBeVisible();
    await expect(wordmark).toHaveAttribute('aria-hidden', 'true');
    expect(await wordmark.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);

    await expect(page.locator('.cx-footer__bottom')).toBeVisible();
    await expect(page.locator('.cx-footer__version-tag')).toHaveText(/v\d+/);
    await expect(page.locator('.cx-footer__back-to-top')).toBeVisible();
    for (const path of ['/impressum', '/datenschutz', '/terms']) {
      await expect(page.locator(`.cx-footer a[href="${path}"]`)).toHaveCount(1);
    }
  });

  test('with a portfolio the footer stays short: no statement, no wordmark', async ({ page }) => {
    await openDemo(page);
    await expect(page.locator('.cx-footer__wordmark')).toHaveCount(0);
    await expect(page.locator('.cx-footer__hero-title')).toBeHidden();
    await expect(page.locator('.cx-footer__guide-btn')).toBeVisible();
    await expect(page.locator('.cx-footer__col').first()).toBeVisible();
  });

  test('a wordmark dot lights up under the mouse and fades back to rest', async ({ page }) => {
    await page.goto('/');
    const dot = page.locator('.cx-footer__wordmark-board').nth(40);
    const look = () => dot.evaluate(el => { const { fill, r } = getComputedStyle(el); return `${fill} ${r}`; });
    await dot.scrollIntoViewIfNeeded();
    const rest = await look();
    await dot.hover();
    await expect.poll(look).toBe('rgb(225, 255, 36) 9px');
    await page.locator('.cx-footer__brand-area').hover();
    await expect.poll(look).toBe(rest);
    // Nothing keeps running once the trail is gone.
    expect(await page.locator('.cx-footer__wordmark').evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  });

  for (const width of [320, 390, 600, 768, 1440]) {
    test(`no footer element leaves its column at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      await expect(page.locator('.cx-footer__wordmark')).toBeAttached();
      const outside = await page.locator('.cx-footer').evaluate(footer => {
        const box = footer.getBoundingClientRect();
        return [...footer.querySelectorAll('a, button, h2, h3, p, svg')]
          .filter(el => el.offsetParent !== null || el instanceof SVGElement)
          .filter(el => {
            const r = el.getBoundingClientRect();
            return r.left < box.left - 1 || r.right > box.right + 1 || el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0;
          })
          .map(el => `${el.tagName} ${el.className} ${el.textContent}`);
      });
      expect(outside).toEqual([]);
    });
  }

  test('clicking changelog version opens changelog modal', async ({ page }) => {
    await openDemo(page);
    const versionBtn = page.locator('.cx-footer__version-tag');
    await versionBtn.scrollIntoViewIfNeeded();
    await versionBtn.click();
    await expect(page.locator('.cl-wrap')).toBeVisible({ timeout: 5000 });
  });

  test('clicking legal in footer opens legal modal', async ({ page }) => {
    await openDemo(page);
    const legalBtn = page.locator('.cx-footer__meta-btn', { hasText: /Datenschutz|Privacy/i }).first();
    await legalBtn.scrollIntoViewIfNeeded();
    await legalBtn.click();
    await expect(page.locator('.reader-style')).toBeVisible({ timeout: 5000 });
  });

  test('clicking guide button in footer opens guide panel', async ({ page }) => {
    await openDemo(page);
    const guideBtn = page.locator('.cx-footer__guide-btn');
    await guideBtn.scrollIntoViewIfNeeded();
    await guideBtn.click();
    await expect(page.locator('.guide-body')).toBeVisible({ timeout: 5000 });
  });

  test('clicking specific German broker in footer expands that broker in guide panel', async ({ page }) => {
    await openDemo(page);
    const brokerBtn = page.locator('.cx-footer__col a.cx-footer__link', { hasText: 'Trade Republic' });
    await brokerBtn.scrollIntoViewIfNeeded();
    await brokerBtn.click();
    await expect(page.locator('#guide-broker-tr')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('#guide-broker-tr[data-state="open"]')).toBeVisible();
    await expect(page.locator('#guide-broker-tr .guide-format')).toBeVisible();
  });

  test('clicking US broker in footer switches tab and expands broker in guide panel', async ({ page }) => {
    await openDemo(page);
    const brokerBtn = page.locator('.cx-footer__col a.cx-footer__link', { hasText: 'Interactive Brokers' });
    await brokerBtn.scrollIntoViewIfNeeded();
    await brokerBtn.click();
    await expect(page.locator('#guide-broker-ibkr')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('#guide-broker-ibkr[data-state="open"]')).toBeVisible();
    await expect(page.locator('#guide-broker-ibkr .guide-format')).toBeVisible();
  });

  test('broker guide steps and notes are shown in Chinese', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'zh' })));
    await openDemo(page);
    const brokerBtn = page.locator('.cx-footer__col a.cx-footer__link', { hasText: 'Trade Republic' });
    await brokerBtn.scrollIntoViewIfNeeded();
    await brokerBtn.click();
    await expect(page.locator('#guide-broker-tr[data-state="open"] .guide-steps')).toContainText('另存为 CSV 并在此上传');
    await expect(page.locator('#guide-broker-tr')).toContainText('Trade Republic 不提供持仓列表导出');
  });

  test('clicking product screen in footer on empty state loads demo and navigates to screen', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(500);
    const divLink = page.locator('.cx-footer__col button.cx-footer__link', { hasText: /Dividenden|Dividends/i });
    await divLink.scrollIntoViewIfNeeded();
    await divLink.click();
    await expect(page.locator('.kpibar')).toBeVisible({ timeout: 5000 });
    await expect(page).toHaveURL(/dividenden|dividends/);
  });

  test('clicking settings in footer opens settings panel', async ({ page }) => {
    await openDemo(page);
    const settingsLink = page.locator('.cx-footer__col button.cx-footer__link', { hasText: /Einstellungen|Settings/i }).first();
    await settingsLink.scrollIntoViewIfNeeded();
    await settingsLink.click();
    await expect(page.locator('.s-set__group').first()).toBeVisible({ timeout: 5000 });
  });
});
