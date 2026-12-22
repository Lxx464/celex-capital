import { test, expect } from '@playwright/test';

const holding = { name: 'Example ETF', isin: 'XX0000000001', qty: 10, price: 120, value: 1200, buyCost: 1000, gainEur: 200, gainPct: 20, type: 'ETF' };
const date = days => new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
const personal = () => ({ snapshots: [{ id: 'first', date: date(30), value: 1000, source: 'manual', holdings: [] }, { id: 'last', date: date(0), value: 1200, source: 'manual', holdings: [] }], events: [], flowsConfirmed: false });
async function seed(page, journal = personal()) {
  await page.route('**/yf*/**', route => route.fulfill({ status: 503, body: '{}' }));
  await page.addInitScript(({ holding, journal }) => {
    localStorage.setItem('port_v2', JSON.stringify([holding]));
    localStorage.setItem('isin_' + holding.isin, 'TEST');
    localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', refreshInterval: 0, showTicker: false }));
    if (journal && !localStorage.getItem('celex_journal_v1')) localStorage.setItem('celex_journal_v1', JSON.stringify(journal));
  }, { holding, journal });
}
const metric = (page, label) => page.locator('.journal-metrics__item').filter({ hasText: label }).locator('[data-private]');
const parseAmount = text => Number(text.replace(/[^\d,-]/g, '').replace(',', '.'));

