const { test } = require('@playwright/test');
test('initial view', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/demo');
  await page.waitForTimeout(2500);
  await page.screenshot({ path: 'test-results/initial.png' }); // viewport only, no fullPage
});
