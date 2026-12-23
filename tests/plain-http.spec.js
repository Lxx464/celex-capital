import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

// Self-hosted Celex opened as http://<address in the home network>. Browsers
// call such a page an insecure context and leave out crypto.randomUUID,
// navigator.clipboard and service workers. localhost counts as secure, so the
// other tests would not notice; these load the build under another host name.
const LAN = 'http://celex.test';
const CSP = readFileSync('deploy/security-headers.conf', 'utf8').match(/Content-Security-Policy "([^"]+)"/)[1];
const holding = { name: 'Example stock', isin: 'US0378331005', symbol: 'AAPL', qty: 10, price: 10, value: 100, buyCost: 80, gainEur: 20, gainPct: 25, type: 'Stock' };

const stored = (page, key) => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);

let errors;
test.beforeEach(async ({ page, baseURL }) => {
  errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(`${LAN}/**`, async route => {
    const url = route.request().url();
    if (/\/yf[12]\//.test(url)) return route.fulfill({ status: 503, body: '{}' });
    try {
      const response = await route.fetch({ url: url.replace(LAN, baseURL) });
      await route.fulfill({ status: response.status(), body: await response.body(), headers: { ...response.headers(), 'content-security-policy': CSP } });
    } catch (error) {
      // A navigation cancels requests that are still running.
      if (!page.isClosed() && !/disposed|has been closed/.test(error.message)) throw error;
    }
  });
  await page.addInitScript(holding => {
    if (localStorage.getItem('app_settings_v2')) return;
    localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', refreshInterval: 0, showTicker: false }));
    localStorage.setItem('port_v2', JSON.stringify([holding]));
  }, holding);
});

async function open(page, path) {
  await page.goto(LAN + path);
  await expect(page.getByRole('main')).toBeVisible();
  expect(await page.evaluate(() => [window.isSecureContext, typeof crypto.randomUUID, typeof navigator.clipboard])).toEqual([false, 'undefined', 'undefined']);
}
test.afterEach(() => expect(errors).toEqual([]));

test('plain http: a second portfolio can be created', async ({ page }) => {
  await open(page, '/verlauf');
  await page.getByText('Portfolios & combined overview', { exact: true }).click();
  await page.getByLabel('Portfolio name', { exact: true }).fill('Second broker');
  await page.getByRole('button', { name: 'Create portfolio' }).click();
  await expect(page.getByLabel('Active portfolio')).not.toHaveValue('default');
  expect((await stored(page, 'celex_accounts_v1')).accounts.map(a => a.name)).toContain('Second broker');
});

test('plain http: journal values and cash flows are saved', async ({ page }) => {
  await open(page, '/verlauf');
  await page.getByText('Add portfolio values and cash flows manually', { exact: true }).click();
  const [values, flows] = [page.locator('.journal-form').first(), page.locator('.journal-form').nth(1)];
  await values.getByLabel('Date (UTC)').fill('2026-01-02');
  await values.getByLabel(/EUR/).first().fill('1000');
  await values.locator('button[type="submit"]').click();
  await expect.poll(async () => (await stored(page, 'celex_journal_v1'))?.snapshots.some(s => s.value === 1000)).toBe(true);
  for (const amount of ['100', '200']) {
    await flows.getByLabel('Date (UTC)').fill('2026-01-03');
    await flows.getByLabel('Amount (EUR)').fill(amount);
    await flows.getByRole('button', { name: 'Save cash flow' }).click();
  }
  await expect.poll(async () => new Set((await stored(page, 'celex_journal_v1')).events.map(e => e.id)).size).toBe(2);
});

test('plain http: savings goals and savings plans are saved', async ({ page }) => {
  await open(page, '/verlauf');
  await page.getByRole('tab', { name: 'Planning', exact: true }).click();
  await page.getByText('Add savings goal', { exact: true }).click();
  await page.getByLabel('Goal name', { exact: true }).fill('Reserve');
  await page.getByLabel('Target amount (EUR)', { exact: true }).fill('1200');
  await page.getByLabel('Target date', { exact: true }).fill('2099-10-04');
  await page.getByRole('button', { name: 'Save goal' }).click();
  await expect(page.getByRole('heading', { name: 'Reserve', exact: true })).toBeVisible();

  await page.getByText('Manage savings plans', { exact: true }).click();
  await page.getByLabel('Plan name', { exact: true }).fill('Monthly investment');
  const panel = page.getByRole('heading', { name: 'Savings plan calendar' }).locator('../..');
  await panel.getByLabel('Amount (EUR)', { exact: true }).fill('60');
  await page.getByRole('button', { name: 'Save plan' }).click();
  await expect.poll(() => stored(page, 'celex_workspace_v1:personal:savings.plans')).toHaveLength(1);
});

test('plain http: copying text works on the page and inside a panel', async ({ page }) => {
  await open(page, '/positionen');
  await page.locator('.s-pos__copy').first().click();
  await expect(page.locator('.s-pos__copy .lucide-check').first()).toBeVisible();
  const search = page.getByRole('main').getByRole('searchbox').first();
  await search.click();
  await page.keyboard.press('Control+v');
  await expect(search).toHaveValue('AAPL');

  // An open panel keeps the focus inside; the copy must work regardless.
  await page.goto(LAN + '/');
  await page.getByRole('button', { name: /guide/i }).first().click();
  const panel = page.getByRole('dialog', { name: 'Export Guide' });
  await panel.locator('.guide-broker__head').first().click();
  await panel.getByRole('button', { name: 'Copy template' }).click();
  await expect(panel.getByRole('button', { name: 'Copied' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await page.goto(LAN + '/positionen');
  await search.click();
  await page.keyboard.press('Control+v');
  await expect(search).toHaveValue(/ISIN/);
});

test('plain http: the share picture offers saving, not a copy button that does nothing', async ({ page }) => {
  await open(page, '/positionen');
  await page.locator('.s-pos__share').first().click();
  const dialog = page.getByRole('dialog', { name: 'Share as image' });
  await expect(dialog.getByRole('button', { name: 'Copy image' })).toHaveCount(0);
  const download = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Save PNG' }).click();
  expect((await download).suggestedFilename()).toMatch(/\.png$/);
});
