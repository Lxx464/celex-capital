import { test, expect } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

const HOLDINGS = Array.from({ length: 30 }, (_, i) => {
  const qty = 60 - i, price = 100;
  return { name: `Muster ${String(i + 1).padStart(2, '0')} AG`, isin: `DE${1000000000 + i}`, wkn: '', type: 'Aktie', qty, buyPrice: 80, buyCost: qty * 80, price, priceDate: '', value: qty * price, gainEur: qty * 20, gainPct: 25 };
});

/** Thirty days of closing prices, as the quote service sends them. */
const closes = () => ({
  timestamp: Array.from({ length: 30 }, (_, i) => Math.floor(Date.now() / 1000) - (30 - i) * 86400),
  indicators: { quote: [{ close: Array.from({ length: 30 }, (_, i) => 90 + i / 3) }] },
});

/** Presses "r" and collects every distinct answer of `probe` on each frame until the refresh is over. */
async function watchRefresh(page, probe) {
  await page.evaluate(source => {
    const read = new Function(`return (${source})()`);
    const seen = window.seenWhileLoading = new Set();
    window.watching = true;
    requestAnimationFrame(function look() { seen.add(JSON.stringify(read())); if (window.watching) requestAnimationFrame(look); });
  }, probe.toString());
  await page.keyboard.press('r');
  await expect(page.locator('.data-basis [aria-busy]')).toBeVisible();
  await expect(page.locator('.data-basis [aria-busy]')).toHaveCount(0);
  await page.waitForTimeout(300);
  return page.evaluate(() => { window.watching = false; return [...window.seenWhileLoading].map(x => JSON.parse(x)); });
}

/**
 * Opens the app with 30 stored positions. Every quote request answers a slightly higher price,
 * `delay` ms late. `missing` is a symbol without a price; `history` adds a line of closing prices.
 */
async function start(page, path, { missing = '', delay = 0, history = false } = {}) {
  await page.addInitScript(rows => {
    if (localStorage.getItem('app_settings_v2')) return;
    localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'de', showTicker: false, refreshInterval: 0 }));
    localStorage.setItem('port_v2', JSON.stringify(rows));
    rows.forEach((h, i) => localStorage.setItem('isin_' + h.isin, `M${i}.DE`));
  }, HOLDINGS);
  let price = 100;
  await page.route(/\/yf[12]\//, async route => {
    const url = new URL(route.request().url());
    if (delay) await new Promise(done => setTimeout(done, delay));
    if (url.pathname.includes('/chart/')) {
      const symbol = decodeURIComponent(url.pathname.split('/chart/')[1]);
      if (symbol === missing) return route.fulfill({ status: 404, json: { chart: { result: null } } });
      const value = symbol === 'EURUSD=X' ? 1.1 : symbol === 'GBPUSD=X' ? 1.3 : price += 0.001;
      return route.fulfill({ json: { chart: { result: [{ meta: { symbol, currency: symbol.endsWith('=X') ? 'USD' : 'EUR', regularMarketPrice: value, chartPreviousClose: value * 0.99, regularMarketTime: Math.floor(Date.now() / 1000) }, ...(history && closes()) }] } } });
    }
    const query = url.searchParams.get('q');
    return route.fulfill({ json: { quotes: [], news: query ? [0, 1, 2].map(i => ({ title: `Meldung ${i} zu ${query}`, link: `https://example.com/${encodeURIComponent(query)}/${i}`, publisher: 'Quelle', providerPublishTime: Math.floor(Date.now() / 1000) - i * 60 })) : [] } });
  });
  await page.goto(path);
}

test('a price refresh does not rewrite the page language, which would restyle everything', async ({ page }) => {
  await start(page, '/positionen');
  await expect(page.locator('.quote-badge--fresh').first()).toBeVisible();
  await page.evaluate(() => {
    window.langWrites = 0;
    new MutationObserver(records => { window.langWrites += records.length; }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  });
  const price = page.locator('.s-pos__table tbody tr').first().locator('td').nth(3);
  const before = await price.textContent();
  await page.keyboard.press('r');
  await expect(price).not.toHaveText(before);
  expect(await page.evaluate(() => window.langWrites)).toBe(0);
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
});

test('moving the pointer through the positions table does not measure every row', async ({ page }) => {
  await start(page, '/positionen');
  const rows = page.locator('.s-pos__table tbody tr');
  await expect(rows).toHaveCount(30);
  // Wait for the prices, so nothing shifts under the pointer any more.
  await expect(page.locator('.quote-badge--fresh')).toHaveCount(30);
  await page.locator('.s-pos__table').evaluate(el => el.scrollIntoView({ block: 'start' }));
  await rows.nth(1).hover();
  await expect(rows.nth(1)).toHaveClass(/is-cursor/);
  await page.waitForTimeout(400);
  const box = await rows.nth(3).boundingBox();
  await page.evaluate(() => {
    window.measured = 0;
    const measure = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function () { if (this.tagName === 'TR') window.measured++; return measure.call(this); };
  });
  await page.mouse.move(box.x + 200, box.y + box.height / 2);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.measured)).toBe(0);
  await expect(rows.nth(3)).toHaveClass(/is-cursor/);
  await expect(rows.nth(1)).not.toHaveClass(/is-cursor/);
});