test('recorded history separates deposits and actual dividends; confirmation gates return', async ({ page }) => {
  await seed(page);
  await page.goto('/verlauf');
  await expect(page.getByRole('button', { name: 'Recorded portfolio states', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.chart-pct')).toContainText('Value change');
  await expect(metric(page, 'Estimated return')).toHaveText('—');
  await page.getByText('Add portfolio values and cash flows manually', { exact: true }).click();
  const form = page.locator('.journal-form').nth(1);
  await form.getByLabel('Date (UTC)').fill(date(15));
  await form.getByLabel('Amount (EUR)').fill('100');
  await form.getByRole('button', { name: 'Save cash flow' }).click();
  await expect(metric(page, 'Net contributions')).toContainText('100');
  await expect(metric(page, 'Value change excluding')).toContainText('100');
  await form.getByLabel('Type', { exact: true }).selectOption('dividend');
  await form.getByLabel('Amount (EUR)').fill('20');
  await form.getByRole('button', { name: 'Save cash flow' }).click();
  await expect(metric(page, 'Recorded dividends')).toContainText('20');
  await expect(metric(page, 'Total gain')).toContainText('120');
  const confirm = page.getByRole('switch', { name: 'Cash flows for this period are complete' });
  await confirm.focus(); await confirm.press('Space');
  await expect(confirm).toBeChecked();
  await expect(metric(page, 'Estimated return')).not.toHaveText('—');
  await page.reload();
  await expect(metric(page, 'Estimated return')).not.toHaveText('—');
});

test('known snapshots replace one date and survive reload without invented earlier states', async ({ page }) => {
  await seed(page, null);
  await page.goto('/verlauf');
  await expect(page.locator('.chart-empty')).toContainText('No past prices');
  await page.getByText('Add portfolio values and cash flows manually', { exact: true }).click();
  const form = page.locator('.journal-form').first();
  await form.getByLabel('Date (UTC)').fill(date(30));
  await form.getByLabel('Portfolio value (EUR)').fill('1000');
  await form.getByRole('button', { name: 'Save portfolio state' }).click();
  await expect(page.locator('.chart-svg')).toBeVisible();
  await expect(metric(page, 'Value change excluding')).toContainText('200');
  await page.reload();
  const journal = await page.evaluate(() => JSON.parse(localStorage.getItem('celex_journal_v1')));
  expect(journal.snapshots).toHaveLength(2);
  expect(journal.snapshots[0].value).toBe(1000);
  expect(journal.snapshots[1].holdings[0].qty).toBe(10);
});

test('reopening an old CSV does not create a fictitious new daily valuation', async ({ page }) => {
  const old = { snapshots: [{ id: 'old-csv', date: date(30), value: 1200, source: 'csv', holdings: [holding] }], events: [], flowsConfirmed: false };
  await seed(page, old);
  await page.goto('/verlauf');
  await expect(page.locator('.chart-empty')).toBeVisible();
  const journal = await page.evaluate(() => JSON.parse(localStorage.getItem('celex_journal_v1')));
  expect(journal.snapshots).toHaveLength(1);
  expect(journal.snapshots[0].date).toBe(date(30));
});

test('complete successful holding quotes create an observed state, not a reconstruction', async ({ page }) => {
  const old = { snapshots: [{ id: 'old-csv', date: date(30), value: 1200, source: 'csv', holdings: [holding] }], events: [], flowsConfirmed: false };
  await seed(page, old);
  await page.route('**/yf2/**', route => {
    const symbol = decodeURIComponent(new URL(route.request().url()).pathname.split('/').pop());
    if (symbol === 'TEST') return route.fulfill({ json: { chart: { result: [{ meta: { symbol, currency: 'EUR', regularMarketPrice: 130, chartPreviousClose: 120 } }] } } });
    return route.fulfill({ status: 503, body: '{}' });
  });
  await page.goto('/verlauf');
  await expect(page.locator('.chart-svg')).toBeVisible();
  const journal = await page.evaluate(() => JSON.parse(localStorage.getItem('celex_journal_v1')));
  expect(journal.snapshots).toHaveLength(2);
  expect(journal.snapshots[1].source).toBe('quotes');
  expect(journal.snapshots[1].value).toBe(1300);
  expect(journal.flowsConfirmed).toBe(false);
});

test('journal backup exports EUR data and invalid imports do not mutate it', async ({ page }) => {
  await seed(page);
  await page.goto('/verlauf');
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export journal', exact: true }).click();
  const download = await downloaded;
  expect(download.suggestedFilename()).toMatch(/^celex-journal-.*\.json$/);
  const before = await page.evaluate(() => localStorage.getItem('celex_journal_v1'));
  await page.getByLabel('Import journal', { exact: true }).setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ version: 1, currency: 'USD', snapshots: [], events: [] })) });
  await expect(page.getByRole('status').filter({ hasText: 'Journal import failed' })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('celex_journal_v1'))).toBe(before);
});
test('record-limit imports are rejected without deleting existing financial history', async ({ page }) => {
  await seed(page);
  await page.goto('/verlauf');
  const before = await page.evaluate(() => localStorage.getItem('celex_journal_v1'));
  const events = Array.from({ length: 5001 }, (_, i) => ({ id: 'overflow-' + i, date: date(15), type: 'deposit', amount: 1 }));
  await page.getByLabel('Import journal', { exact: true }).setInputFiles({ name: 'too-many.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ version: 1, currency: 'EUR', snapshots: [], events })) });
  await expect(page.getByRole('status').filter({ hasText: 'The limit of 5,000' })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('celex_journal_v1'))).toBe(before);
});

test('valid backup merges records and demo edits cannot modify the personal journal', async ({ page }) => {
  await seed(page);
  await page.goto('/verlauf');
  await page.getByLabel('Import journal', { exact: true }).setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ version: 1, currency: 'EUR', snapshots: [], events: [{ id: 'imported', date: date(15), type: 'deposit', amount: 100 }] })) });
  await expect(metric(page, 'Net contributions')).toContainText('100');
  const before = await page.evaluate(() => localStorage.getItem('celex_journal_v1'));
  await page.goto('/demo/verlauf');
  await page.getByText('Add portfolio values and cash flows manually', { exact: true }).click();
  const form = page.locator('.journal-form').nth(1);
  await form.getByLabel('Amount (EUR)').fill('999');
  await form.getByRole('button', { name: 'Save cash flow' }).click();
  expect(await page.evaluate(() => localStorage.getItem('celex_journal_v1'))).toBe(before);
});

