const { test, expect } = require('@playwright/test');

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  test(`Celex brand v1 renders on start and demo at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    // Keep this visual/brand check independent of live prices and analytics.
    const origin = new URL(test.info().project.use.baseURL).origin;
    await page.route(/.*/, route => new URL(route.request().url()).origin === origin
      ? route.continue()
      : route.abort());
    for (const route of ['/', '/demo']) {
      const response = await page.goto(route);
      expect(response.status()).toBe(200);
      await expect(page.locator('#workspace-main').first()).toBeVisible();
      if (route === '/') {
        const screenshot = page.locator('#app .sculpture__shot-img').first();
        await expect(screenshot).toBeVisible();
        await expect.poll(() => screenshot.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
      }
      const visual = await page.evaluate(async () => {
        await document.fonts.ready;
        const tokens = getComputedStyle(document.documentElement);
        return {
          background: tokens.getPropertyValue('--brand-ink').trim(),
          accent: tokens.getPropertyValue('--accent').trim().toUpperCase(),
          inter: [...document.fonts].some(font => font.family === 'Inter' && font.status === 'loaded'),
          fits: document.documentElement.scrollWidth <= innerWidth,
        };
      });
      expect(visual).toEqual({ background: '#101010', accent: '#E1FF24', inter: true, fits: true });
    }
  });
}
