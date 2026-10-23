import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

// Runs the app under the production Content-Security-Policy from
// deploy/security-headers.conf and fails on any violation.
const conf = readFileSync('deploy/security-headers.conf', 'utf8');
const CSP = conf.match(/Content-Security-Policy "([^"]+)"/)[1];

test.beforeEach(async ({ page }) => {
  await page.route('**/*', async route => {
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': CSP } });
  });
});

test('production CSP has no unsafe-inline and the app runs without violations', async ({ page }) => {
  expect(CSP).not.toContain('unsafe-inline');
  const violations = [];
  page.on('console', msg => { if (/Content Security Policy/.test(msg.text())) violations.push(msg.text()); });

  await page.goto('/');
  await expect(page.locator('.landing-preview')).toBeVisible();
  for (const path of ['/demo', '/demo/positionen', '/demo/verlauf', '/demo/allokation', '/demo/dividenden', '/demo/simulation', '/demo/news']) {
    await page.goto(path);
    await expect(page.getByRole('main')).toBeVisible();
  }
  // Overlays: guide drawer and command palette.
  await page.locator('.cx-footer__guide-btn').first().click();
  await expect(page.locator('.guide-body')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.keyboard.press('ControlOrMeta+k');
  await page.keyboard.press('Escape');
  expect(violations).toEqual([]);
});