test('rows still glide to their new place when the table is sorted', async ({ page }) => {
  await start(page, '/positionen');
  const rows = page.locator('.s-pos__table tbody tr');
  await expect(rows.first()).toContainText('Muster 01');
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    window.moved = false;
    new MutationObserver(records => records.forEach(r => { if (/translate/.test(r.target.style.transform)) window.moved = true; }))
      .observe(document.querySelector('.s-pos__table tbody'), { subtree: true, attributes: true, attributeFilter: ['style'] });
  });
  await page.locator('.s-pos__sort').first().click();
  await page.locator('.s-pos__sort').first().click();
  await expect.poll(() => page.evaluate(() => window.moved)).toBe(true);
});

test('only rows in view flash when prices change', async ({ page }) => {
  await start(page, '/positionen');
  const rows = page.locator('.s-pos__table tbody tr');
  await expect(rows).toHaveCount(30);
  await expect(rows.last()).toHaveAttribute('data-offscreen', '');
  await page.locator('.s-pos__table').evaluate(el => el.scrollIntoView({ block: 'start' }));
  await expect(rows.nth(2)).not.toHaveAttribute('data-offscreen', '');
  // Hold the flash class still: the app removes it again after 850 ms.
  const flash = await rows.evaluateAll(all => [all[2], all.at(-1)].map(row => {
    const cell = row.cells[3];
    cell.classList.add('cx-flash', 'cx-flash--up');
    return getComputedStyle(cell).animationName;
  }));
  expect(flash).toEqual(['cx-flash-up', 'none']);
  await rows.last().scrollIntoViewIfNeeded();
  await expect(rows.last()).not.toHaveAttribute('data-offscreen', '');
});

test('the pointer never scrolls the news list, the keyboard does', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await start(page, '/news');
  const rows = page.locator('.s-news__row');
  await expect(rows.first()).toBeVisible();
  await page.waitForTimeout(400);
  const scroller = page.locator('.app-shell__scroll');
  // Put a row half under the lower edge of the scroll area, the pointer on its visible part.
  const y = await page.evaluate(() => {
    const area = document.querySelector('.app-shell__scroll'), row = document.querySelectorAll('.s-news__row')[8];
    area.scrollTop += row.getBoundingClientRect().top - area.getBoundingClientRect().bottom + 12;
    return area.getBoundingClientRect().bottom - 5;
  });
  const top = await scroller.evaluate(el => el.scrollTop);
  await page.mouse.move(640, y);
  await expect(rows.nth(8)).toHaveClass(/is-cursor/);
  await page.waitForTimeout(100);
  expect(await scroller.evaluate(el => el.scrollTop)).toBe(top);
  for (let i = 0; i < 4; i++) await page.keyboard.press('j');
  await expect(rows.nth(12)).toHaveClass(/is-cursor/);
  expect(await scroller.evaluate(el => el.scrollTop)).toBeGreaterThan(top);
});

// The static start-page copy (public/boot.js) has the same classes, hence #app.
test('the start page leaves scrolling to Safari itself', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.locator('h1.lp-hero__title')).toBeVisible();
  await expect(page.locator('#app .app-shell__scroll')).toHaveClass(/lenis/);
  const safari = await context.newPage();
  await safari.addInitScript(() => { window.GestureEvent = class GestureEvent {}; });
  await safari.goto('/');
  await expect(safari.locator('h1.lp-hero__title')).toBeVisible();
  await safari.waitForTimeout(300);
  await expect(safari.locator('#app .app-shell__scroll')).not.toHaveClass(/lenis/);
});

test('start page sections reserve about the height they need', async ({ page }) => {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.locator('h1.lp-hero__title')).toBeVisible();
    const scroller = page.locator('#app .app-shell__scroll');
    const before = await scroller.evaluate(el => el.scrollHeight);
    // Walk down once, so every section renders at its real size.
    await scroller.evaluate(async el => {
      for (let y = 0; y < el.scrollHeight; y += 400) { el.scrollTop = y; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); }
    });
    const after = await scroller.evaluate(el => el.scrollHeight);
    expect(Math.abs(after - before)).toBeLessThan(250);
  }
});

