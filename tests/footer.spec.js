import { test, expect } from '@playwright/test';

async function openDemo(page) {
  await page.goto('/demo');
  await expect(page.locator('.s-overview__hero')).toBeVisible();
  await page.locator('.cx-footer__resources > summary').click();
  await page.waitForTimeout(500);
}

test.describe('footer component', () => {
  test('renders footer with Taito and Agiloft elements', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.cx-footer')).toBeVisible();

    // Taito elements: Hero CTA
    await expect(page.locator('.cx-footer__hero-title')).toHaveText(/CSV/);
    await expect(page.locator('.cx-footer__cta-btn')).toBeVisible();
    await expect(page.locator('.cx-footer__guide-btn')).toBeVisible();

    // Agiloft elements: Trust & status badges
    await expect(page.locator('.cx-footer__trust-strip')).toBeVisible();
    await expect(page.locator('.cx-footer__trust-strip')).toContainText(/Yahoo Finance/i);
    await expect(page.locator('.cx-footer__trust-strip')).toContainText(/Browser/i);

    // 4 Columns
    const cols = page.locator('.cx-footer__col');
    await expect(cols).toHaveCount(4);

    // Agiloft watermark
    await expect(page.locator('.cx-footer__watermark')).toHaveText('CELEX STRATEGY');

    // Bottom metadata bar & version
    await expect(page.locator('.cx-footer__bottom')).toBeVisible();
    await expect(page.locator('.cx-footer__version-tag')).toHaveText(/v\d+/);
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

  test('clicking specific German broker in footer expands that broker in guide panel', async ({ page }) => {
    await openDemo(page);
    const brokerBtn = page.locator('.cx-footer__col button.cx-footer__link', { hasText: 'Trade Republic' });
    await brokerBtn.scrollIntoViewIfNeeded();
    await brokerBtn.click();
    await expect(page.locator('#guide-broker-tr')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('#guide-broker-tr[data-state="open"]')).toBeVisible();
    await expect(page.locator('#guide-broker-tr .guide-format')).toBeVisible();
  });

  test('clicking US broker in footer switches tab and expands broker in guide panel', async ({ page }) => {
    await openDemo(page);
    const brokerBtn = page.locator('.cx-footer__col button.cx-footer__link', { hasText: 'Interactive Brokers' });
    await brokerBtn.scrollIntoViewIfNeeded();
    await brokerBtn.click();
    await expect(page.locator('#guide-broker-ibkr')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('#guide-broker-ibkr[data-state="open"]')).toBeVisible();
    await expect(page.locator('#guide-broker-ibkr .guide-format')).toBeVisible();
  });

  test('broker guide steps and notes are shown in Chinese', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'zh' })));
    await openDemo(page);
    const brokerBtn = page.locator('.cx-footer__col button.cx-footer__link', { hasText: 'Trade Republic' });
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
