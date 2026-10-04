import { test, expect } from '@playwright/test';

async function openDemo(page) {
  await page.goto('/demo');
  await expect(page.locator('.contextbar')).toBeVisible();
}

test.describe('GUI Bug Fixes Verification', () => {
  test('Mobile holding card expansion and layout overflow', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await openDemo(page);

    // Switch to positions (key 2 or click)
    await page.keyboard.press('2');
    await page.waitForTimeout(300);

    // Mobile holding cards should be visible
    const holdingCard = page.locator('.h-card').first();
    await expect(holdingCard).toBeVisible();

    // Click card to expand
    await holdingCard.click();
    await expect(holdingCard).toHaveClass(/h-card--exp/);

    // Context bar / page width should not horizontally overflow 375px
    const bodyWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(bodyWidth).toBeLessThanOrEqual(375);

    // Overview screen should not blow out 375px width
    await page.keyboard.press('1');
    await page.waitForTimeout(300);
    const overviewWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(overviewWidth).toBeLessThanOrEqual(375);
  });

  test('Feedback panel segment button active class', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await openDemo(page);

    // Open feedback panel
    const feedbackBtn = page.locator('.sidebar__group button:has-text("Feedback")').first();
    await feedbackBtn.click();

    const bugBtn = page.locator('button:has-text("Fehler"), button:has-text("Bug")').first();
    await expect(bugBtn).toBeVisible();
    await bugBtn.click();
    await expect(bugBtn).toHaveClass(/cx-seg__btn--on/);
  });

  test('Dividends screen masks title in privacy mode', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await openDemo(page);

    // Go to dividends
    await page.keyboard.press('5');
    await page.waitForTimeout(400);

    // Check title before privacy mode
    const firstBar = page.locator('.s-div__bar-col').first();
    const titleBefore = await firstBar.getAttribute('title');
    expect(titleBefore).not.toBeNull();
    expect(titleBefore).not.toContain('••••');

    // Toggle privacy mode (hotkey 'P')
    await page.keyboard.press('p');
    await page.waitForTimeout(200);

    const titleAfter = await firstBar.getAttribute('title');
    expect(titleAfter).toContain('••••');
  });

  test('Language switching to English and Chinese renders localized settings and shortcuts', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await openDemo(page);

    // Open settings
    const settingsBtn = page.locator('.sidebar__group button').filter({ hasText: /Einstellungen|Settings|设置/ }).first();
    await settingsBtn.click();

    // Switch to English
    const enBtn = page.locator('button:has-text("English")').first();
    await enBtn.click();
    await page.waitForTimeout(200);

    // Verify English text in settings
    await expect(page.locator('.drawer').getByRole('heading', { name: 'Language', exact: true })).toBeVisible();
    await expect(page.locator('text=Interface language.').first()).toBeVisible();

    // Switch to Chinese
    const zhBtn = page.locator('button:has-text("中文")').first();
    await zhBtn.click();
    await page.waitForTimeout(200);

    // Verify Chinese text in settings
    await expect(page.locator('.drawer').getByRole('heading', { name: '语言', exact: true })).toBeVisible();
    await expect(page.locator('text=用户界面语言。').first()).toBeVisible();
  });

  test('Buttons and segmented controls do not have text overflowing button bounds', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await openDemo(page);

    // Open settings drawer
    const moreBtn = page.locator('.mobilenav__item').filter({ hasText: /Mehr|More|更多/ }).first();
    await moreBtn.click();
    const setBtn = page.locator('.drawer button').filter({ hasText: /Einstellungen|Settings|设置/ }).first();
    await setBtn.click();
    await page.waitForTimeout(300);

    // Check all buttons in drawer
    const overflows = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('.drawer button, .drawer .cx-seg__btn'));
      return btns.filter(b => b.scrollHeight > Math.ceil(b.clientHeight) + 1 || b.scrollWidth > Math.ceil(b.clientWidth) + 1)
                 .map(b => b.innerText.trim());
    });
    expect(overflows).toEqual([]);

    // Check position filter chips
    await page.keyboard.press('Escape');
    const posTab = page.locator('.mobilenav__item').nth(1);
    await posTab.click();
    await page.waitForTimeout(300);

    const chipOverflows = await page.evaluate(() => {
      const chips = Array.from(document.querySelectorAll('.s-pos__chips button'));
      return chips.filter(b => b.scrollHeight > Math.ceil(b.clientHeight) + 1)
                  .map(b => b.innerText.trim());
    });
    expect(chipOverflows).toEqual([]);
  });
});
