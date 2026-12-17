const { test, expect } = require('@playwright/test');

for (const [lang, width] of [['de', 390], ['en', 320], ['zh', 375]]) {
  test(`all five preview controls fit on a phone and show the selected example: ${lang}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(lang => localStorage.setItem('app_settings_v2', JSON.stringify({ lang })), lang);
    await page.goto('/');
    const preview = page.locator('#app .anatomy');
    const picks = preview.locator('.anatomy__pick');
    const list = preview.locator('.anatomy__list');
    await list.scrollIntoViewIfNeeded();
    await expect(picks).toHaveCount(5);
    expect(await list.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    for (const pick of await picks.all()) {
      const box = await pick.boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      expect(box.height).toBeGreaterThanOrEqual(44);
      await expect(pick).toHaveAccessibleName(/\S/);
    }

    await picks.nth(3).click();
    await expect(preview.locator('.anatomy__part:visible')).toHaveCount(1);
    const chart = preview.locator('.anatomy__part--dividends');
    await expect(chart).toBeVisible();
    expect(await chart.evaluate(el => el.getBoundingClientRect().top -
      document.querySelector('.anatomy__list').getBoundingClientRect().bottom)).toBeLessThan(80);
    expect(await chart.evaluate(el => getComputedStyle(el).animationName)).toBe('none');

    await page.keyboard.press('End');
    await expect(picks.last()).toBeFocused();
    await expect(picks.last()).toHaveAttribute('aria-pressed', 'true');
    await expect(preview.locator('.anatomy__window')).toHaveClass(/privacy-on/);
    await expect(preview.locator('.anatomy__crumb')).toHaveText(await picks.last().locator('.anatomy__short').innerText());
    await page.keyboard.press('Home');
    await expect(picks.first()).toBeFocused();
    await expect(preview.locator('.anatomy__part--overview')).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('port_v2'))).toBeNull();
  });
}

test('wide preview retains the complete dashboard and clickable sections', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  const preview = page.locator('#app .anatomy');
  await preview.scrollIntoViewIfNeeded();
  await expect(preview.locator('.anatomy__part:visible')).toHaveCount(4);
  await preview.locator('.anatomy__part--allocation').click();
  await expect(preview.locator('.anatomy__pick').nth(2)).toHaveAttribute('aria-pressed', 'true');
});
