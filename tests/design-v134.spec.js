import { test, expect } from '@playwright/test';

const HOLDINGS = [
  ['iShares Core MSCI World UCITS ETF USD (Acc)', 'IE00B4L5Y983', 'A0RPWH', 'ETF', 420, 78.2, 101.4],
  ['Vanguard FTSE All-World High Dividend Yield UCITS ETF', 'IE00B8GKDB10', 'A1T8FV', 'ETF', 550, 52.1, 66.4],
  ['NVIDIA Corporation', 'US67066G1040', '918422', 'Asset', 300, 48, 161.2],
  ['Allianz SE', 'DE0008404005', '840400', 'Asset', 90, 188.2, 341.7],
  ['Bitcoin', '', 'BTC-EUR', 'Asset', 0.42, 38000, 81000],
].map(([name, isin, wkn, type, qty, buyPrice, price]) => ({ name, isin, wkn, type, qty, buyPrice, buyCost: qty * buyPrice, price, priceDate: '', value: qty * price, gainEur: qty * (price - buyPrice), gainPct: (price / buyPrice - 1) * 100 }));
const SYMBOLS = { IE00B4L5Y983: 'EUNL.DE', IE00B8GKDB10: 'VGWD.DE', US67066G1040: 'NVD.DE', DE0008404005: 'ALV.DE', 'BTC-EUR': 'BTC-EUR' };
const JOURNAL = { snapshots: [['2026-11-02', 150000], ['2026-11-20', 162000], ['2026-12-01', 171000]].map(([date, value]) => ({ id: 'manual-' + date, date, value, source: 'manual' })), events: [], flowsConfirmed: false };

/** Opens a page with an own portfolio. `quotes` holds the answers back until released. */
async function start(page, path, { holdings = HOLDINGS, journal, ticker = false, hold = false } = {}) {
  let release = () => {};
  const gate = hold ? new Promise(r => { release = r; }) : null;
  await page.addInitScript(([rows, j, showTicker]) => {
    if (localStorage.getItem('app_settings_v2')) return;
    localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'de', showTicker, refreshInterval: 0 }));
    if (rows) localStorage.setItem('port_v2', JSON.stringify(rows));
    if (j) localStorage.setItem('celex_journal_v1', JSON.stringify(j));
  }, [holdings, journal, ticker]);
  await page.route(/\/yf[12]\//, async route => {
    if (gate) await gate;
    const u = new URL(route.request().url());
    if (u.pathname.includes('/chart/')) {
      const symbol = decodeURIComponent(u.pathname.split('/chart/')[1]);
      return route.fulfill({ json: { chart: { result: [{ meta: { symbol, currency: 'EUR', regularMarketPrice: 120, chartPreviousClose: 118 } }] } } });
    }
    const q = (u.searchParams.get('q') || '').toUpperCase();
    return route.fulfill({ json: { quotes: SYMBOLS[q] ? [{ symbol: SYMBOLS[q], shortname: q, quoteType: 'EQUITY', exchDisp: 'XETRA' }] : [], news: [] } });
  });
  await page.goto(path);
  return release;
}

/** Notes every closing animation together with the text on screen at that moment. */
const watchExits = page => page.evaluate(() => {
  window.__exits = [];
  document.addEventListener('animationstart', e => {
    if (/-out$/.test(e.animationName)) window.__exits.push({ name: e.animationName, role: e.target.getAttribute('role'), text: e.target.innerText.trim() });
  }, true);
});
const exits = page => page.evaluate(() => window.__exits.filter(x => x.role));
const box = l => l.evaluate(e => { const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width }; });