test('per-position quote badges report CSV and fetched market timestamps', async ({ page }) => {
  await seed(page);
  await page.goto('/positionen');
  await expect(page.locator('.s-pos__table .quote-badge--csv')).toContainText('CSV snapshot');
  await page.route('**/yf2/**', route => {
    const symbol = decodeURIComponent(new URL(route.request().url()).pathname.split('/').pop());
    if (symbol === 'TEST') return route.fulfill({ json: { chart: { result: [{ meta: { symbol, currency: 'EUR', regularMarketPrice: 130, chartPreviousClose: 120, regularMarketTime: Math.floor(Date.now() / 1000) } }] } } });
    return route.fulfill({ status: 503, body: '{}' });
  });
  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect(page.locator('.s-pos__table .quote-badge--fresh')).toContainText('Recently fetched');
  await expect(page.locator('.quote-badge--fresh')).toHaveAttribute('title', /Market time/);
});

test('fresh quote labels expire when polling is disabled', async ({ page }) => {
  await seed(page);
  await page.clock.install();
  await page.route('**/yf2/**', route => {
    const symbol = decodeURIComponent(new URL(route.request().url()).pathname.split('/').pop());
    if (symbol === 'TEST') return route.fulfill({ json: { chart: { result: [{ meta: { symbol, currency: 'EUR', regularMarketPrice: 130, chartPreviousClose: 120 } }] } } });
    return route.fulfill({ status: 503, body: '{}' });
  });
  await page.goto('/positionen');
  await expect(page.locator('.s-pos__table .quote-badge--fresh')).toBeVisible();
  await expect(page.locator('.data-basis')).toContainText('Recently fetched: 1');
  await page.clock.fastForward(181000);
  await expect(page.locator('.s-pos__table .quote-badge--cached')).toBeVisible();
  await expect(page.locator('.data-basis')).toContainText('Saved quotes: 1');
});
test('foreign quotes without conversion data preserve the CSV valuation', async ({ page }) => {
  await seed(page, null);
  await page.route('**/yf2/**', route => {
    const symbol = decodeURIComponent(new URL(route.request().url()).pathname.split('/').pop());
    if (symbol === 'TEST') return route.fulfill({ json: { chart: { result: [{ meta: { symbol, currency: 'USD', regularMarketPrice: 120, chartPreviousClose: 120 } }] } } });
    return route.fulfill({ status: 503, body: '{}' });
  });
  await page.goto('/positionen');
  await expect(page.locator('.statusbar')).toContainText('Offline');
  await expect(page.locator('.s-pos__table .quote-badge--csv')).toBeVisible();
  const journal = await page.evaluate(() => JSON.parse(localStorage.getItem('celex_journal_v1')));
  expect(journal.snapshots[0].source).toBe('csv');
  expect(journal.snapshots[0].value).toBe(1200);
});
test('foreign quotes with valid conversion data create the correct EUR state', async ({ page }) => {
  await seed(page, null);
  await page.route('**/yf2/**', route => {
    const symbol = decodeURIComponent(new URL(route.request().url()).pathname.split('/').pop());
    if (symbol === 'TEST' || symbol === 'EURUSD=X') return route.fulfill({ json: { chart: { result: [{ meta: { symbol, currency: 'USD', regularMarketPrice: symbol === 'TEST' ? 120 : 1.2, chartPreviousClose: 120 } }] } } });
    return route.fulfill({ status: 503, body: '{}' });
  });
  await page.goto('/positionen');
  await expect(page.locator('.s-pos__table .quote-badge--fresh')).toBeVisible();
  await expect.poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem('celex_journal_v1')).snapshots[0].value)).toBe(1000);
});

