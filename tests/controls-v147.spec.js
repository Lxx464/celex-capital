import { test, expect } from '@playwright/test';

/** Number of text lines a button label takes, ignoring its icon. */
const labelLines = button => button.evaluate(el => {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const tops = new Set();
  while (walker.nextNode()) {
    const range = document.createRange();
    range.selectNodeContents(walker.currentNode);
    for (const rect of range.getClientRects()) if (rect.width) tops.add(Math.round(rect.top));
  }
  return tops.size;
});

test('scenario names in the simulation table are never split inside a word', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 900 });
  await page.goto('/demo/simulation');
  const names = page.locator('.cx-table').getByRole('button', { name: /^(Konservativ|Mittel|Optimistisch)$/ });
  await expect(names).toHaveCount(3);
  for (const name of await names.all()) expect(await labelLines(name)).toBe(1);
});

for (const width of [320, 390, 768, 1280]) {
  test(`the demo portfolio switch has 8px corners and 44px targets at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/demo');
    const nav = page.locator('.demo-depots');
    await expect(nav).toHaveCSS('border-radius', '8px');
    for (const link of await nav.getByRole('link').all()) {
      expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
}
