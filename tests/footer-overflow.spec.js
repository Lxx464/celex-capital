import { test, expect } from '@playwright/test';

for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
  test(`hidden file inputs do not create empty space below the footer (${viewport.width}px)`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.route('**/yf*/**', route => route.fulfill({ status: 503, body: '{}' }));
    await page.goto('/en');
    // The static boot copy (public/boot.js) carries its own .app-shell__scroll
    // until the app has mounted and faded it out.
    await expect(page.locator('#cx-boot')).toHaveCount(0);
    // The restore panel is collapsed for new visitors; the overflow case needs it open.
    await page.locator('.landing-restore').evaluate(el => { el.open = true; });
    const backup = page.getByLabel('Import complete backup', { exact: true });
    await expect(backup).toBeAttached();
    await expect(backup).toHaveAttribute('tabindex', '-1');
    await expect(backup).toHaveAttribute('aria-hidden', 'true');
    const assertBounds = async () => {
      expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(viewport.height + 1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width + 1);
    };
    // Reproduce the hidden input's static position below the visible viewport.
    expect(await backup.evaluate(el => el.getBoundingClientRect().top)).toBeGreaterThan(viewport.height);
    await assertBounds();
    const scroller = page.locator('.app-shell__scroll');
    await scroller.evaluate(el => { el.scrollTop = el.scrollHeight; });
    await expect.poll(async () => scroller.evaluate(el => {
      const footer = el.querySelector('.cx-footer');
      return Math.abs(footer.getBoundingClientRect().bottom - el.getBoundingClientRect().bottom);
    })).toBeLessThanOrEqual(1);
    await assertBounds();
    // Containment must not break the programmatic file-picker action.
    const chooser = page.waitForEvent('filechooser');
    await page.locator('#backup-panel button').filter({ hasText: 'Import complete backup' }).click();
    await chooser;
    await assertBounds();
  });
}
