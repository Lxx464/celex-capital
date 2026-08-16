const { test, expect } = require('@playwright/test');

test.describe('Celex Portfolio Tracker', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('page loads and title is present', async ({ page }) => {
    await expect(page).toHaveTitle(/portfolio/i);
  });

  test('main layout is visible', async ({ page }) => {
    // Verify the root container renders
    const body = page.locator('body');
    await expect(body).toBeVisible();
  });

  test('navigation tabs are accessible and clickable', async ({ page }) => {
    // Use accessibility tree — avoids brittle coordinate clicks
    const tabs = page.getByRole('tab');
    const count = await tabs.count();
    if (count > 0) {
      await tabs.first().click();
      await expect(tabs.first()).toBeVisible();
    }
  });

  test('no JS errors on load', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.reload();
    expect(errors).toHaveLength(0);
  });

  test('legal dialog opens from the status bar and closes with Escape', async ({ page }) => {
    const privacyBtn = page.locator('button.statusbar__btn').filter({ hasText: /Privacy Policy|Datenschutz/i });
    await expect(privacyBtn).toBeVisible();
    await privacyBtn.click();

    const dialog = page.locator('.dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('.dialog__title')).toHaveText(/Privacy Policy|Datenschutz/i);

    // Focus must land inside the dialog — the shared overlay traps it.
    await expect(page.locator('.dialog :focus')).toBeAttached();

    await page.keyboard.press('Escape');
    await page.waitForTimeout(350);
    await expect(dialog).not.toBeAttached();
  });
});

