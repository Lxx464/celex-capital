import { test, expect } from '@playwright/test';

async function openDemo(page) {
  await page.goto('/demo');
  await expect(page.locator('.kpibar')).toBeVisible();
  await page.waitForTimeout(500);
}

test.describe('footer component', () => {
  test('renders footer with Taito and Agiloft elements', async ({ page }) => {
    await openDemo(page);
    await expect(page.locator('.cx-footer')).toBeVisible();

    // Taito elements: Hero CTA
    await expect(page.locator('.cx-footer__hero-title')).toHaveText(/Autopilot/i);
    await expect(page.locator('.cx-footer__cta-btn')).toBeVisible();
    await expect(page.locator('.cx-footer__guide-btn')).toBeVisible();

    // Agiloft elements: Trust & status badges
    await expect(page.locator('.cx-footer__trust-strip')).toBeVisible();
    await expect(page.locator('.cx-footer__trust-strip')).toContainText(/Yahoo Finance/i);
    await expect(page.locator('.cx-footer__trust-strip')).toContainText(/Client-Side/i);

    // 4 Columns
    const cols = page.locator('.cx-footer__col');
    await expect(cols).toHaveCount(4);

    // Agiloft watermark
    await expect(page.locator('.cx-footer__watermark')).toHaveText('CELEX STRATEGY');

    // Bottom metadata bar & version
    await expect(page.locator('.cx-footer__bottom')).toBeVisible();
    await expect(page.locator('.cx-footer__version-tag')).toHaveText(/v33/);
    await expect(page.locator('.cx-footer__back-to-top')).toBeVisible();
  });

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
});
