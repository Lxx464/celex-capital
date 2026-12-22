import { test, expect } from '@playwright/test';

async function openDemo(page) {
  await page.goto('/demo');
  await expect(page.locator('.s-overview__hero')).toBeVisible();
  await page.locator('.cx-footer__resources > summary').click();
  await page.waitForTimeout(500);
}

test.describe('footer component', () => {
  test('start page footer: statement, links, brand line, legal row', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.cx-footer')).toBeVisible();

    await expect(page.locator('.cx-footer__hero-title')).toHaveText(/CSV/);
    await expect(page.locator('.cx-footer__cta-btn')).toBeVisible();
    await expect(page.locator('.cx-footer__guide-btn')).toBeVisible();
    await expect(page.locator('.cx-footer__hero-side')).toContainText(/Browser/i);
    await expect(page.locator('.cx-footer__facts')).toContainText(/Yahoo Finance/i);

    await expect(page.locator('.cx-footer__col')).toHaveCount(4);

    // The line above the legal row spells the brand name; decoration only.
    const line = page.locator('.cx-brandline');
    await expect(line).toBeVisible();
    await expect(line).toHaveAttribute('aria-hidden', 'true');
    await expect(line).toHaveText('CELE');
    await expect(line.locator('circle')).toHaveCount(9);

    await expect(page.locator('.cx-footer__bottom')).toBeVisible();
    await expect(page.locator('.cx-footer__version-tag')).toHaveText(/v\d+/);
    await expect(page.locator('.cx-footer__back-to-top')).toBeVisible();
    for (const path of ['/impressum', '/datenschutz', '/terms']) {
      await expect(page.locator(`.cx-footer a[href="${path}"]`)).toHaveCount(1);
    }
  });

  test('with a portfolio the footer stays short: no statement, no brand line', async ({ page }) => {
    await openDemo(page);
    await expect(page.locator('.cx-brandline')).toHaveCount(0);
    await expect(page.locator('.cx-footer__hero-title')).toBeHidden();
    await expect(page.locator('.cx-footer__guide-btn')).toBeVisible();
    await expect(page.locator('.cx-footer__col').first()).toBeVisible();
  });

  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }, { width: 320, height: 568 }]) {
    test(`the brand line is fully drawn at the end of the page (${viewport.width}px)`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto('/');
      const scroller = page.locator('.app-shell__scroll');
      const drawn = () => page.locator('.cx-brandline__rule').evaluateAll(els => els.map(el => getComputedStyle(el).scale));
      await expect(page.locator('#cx-boot')).toHaveCount(0);
      await expect.poll(async () => {
        await scroller.evaluate(el => { el.scrollTop = el.scrollHeight; });
        return drawn();
      }).toEqual(['1', '1', '1', '1']);
    });
  }

  test('with reduced motion the brand line stands still', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    expect(await page.locator('.cx-brandline__rule').first().evaluate(el => { const c = getComputedStyle(el); return [c.scale, c.animationName]; })).toEqual(['none', 'none']);
  });

  for (const width of [320, 390, 600, 768, 1440]) {
    test(`no footer element leaves its column at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      await expect(page.locator('.cx-brandline')).toBeAttached();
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
