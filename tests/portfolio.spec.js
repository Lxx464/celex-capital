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

  test('legal modals open and close successfully with animations', async ({ page }) => {
    const privacyBtn = page.locator('button.pg-footer-new__link').filter({ hasText: /Privacy Policy|Datenschutz/i });
    await expect(privacyBtn).toBeVisible();
    await privacyBtn.click();

    // Verify modal overlay is mounted and has the open class
    const modalOverlay = page.locator('.legal-modal-overlay');
    await expect(modalOverlay).toBeVisible();
    await expect(modalOverlay).toHaveClass(/legal-modal-overlay--open/);

    // Verify modal content is rendered
    const modalTitle = page.locator('.legal-title');
    await expect(modalTitle).toBeVisible();
    await expect(modalTitle).toHaveText(/Privacy Policy|Datenschutz/i);

    // Close the modal
    const closeBtn = page.locator('button.legal-modal-close');
    await expect(closeBtn).toBeVisible();
    await closeBtn.click();

    // Verify the --open class is immediately removed (exit animation starts)
    await expect(modalOverlay).not.toHaveClass(/legal-modal-overlay--open/);

    // Wait 350ms to ensure the exit animation completes and the modal unmounts from the DOM
    await page.waitForTimeout(350);
    await expect(modalOverlay).not.toBeAttached();
  });
});