// One security without a price is enough for the warning. It used to leave and come back with every
// refresh, once a minute, and moved everything below it. Chrome hides that once the page is scrolled
// (scroll anchoring), Safari does not.
for (const [width, height] of [[1440, 900], [390, 844]]) {
  test(`a refresh does not move the page while a price is missing (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await start(page, '/positionen', { missing: 'M3.DE', delay: 80 });
    // On phones the warning stays at the top while the rest of the block sits below the content.
    await expect(page.locator(':is(.data-basis, .app-shell__inner) > .data-state')).toBeVisible();
    await expect(page.locator('.data-basis [aria-busy]')).toHaveCount(0);
    await page.waitForTimeout(400);
    const seen = await watchRefresh(page, () => {
      const area = document.querySelector('.app-shell__scroll'), basis = document.querySelector('.data-basis');
      return [area.scrollHeight, basis.offsetHeight, basis.querySelector('.btn, button').offsetWidth, !!document.querySelector(':is(.data-basis, .app-shell__inner) > .data-state')];
    });
    expect(seen).toHaveLength(1);
    expect(seen[0][3]).toBe(true);
  });
}

test('the status bar keeps still during a refresh', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await start(page, '/positionen', { delay: 80 });
  await expect(page.locator('.quote-badge--fresh').first()).toBeVisible();
  await expect(page.locator('.data-basis [aria-busy]')).toHaveCount(0);
  await page.waitForTimeout(400);
  const seen = await watchRefresh(page, () => [...document.querySelectorAll('.statusbar > *')].map(el => Math.round(el.getBoundingClientRect().left)));
  expect(seen).toHaveLength(1);
});

test('estimated chart, dividends and sectors stay up during a price refresh', async ({ page }) => {
  await start(page, '/verlauf', { history: true });
  await page.locator('.workspace-source .cx-seg__btn').nth(1).click();
  await expect(page.locator('.s-history .chart-svg')).toBeVisible();
  const watch = () => page.evaluate(() => {
    window.placeholders = [];
    window.placeholderWatch?.disconnect();
    const busy = '.chart-loading, .cx-skel, .cx-panel .cx-apple-spinner, .cx-panel [aria-busy]';
    window.placeholderWatch = new MutationObserver(records => records.forEach(r => r.addedNodes.forEach(n => {
      if (n.nodeType === 1 && (n.matches(busy) || n.querySelector(busy))) window.placeholders.push(n.className || n.tagName);
    })));
    window.placeholderWatch.observe(document.querySelector('main') || document.body, { childList: true, subtree: true });
  });
  const refresh = async () => {
    await page.keyboard.press('r');
    await page.waitForTimeout(900);
    return page.evaluate(() => window.placeholders);
  };
  await watch();
  expect(await refresh()).toEqual([]);
  // Another range is new data, so there the placeholder is right.
  await page.locator('.s-history').getByRole('button', { name: '1J', exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.placeholders.length)).toBeGreaterThan(0);
  for (const path of ['/dividenden', '/allokation']) {
    await page.goto(path);
    await page.waitForTimeout(1500);
    await watch();
    expect(await refresh(), path).toEqual([]);
  }
});

test('a figure counts to its new value and ends on it exactly', async ({ page }) => {
  await start(page, '/uebersicht');
  const worth = page.locator('.s-overview__numeral');
  await expect(page.locator('.s-overview__live')).toBeVisible();
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    window.steps = [];
    const el = document.querySelector('.s-overview__numeral');
    new MutationObserver(() => window.steps.push(el.textContent)).observe(el, { childList: true, characterData: true, subtree: true });
  });
  const before = await worth.textContent();
  await page.keyboard.press('r');
  await expect(worth).not.toHaveText(before);
  await page.waitForTimeout(600);
  const steps = await page.evaluate(() => window.steps);
  expect(new Set(steps).size).toBeGreaterThan(2);
  const expected = await page.evaluate(() => {
    const prices = JSON.parse(localStorage.getItem('live_prices_v1'));
    return JSON.parse(localStorage.getItem('port_v2')).reduce((sum, h) => sum + h.qty * prices[h.isin].price, 0);
  });
  const shown = Number((await worth.textContent()).replace(/[^\d,]/g, '').replace(',', '.'));
  expect(shown).toBeCloseTo(expected, 1);
});