test('scenarios compare outcomes and save fees, inflation and monthly assumptions', async ({ page }) => {
  await page.goto('/en/demo/simulation');
  const middle = page.locator('.s-scenarios tbody tr').filter({ has: page.getByRole('button', { name: 'Middle', exact: true }) });
  const nominalBefore = parseAmount(await middle.locator('td').nth(2).textContent());
  await page.locator('.workspace-toggle').filter({ hasText: 'Include annual fees' }).locator('.switch__content').click();
  await expect(page.getByRole('switch', { name: 'Include annual fees', exact: true })).toBeChecked();
  await expect.poll(async () => parseAmount(await middle.locator('td').nth(2).textContent())).toBeLessThan(nominalBefore);
  const inflation = page.getByRole('switch', { name: 'Include inflation / show today’s purchasing power', exact: true });
  await inflation.focus(); await inflation.press('Space');
  await expect(inflation).toBeChecked();
  const nominal = parseAmount(await middle.locator('td').nth(2).textContent());
  expect(parseAmount(await middle.locator('td').nth(3).textContent())).toBeLessThan(nominal);
  await page.getByRole('spinbutton', { name: 'Monthly Contribution (EUR)', exact: true }).fill('750');
  await page.getByRole('button', { name: 'Conservative', exact: true }).click();
  await page.reload();
  await expect(page.getByRole('spinbutton', { name: 'Monthly Contribution (EUR)', exact: true })).toHaveValue('750');
  await expect(page.getByRole('button', { name: 'Conservative', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('target allocation rejects invalid totals and remembers a valid plan', async ({ page }) => {
  await page.goto('/en/demo/allokation');
  const inputs = page.locator('.targets-form input');
  await inputs.nth(0).fill('90');
  await expect(page.getByRole('button', { name: 'Save target', exact: true })).toBeDisabled();
  await inputs.nth(0).fill('100'); await inputs.nth(1).fill('0'); await inputs.nth(2).fill('0');
  await page.getByRole('button', { name: 'Save target', exact: true }).click();
  await expect(page.locator('.s-targets tbody tr')).toHaveCount(3);
  await page.reload();
  await expect(inputs.nth(0)).toHaveValue('100');
  await expect(page.locator('.s-targets')).toContainText('Custom target');
  await page.getByRole('button', { name: 'Remove target', exact: true }).click();
  await expect(page.locator('.s-targets tbody')).toHaveCount(0);
});

test('periods, position searches and footer expansion are remembered', async ({ page }) => {
  await page.goto('/en/demo/positionen');
  await page.locator('.s-pos input[type="search"]').fill('Apple');
  await page.goto('/en/demo/verlauf');
  await page.getByRole('button', { name: '1Y', exact: true }).click();
  await page.locator('.cx-footer__resources > summary').click();
  // <details> fires `toggle` asynchronously; wait until Footer has persisted it before reloading.
  await page.waitForFunction(() => Object.keys(localStorage).some(k => k.endsWith('demo:footer.resources') && localStorage.getItem(k) === 'true'));
  await page.reload();
  await expect(page.getByRole('button', { name: '1Y', exact: true })).toHaveClass(/chart-pill--on/);
  await expect(page.locator('.cx-footer__resources')).toHaveAttribute('open', '');
  await page.goto('/en/demo/positionen');
  await expect(page.locator('.s-pos input[type="search"]')).toHaveValue('Apple');
});

test('personal root restores the last screen but demo preferences stay isolated', async ({ page }) => {
  await seed(page);
  await page.goto('/simulation');
  await page.getByRole('spinbutton', { name: 'Monthly Contribution (EUR)', exact: true }).fill('800');
  await page.goto('/');
  await expect(page).toHaveURL(/\/simulation$/);
  await expect(page.getByRole('spinbutton', { name: 'Monthly Contribution (EUR)', exact: true })).toHaveValue('800');
  await page.goto('/demo/simulation');
  await expect(page.getByRole('spinbutton', { name: 'Monthly Contribution (EUR)', exact: true })).toHaveValue('500');
});

for (const lang of ['de', 'en', 'zh']) {
  test(`new financial tools are localized and fit mobile: ${lang}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(lang => localStorage.setItem('app_settings_v2', JSON.stringify({ lang })), lang);
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    for (const route of ['verlauf', 'allokation', 'simulation']) {
      await page.goto('/demo/' + route);
      await expect(page.locator('.contextbar')).toBeVisible();
      await expect(page.locator('.app-shell__inner')).not.toContainText(/journal_title|scenario_title|targets_title/);
      if (route === 'simulation') {
        await expect(page.locator('.scenario-cards')).toBeVisible();
        await expect(page.locator('.scenario-card')).toHaveCount(3);
        const conservative = page.locator('.scenario-card').first().getByRole('button');
        await conservative.focus(); await conservative.press('Enter');
        await expect(conservative).toHaveAttribute('aria-pressed', 'true');
        await expect(page.locator('.scenario-card').first().locator('[data-private]')).toHaveCount(3);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    }
    expect(errors).toEqual([]);
  });
}