test.describe('closing layers', () => {
  test('dialogs fade out with their content and give the focus back', async ({ page }) => {
    await start(page, '/positionen');
    await watchExits(page);
    const row = page.locator('.s-pos__table tbody tr').first();
    await row.hover();
    const edit = row.getByRole('button', { name: /bearbeiten/i });
    for (const open of [() => edit.click(), () => page.keyboard.press('Control+k')]) {
      await open();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      const heading = (await dialog.innerText()).trim().slice(0, 12);
      await page.keyboard.press('Escape');
      await expect(dialog).toHaveCount(0);
      const last = (await exits(page)).at(-1);
      expect(last).toMatchObject({ name: 'overlay-out', role: 'dialog' });
      expect(last.text).toContain(heading);
      await expect(edit).toBeFocused();
    }
    expect(await page.evaluate(() => document.body.style.pointerEvents)).not.toBe('none');
  });

  test('the phone menu slides out, and settings opened from it stay open', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await start(page, '/positionen');
    await watchExits(page);
    await page.getByRole('button', { name: 'Mehr', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Einstellungen' }).click();
    await expect.poll(async () => (await exits(page)).map(x => x.name)).toContain('sheet-out');
    await expect(page.getByRole('dialog')).toHaveCount(1);
    await expect(page.getByRole('dialog', { name: 'Einstellungen' })).toBeVisible();
  });

  test('with reduced motion nothing lingers', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await start(page, '/positionen');
    await expect(page.locator('.s-pos__table')).toBeVisible();
    await page.keyboard.press('Control+k');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('the drop area is centred and goes away when the file leaves the window', async ({ page }) => {
    await start(page, '/positionen');
    await expect(page.locator('.s-pos__table')).toBeVisible();
    const drag = type => page.evaluate(name => {
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(new File(['x'], 'depot.csv', { type: 'text/csv' }));
      window.dispatchEvent(new DragEvent(name, { bubbles: true, cancelable: true, dataTransfer }));
    }, type);
    await drag('dragenter');
    const overlay = page.locator('.global-drop-overlay');
    await expect(overlay).toHaveCSS('opacity', '1');
    const area = await box(overlay), title = await box(page.locator('.global-drop-overlay__title'));
    expect(Math.abs((area.left + area.right) / 2 - (title.left + title.right) / 2)).toBeLessThan(2);
    await drag('dragleave');
    await expect(overlay).toHaveCount(0);
  });
});

test('an import error fades out, and a second one takes its place without overlap', async ({ page }) => {
  await start(page, '/', { holdings: null });
  await watchExits(page);
  const upload = (name, text) => page.locator('.s-import input[type=file]').setInputFiles({ name, mimeType: 'text/csv', buffer: Buffer.from(text) });
  const hint = page.locator('.cx-toast[role=alert]');
  await upload('buchungen.csv', 'Datum;Typ;Betrag\n2026-01-02;Einzahlung;500\n2026-02-03;Kauf;-250');
  await expect(hint).toContainText('Buchungsliste');
  await upload('text.csv', 'Hallo,\ndas ist kein Depotexport.\nGruss');
  await expect(hint).not.toContainText('Buchungsliste');
  await expect(hint).toHaveCount(1);
  await hint.getByRole('button', { name: 'Schließen' }).click();
  await expect(hint).toHaveCount(0);
  expect((await exits(page)).at(-1)).toMatchObject({ name: 'toast-out', role: 'alert' });
});

for (const width of [390, 320]) {
  test(`the page does not jump at ${width}px when the prices arrive`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    const release = await start(page, '/positionen', { hold: true });
    await expect(page.locator('.data-basis [aria-busy]')).toBeVisible();
    const cards = page.locator('.h-card'), panel = page.locator('.accounts-panel');
    const first = (await box(cards.first())).top, before = (await box(panel)).top;
    release();
    await expect(page.locator('.data-basis__counts')).toBeVisible();
    await expect(page.locator('.h-card .quote-badge--fresh').first()).toBeVisible();
    await expect.poll(async () => Math.abs((await box(cards.first())).top - first)).toBeLessThan(4);  // the cards slide into their new order
    expect(Math.abs((await box(panel)).top - before)).toBeLessThan(4);
  });
}

test('the ticker has no gap on very wide screens', async ({ page }) => {
  await page.setViewportSize({ width: 3440, height: 900 });
  await start(page, '/', { ticker: true });
  const track = page.locator('.ticker__track');
  await expect(track.locator('> *')).toHaveCount(3);
  await expect(track.locator('.ticker__price').filter({ hasText: '—' })).toHaveCount(0);   // prices are wider than their placeholder
  // At the end of one round a full copy has left the screen on the left.
  const gap = await track.evaluate(el => {
    const copy = el.children[0].getBoundingClientRect().width;
    return el.getBoundingClientRect().width - copy * (el.children.length - 1);
  });
  expect(gap).toBeLessThanOrEqual(0);
  await expect(track.locator('> :not([aria-hidden="true"])')).toHaveCount(1);
});

test.describe('layout', () => {
  for (const width of [700, 600, 390, 320]) {
    test(`the figures at the top line up at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await start(page, '/positionen');
      const cells = page.locator('.kpibar').first().locator('.kpibar__cell:not(.kpibar__spacer)');
      await expect(cells).toHaveCount(3);
      const boxes = await cells.evaluateAll(els => els.map(e => {
        const text = n => { const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect(); };
        const label = text(e.querySelector('.kpibar__label')), value = text(e.querySelector('.kpibar__value')), cell = e.getBoundingClientRect();
        return { right: cell.right, labelRight: label.right, valueRight: value.right, labelBottom: label.bottom, valueTop: value.top };
      }));
      for (const b of boxes) {
        expect(Math.abs(b.labelBottom - boxes[0].labelBottom)).toBeLessThan(2);
        expect(Math.abs(b.valueTop - boxes[0].valueTop)).toBeLessThan(2);
        expect(Math.max(b.labelRight, b.valueRight)).toBeLessThanOrEqual(b.right + 1);
      }
    });
  }

  for (const [width, path, figures] of [
    [390, '/verlauf', '.journal-metrics .num'], [320, '/verlauf', '.journal-metrics .num'], [1024, '/verlauf', '.journal-metrics .num'], [768, '/verlauf', '.journal-metrics .num'],
    [390, '/simulation', '.scenario-card .num'], [320, '/simulation', '.scenario-card .num'],
    [320, '/positionen', '.h-card__eur'],
  ]) {
    test(`figures stay whole and inside their box: ${path} at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await start(page, path, { journal: JOURNAL });
      await expect(page.locator(figures).first()).toBeVisible();
      const bad = await page.locator(figures).evaluateAll(els => els.filter(e => e.checkVisibility()).flatMap(e => {
        const range = document.createRange(); range.selectNodeContents(e);
        const lines = new Set([...range.getClientRects()].map(r => Math.round(r.bottom / 4))).size, parent = e.parentElement.getBoundingClientRect();
        return range.getBoundingClientRect().right > parent.right + 1 || lines > 1 ? [e.innerText] : [];
      }));
      expect(bad).toEqual([]);
      expect(await page.locator('.app-shell__scroll').evaluate(e => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1);
    });
  }

  test('the last column of a phone table is readable once scrolled to the end', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await start(page, '/demo/dividenden', { holdings: null });
    const table = page.locator('details[open] .u-scroll-x, .u-scroll-x:not(details *)').last();
    await table.scrollIntoViewIfNeeded();
    // The 24px fade is part of the mask; at the end the mask is pushed out of the box.
    const mask = () => table.evaluate(async e => {
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      return getComputedStyle(e).maskSize;
    });
    expect(await table.evaluate(e => e.scrollWidth > e.clientWidth)).toBe(true);
    await expect.poll(mask).toBe('100% 100%');
    await table.evaluate(e => { e.scrollLeft = e.scrollWidth; });
    await expect.poll(mask).toBe('calc(100% + 24px) 100%');
  });

  test('the chart controls and their note share one right edge', async ({ page }) => {
    for (const width of [1440, 1024, 768]) {
      await page.setViewportSize({ width, height: 900 });
      if (width === 1440) await start(page, '/verlauf', { journal: JOURNAL });
      const header = await box(page.locator('.chart-header').first());
      // With room for both, the range buttons stand on the same line, left of the comparison.
      const wide = width === 1440;
      if (wide) {
        const pills = await box(page.locator('.chart-pills').first()), compare = await box(page.locator('.chart-compare').first());
        expect(pills.right).toBeLessThan(compare.left);
        expect(Math.abs((pills.top + pills.bottom) / 2 - (compare.top + compare.bottom) / 2)).toBeLessThan(2);
      }
      for (const part of [...(wide ? [] : ['.chart-pills']), '.chart-compare', '.chart-compare__note']) {
        expect(Math.abs((await box(page.locator(part).first())).right - header.right), `${part} at ${width}`).toBeLessThan(2);
      }
      const note = await box(page.locator('.chart-compare__note').first()), label = await box(page.locator('.chart-compare__lbl').first());
      expect(note.top).toBeGreaterThanOrEqual(label.bottom - 1);
    }
  });

  test('an empty history keeps the range buttons clear of its message', async ({ page }) => {
    await start(page, '/', { journal: { ...JOURNAL, snapshots: [] } });
    const empty = page.locator('.chart-empty').first();
    await expect(empty).toContainText('keine früheren Kurse');
    const text = await box(empty.locator('p')), pills = await box(empty.locator('.chart-pills'));
    expect(pills.top - text.bottom).toBeGreaterThanOrEqual(12);
  });

  test('a failed price update starts on the same line as the title', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await start(page, '/positionen');
    await page.unroute(/\/yf[12]\//);
    await page.route(/\/yf[12]\//, route => route.fulfill({ status: 500, body: '{}' }));
    await page.getByRole('button', { name: 'Kurse aktualisieren' }).first().click();
    const warning = page.locator('.app-shell__inner > .data-state');
    await expect(warning).toBeVisible();
    const left = l => l.evaluate(e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().left; });
    expect(Math.abs(await left(warning) - await left(page.getByRole('main').locator('h1')))).toBeLessThan(1);
  });

  test('the import dialog always shows its whole confirm button', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await start(page, '/', { holdings: null });
    const csv = 'Name;ISIN;Stück;Kaufkurs;Kurs;Wert\n' + Array.from({ length: 12 }, (_, i) => `Aktie ${i};DE00084040${10 + i};12;145,00;221,30;2655,60`).join('\n') + '\n';
    await page.locator('input[type=file][accept*=csv]').first().setInputFiles({ name: 'depot.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
    const dialog = page.getByRole('dialog', { name: 'Import prüfen' });
    const confirm = dialog.getByRole('button', { name: 'Import bestätigen' });
    await expect(confirm).toBeInViewport({ ratio: 1 });
    expect((await box(confirm)).bottom).toBeLessThan((await box(dialog)).bottom);
    // The sticky table head lay over the button wherever the two met, which depends on the window height.
    const covered = [];
    for (let height = 640; height <= 1080; height += 20) {
      await page.setViewportSize({ width: 1280, height });
      const free = await confirm.evaluate(el => {
        const r = el.getBoundingClientRect();
        return [0.1, 0.5, 0.9].every(f => el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height * f)));
      });
      if (!free) covered.push(height);
    }
    expect(covered).toEqual([]);
  });

  test('the projection has one legend, with the strokes of the chart', async ({ page }) => {
    await start(page, '/simulation');
    const keys = page.locator('.chart-legend .line-key');
    await expect(keys.first()).toBeVisible();   // the screen loads on demand; counting before it is there gives 0
    await expect(keys).toHaveCount(await page.locator('.chart-legend__item:has(.line-key)').count());
    const dashes = await page.locator('.line-key line, .line-key path').evaluateAll(els => els.map(e => e.getAttribute('stroke-dasharray') || 'solid'));
    expect(new Set(dashes).size).toBe(dashes.length);
  });
});

test.describe('recorded days', () => {
  for (const timezoneId of ['Europe/Berlin', 'America/Los_Angeles', 'Pacific/Auckland']) {
    test.describe(timezoneId, () => {
      test.use({ timezoneId });
      test('the chart starts on the day that was recorded', async ({ page }) => {
        await page.clock.setFixedTime(new Date('2026-12-01T12:00:00Z'));
        await start(page, '/verlauf', { journal: JOURNAL });
        await expect(page.locator('.s-history')).toContainText('2. Nov.');
        await expect(page.locator('.s-history')).not.toContainText(/\b[13]\. Nov\./);
      });
    });
  }
});
