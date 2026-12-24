import { test, expect } from '@playwright/test';

async function openFeedback(page) {
  await page.route('**/yf*/**', route => route.fulfill({ status: 503, body: '{}' }));
  await page.addInitScript(() => {
    localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', refreshInterval: 0, showTicker: false }));
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return /webgl/.test(kind) ? null : original.call(this, kind, ...args);
    };
  });
  await page.goto('/en');
  await page.locator('.cx-footer button').filter({ hasText: /^Feedback$/ }).first().click();
  await expect(page.locator('.feedback-form')).toBeVisible();
  await page.locator('.feedback-form textarea').fill('Fictional feedback for test');
}
test('explicit submit sends only the form and does not automatically include metadata', async ({ page }) => {
  let payload;
  await page.route('**/api/feedback', async route => {
    payload = route.request().postDataJSON();
    await route.fulfill({ status: 200, json: { success: true } });
  });
  await openFeedback(page);
  await page.getByRole('button', { name: 'Submit Feedback' }).click();
  await expect(page.getByText('Your feedback was successfully submitted.')).toBeVisible();
  expect(payload).toEqual({ category: 'feature', message: 'Fictional feedback for test', email: '' });
  await expect(page.getByRole('link', { name: 'Open Mail Client' })).toHaveCount(0);
});
test('unavailable API offers a manual fallback rather than claiming success', async ({ page }) => {
  await page.route('**/api/feedback', route => route.fulfill({ status: 503, json: { error: 'unavailable' } }));
  await openFeedback(page);
  await page.getByRole('button', { name: 'Submit Feedback' }).click();
  await expect(page.getByText('Delivery not confirmed', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open Mail Client' })).toHaveAttribute('href', /^mailto:support@celexstrategy\.com/);
  await expect(page.getByRole('button', { name: 'Copy Feedback Text' })).toBeVisible();
});
