import { test, expect } from '@playwright/test';
import { USABILITY_TRANSLATIONS } from '../src/data/usabilityTranslations.js';

const routes = ['/demo', '/demo/positionen', '/demo/verlauf', '/demo/allokation', '/demo/dividenden', '/demo/simulation', '/demo/news'];
const searchLabels = { de: 'Globale Suche', en: 'Global search', zh: '全局搜索' };
for (const lang of ['de', 'en', 'zh']) {
  test(`all screens offer clear guidance and mobile search (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(lang => localStorage.setItem('app_settings_v2', JSON.stringify({ lang, refreshInterval: 0, showTicker: false })), lang);
    for (const route of routes) {
      await page.goto(route);
      await expect(page.locator('header.screen-intro')).toBeVisible();
      const intro = page.locator('section.screen-intro');           // on phones the explanation sits below the content
      await expect(page.getByRole('main').locator('h1')).toHaveCount(1);
      await expect(intro.locator(':scope > p')).not.toBeEmpty();
      await expect(page.locator('.accounts-panel')).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Undo', exact: true })).toHaveCount(0);
      await expect(intro.locator('dl')).not.toBeVisible();
      await intro.getByText(USABILITY_TRANSLATIONS[lang].ux_help, { exact: true }).click();
      await expect(intro.locator('dl')).toContainText(USABILITY_TRANSLATIONS[lang].ux_missing_help);
      expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1)).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      const bar = page.locator('.contextbar');
      expect(await bar.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
      await page.locator('.mobilenav').getByRole('button', { name: searchLabels[lang], exact: true }).click();
      await expect(page.getByRole('dialog', { name: searchLabels[lang], exact: true })).toBeVisible();
      await page.keyboard.press('Escape');
    }
  });
}
const holding = { name: 'Example', isin: 'A', qty: 10, price: 10, value: 100, buyCost: 80, type: 'Stock' };
async function seed(page) {
  await page.route('**/yf*/**', r => r.fulfill({ status: 503, body: '{}' }));
  await page.addInitScript(holding => {
    localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', refreshInterval: 0, showTicker: false }));
    localStorage.setItem('port_v2', JSON.stringify([holding]));
  }, holding);
}
test('deleting data requires confirmation and cancel leaves the portfolio intact', async ({ page }) => {
  await seed(page); await page.goto('/');
  await page.getByRole('button', { name: 'Settings', exact: true }).first().click();
  const drawer = page.getByRole('dialog', { name: 'Settings', exact: true });
  await drawer.locator('.settings-maintenance > summary').click();
  await drawer.getByRole('button', { name: 'Delete Data', exact: true }).click();
  await expect(drawer.getByRole('heading', { name: 'Delete all personal data?', exact: true })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('port_v2')))).toEqual([holding]);
  await drawer.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(drawer.getByRole('heading', { name: 'Delete all personal data?', exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('port_v2')))).toEqual([holding]);
  await drawer.getByRole('button', { name: 'Delete Data', exact: true }).click();
  await drawer.getByRole('button', { name: 'Yes, delete all personal data', exact: true }).click();
  await expect(page.locator('.s-import')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('port_v2'))).toBeNull();
});
test('settings distinguish CSV export from complete backup and open the backup view directly', async ({ page }) => {
  await seed(page); await page.goto('/');
  await page.getByRole('button', { name: 'Settings', exact: true }).first().click();
  const drawer = page.getByRole('dialog', { name: 'Settings', exact: true });
  await expect(drawer).toContainText('Holdings only, not transactions, savings goals or settings');
  await drawer.getByRole('button', { name: 'Open complete backup', exact: true }).click();
  await expect(drawer).not.toBeVisible();
  await expect(page.getByRole('tab', { name: 'Report & backup', exact: true })).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#backup-panel')).toBeVisible();
  await expect(page.locator('.screen-intro')).toContainText(USABILITY_TRANSLATIONS.en.ux_history_backup);
});
