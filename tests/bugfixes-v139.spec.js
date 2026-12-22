import { test, expect } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

const row = (name, isin, extra) => ({ name, isin, wkn: '', type: 'Asset', qty: 10, buyPrice: 80, buyCost: 800, price: 100, priceDate: '', value: 1000, gainEur: 200, gainPct: 25, ...extra });
const HOLDINGS = [row('Muster World UCITS ETF USD (Acc) Thesaurierend', 'IE00B4L5Y983', { type: 'ETF', wkn: 'A0RPWH' }), row('Muster AG', 'DE0007164600', { wkn: '716460' })];

/** Opens the app offline with a stored portfolio; `routes` answers single price requests. */
async function start(page, path, { holdings = HOLDINGS, lang = 'de', storage = {}, settings = {}, chart } = {}) {
  await page.addInitScript(([rows, l, extra, more]) => {
    if (localStorage.getItem('app_settings_v2')) return;
    localStorage.setItem('app_settings_v2', JSON.stringify({ lang: l, showTicker: false, refreshInterval: 0, ...more }));
    if (rows) localStorage.setItem('port_v2', JSON.stringify(rows));
    for (const [key, value] of Object.entries(extra)) localStorage.setItem(key, value);
  }, [holdings, lang, storage, settings]);
  await page.route(/\/yf[12]\//, route => {
    const url = new URL(route.request().url());
    const json = url.pathname.includes('/chart/') && chart?.(decodeURIComponent(url.pathname.split('/chart/')[1]), url);
    return json ? route.fulfill({ json }) : route.fulfill({ status: 503, body: '{}' });
  });
  await page.goto(path);
}
const openDetails = el => { for (let d = el.closest('details'); d; d = d.parentElement.closest('details')) d.open = true; };
const stored = (page, key) => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
const openSettings = async page => {
  await page.locator('.side, .sidebar, nav').getByRole('button', { name: 'Einstellungen' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Einstellungen' });
  await expect(dialog).toBeVisible();
  await dialog.locator('details').evaluateAll(all => all.forEach(d => { d.open = true; }));
  return dialog;
};

test('restore is not offered after a first import, not even with the empty backup older versions stored', async ({ page }) => {
  await start(page, '/uebersicht', { storage: { port_snapshot_backup: 'null', port_snapshot_stamp: '' } });
  const dialog = await openSettings(page);
  await expect(dialog.getByRole('button', { name: 'Wiederherstellen', exact: true })).toHaveCount(0);
  expect(await stored(page, 'port_v2')).toHaveLength(2);
});

test('restore asks first and brings the earlier portfolio back', async ({ page }) => {
  await start(page, '/uebersicht', { storage: { port_snapshot_backup: JSON.stringify([row('Vorher AG', 'DE000BASF111')]), port_snapshot_stamp: '01.12.2026' } });
  const dialog = await openSettings(page);
  await dialog.getByRole('button', { name: 'Wiederherstellen', exact: true }).click();
  const question = dialog.locator('section[aria-labelledby="restore-confirm-title"]');
  await expect(question).toContainText('01.12.2026');
  expect(await stored(page, 'port_v2')).toHaveLength(2);
  await question.getByRole('button').last().click();
  await expect.poll(async () => (await stored(page, 'port_v2')).map(h => h.name)).toEqual(['Vorher AG']);
});

test('the statistics notice makes way while a dialog is open', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await start(page, '/positionen');
  // The real notice only appears on the production host; its box is enough here.
  await page.evaluate(() => {
    const notice = document.createElement('aside');
    notice.className = 'stats-consent';
    notice.innerHTML = '<button type="button">Ablehnen</button>';
    document.querySelector('.app-shell, #root > *').append(notice);
  });
  const notice = page.locator('.stats-consent');
  await expect(notice).toBeVisible();
  await page.keyboard.press('ControlOrMeta+k');
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(notice).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(notice).toBeVisible();
});

test('"20.000" typed into a German money field is twenty thousand', async ({ page }) => {
  await start(page, '/simulation');
  const field = page.getByRole('spinbutton', { name: /Sparrate|Monatliche/ }).first();
  await field.fill('1.200');
  await expect(field).toHaveAttribute('aria-valuenow', '1200');
  await field.blur();
  await expect(field).toHaveValue('1200');
  await page.goto('/verlauf');
  const value = page.locator('.journal-form input[data-number]').first();
  await value.evaluate(openDetails);
  await value.fill('20.000');
  await expect(value).toHaveAttribute('aria-valuenow', '20000');
  await value.fill('zwölf');
  expect(await value.evaluate(el => el.checkValidity())).toBe(false);
});

test('number fields change with the arrow keys and stay within their limits', async ({ page }) => {
  await start(page, '/simulation');
  const field = page.getByRole('spinbutton', { name: /Sparrate|Monatliche/ }).first();
  const now = async () => Number(await field.getAttribute('aria-valuenow'));
  const before = await now();
  await field.focus();
  await page.keyboard.press('ArrowUp');
  expect(await now()).toBeGreaterThan(before);
  await page.keyboard.press('ArrowDown');
  expect(await now()).toBe(before);
  await field.fill('0');
  await page.keyboard.press('ArrowDown');
  expect(await now()).toBe(0);
});

test('a position without a buy price shows no gain and is named as such', async ({ page }) => {
  await start(page, '/uebersicht', { holdings: [HOLDINGS[1], row('Ohne Kaufkurs AG', 'DE000BASF111', { buyPrice: 0, buyCost: 0, value: 5000, qty: 50, gainEur: 5000, gainPct: 0 })] });
  await expect(page.locator('.kpibar')).toContainText(/\+200,00\s€/);
  await expect(page.locator('.s-overview__note')).toContainText('1');
  await page.goto('/positionen');
  const line = page.locator('.s-pos__table tbody tr', { hasText: 'Ohne Kaufkurs AG' });
  await expect(line).toContainText('Kaufkurs fehlt');
  await expect(line).not.toContainText('5.000,00 €+');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByText('Kaufkurs fehlt').locator('visible=true').first()).toBeVisible();
});

