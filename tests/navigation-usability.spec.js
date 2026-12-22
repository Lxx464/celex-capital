import { test, expect } from '@playwright/test';
import { NAVIGATION_TRANSLATIONS } from '../src/data/navigationTranslations.js';

for (const lang of ['de', 'en', 'zh']) {
  test(`mobile main actions and grouped settings remain usable (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(lang => localStorage.setItem('app_settings_v2', JSON.stringify({ lang, showTicker: false })), lang);
    for (const route of ['', '/positionen', '/verlauf', '/allokation', '/dividenden', '/simulation', '/news']) {
      await page.goto('/demo' + route);
      const action = page.locator('.screen-intro__action');
      await expect(action).toHaveCount(1);
      await expect(action).toBeVisible();
      expect((await action.boundingBox()).height).toBeGreaterThanOrEqual(44);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    }
    await page.locator('.mobilenav__item').last().click();
    await page.locator('.drawer').getByRole('button', { name: { de: 'Einstellungen', en: 'Settings', zh: '设置' }[lang], exact: true }).click();
    const drawer = page.locator('.drawer');
    await expect(drawer.locator('.settings-advanced')).not.toHaveAttribute('open', '');
    await expect(drawer.locator('.settings-maintenance')).not.toHaveAttribute('open', '');
    await drawer.getByRole('button', { name: 'USD $', exact: true }).click();
    await expect(drawer.getByRole('button', { name: 'USD $', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await drawer.getByText(NAVIGATION_TRANSLATIONS[lang].settings_advanced, { exact: true }).click();
    await drawer.getByRole('button', { name: '60s', exact: true }).click();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('app_settings_v2')).refreshInterval)).toBe(60);
    for (const button of await drawer.getByRole('button').all()) {
      if (!(await button.isVisible())) continue;
      const bounds = await button.boundingBox();
      expect(bounds.height).toBeGreaterThanOrEqual(44);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(391);
    }
  });
}

test('primary actions open the relevant tools and empty position filters can be reset', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', showTicker: false })));
  await page.goto('/demo');
  await page.locator('.screen-intro__action').click();
  await expect(page).toHaveURL(/\/positionen$/);
  await page.locator('.s-pos input[type=search]').fill('no-match-example');
  await page.getByRole('button', { name: 'Reset filters', exact: true }).click();
  await expect(page.locator('.s-pos tbody tr').first()).toBeVisible();
  await page.locator('.screen-intro__action').click();
  await expect(page.getByRole('dialog', { name: 'Add positions' }).locator('input[type=file]')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await page.goto('/demo/allokation');
  await page.locator('.screen-intro__action').click();
  await expect(page.locator('.targets-form input').first()).toBeFocused();
  await page.goto('/demo/simulation');
  await page.locator('.screen-intro__action').click();
  await expect(page.locator('#simulation-controls input').first()).toBeFocused();
  await page.goto('/demo/verlauf');
  await page.locator('.screen-intro__action').click();
  await expect(page.locator('#journal-entry-tools')).toHaveAttribute('open', '');
  await page.getByRole('tab', { name: 'Planning', exact: true }).click();
  await page.locator('.screen-intro__action').click();
  await expect(page.locator('#goal-form input').first()).toBeFocused();
  await page.getByRole('tab', { name: 'Report & backup', exact: true }).click();
  const download = page.waitForEvent('download');
  await page.locator('.screen-intro__action').click();
  expect((await download).suggestedFilename()).toContain('celex-complete');
});

test('empty transactions explain missing imports and mobile tables support keyboard scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/yf*/**', r => r.fulfill({ status: 503, body: '{}' }));
  await page.addInitScript(() => {
    localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', refreshInterval: 0, showTicker: false }));
    localStorage.setItem('port_v2', JSON.stringify([{ name: 'Test', isin: 'A', qty: 1, price: 10, value: 10, buyCost: 8, type: 'Stock' }]));
  });
  await page.goto('/verlauf');
  await page.getByRole('tab', { name: 'Transactions', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'No transactions recorded yet' })).toBeVisible();
  await expect(page.locator('#transactions-panel')).toContainText('A holdings import does not add transactions');
  const chooser = page.waitForEvent('filechooser');
  await page.locator('.screen-intro__action').click();
  await (await chooser).setFiles({ name: 'transactions.csv', mimeType: 'text/csv', buffer: Buffer.from('id,date,type,isin,quantity,amount,fee,currency\ntest-entry,2026-01-02,buy,US0378331005,2,200,1,EUR') });
  await page.getByRole('button', { name: 'Confirm import', exact: true }).click();
  await page.getByText('Review entries', { exact: false }).click();
  const table = page.getByRole('region', { name: 'Transaction table, scrollable horizontally' });
  await expect(table).toBeVisible();
  await table.focus();
  await table.press('ArrowRight');
  await expect.poll(() => table.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
  await expect(page.locator('.table-scroll-hint')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});