test('the comparison loads ETFs quoted in euros, not the dollar index', async ({ page }) => {
  const asked = [];   // charts over a period; a single quote asks for one day
  const day = 86400, today = Math.floor(Date.now() / 1000);
  await start(page, '/verlauf', { chart: (symbol, url) => {
    if (url.searchParams.get('range') || url.searchParams.get('period1')) asked.push(symbol);
    const timestamp = Array.from({ length: 30 }, (_, i) => today - (30 - i) * day), close = timestamp.map((_, i) => 100 + i);
    return { chart: { result: [{ meta: { symbol, currency: 'EUR', regularMarketPrice: 129, chartPreviousClose: 128 }, timestamp, indicators: { quote: [{ close }], adjclose: [{ adjclose: close }] } }] } };
  } });
  // Recorded portfolio states have no comparison; the estimate from prices does.
  await page.locator('.s-history .cx-seg__btn, .cx-seg__btn[aria-pressed]').nth(1).click();
  await page.getByRole('button', { name: /MSCI World/ }).first().click();
  await expect.poll(() => asked).toContain('EUNL.DE');
  await page.getByRole('button', { name: /S&P 500/ }).first().click();
  await expect.poll(() => asked).toContain('CSPX.AS');
  expect(asked).not.toContain('URTH');
  expect(asked).not.toContain('^GSPC');
});

test('without prices the ticker shows dashes, never sample prices', async ({ page }) => {
  await start(page, '/uebersicht', { settings: { showTicker: true } });
  const ticker = page.locator('.tkr, .ticker').first();
  await expect(ticker).toContainText('—');
  expect(await ticker.innerText()).not.toMatch(/\d[.,]\d/);
});

for (const width of [768, 1280, 1366, 1600]) {
  test(`edit and delete are in view in the positions table at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await start(page, '/positionen');
    const table = page.locator('.s-pos__table');
    await expect(table).toBeVisible();
    const inside = await table.evaluate(el => {
      const box = el.closest('.u-scroll-x').getBoundingClientRect();
      return [...el.querySelectorAll('tbody tr')].map(tr => [...tr.querySelectorAll('button')].slice(-2).every(b => {
        const r = b.getBoundingClientRect();
        return r.width > 0 && r.left >= box.left && r.right <= box.right + 1;
      }));
    });
    expect(inside).toEqual([true, true]);
    // The symbol can be copied at every width, in its own column or under the name.
    await expect(table.locator('tbody tr').first().locator('.s-pos__copy').locator('visible=true')).toHaveCount(1);
  });
}
