import { test, expect } from '@playwright/test';

/** v154: the app follows the reader's device (text size, contrast, screen edges, gestures, undo key). */
const demo = async (page, path = '') => {
  await page.goto('/demo' + path);
  await expect(page.locator('.screen-intro h1').first()).toBeVisible();
};

test.describe('phone', () => {
  test.use({ locale: 'de-DE', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  for (const path of ['', '/positionen', '/verlauf', '/allokation', '/dividenden', '/simulation', '/news']) {
    test(`text is at least 11px and fields 16px on /demo${path}`, async ({ page }) => {
      await demo(page, path);
      const small = await page.evaluate(() => {
        const out = [];
        for (const el of document.querySelectorAll('.app-shell *')) {
          const size = parseFloat(getComputedStyle(el).fontSize);
          const text = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
          if (text && size < 11) out.push(`${el.className} ${size}`);
          if (el.matches('select, textarea, input:not([type=checkbox], [type=radio], [type=range])') && size < 16) out.push(`field ${el.className} ${size}`);
        }
        return out;
      });
      expect(small).toEqual([]);
    });
  }

  const drag = async (page, way) => {
    const head = page.locator('.drawer--sheet .drawer__head');
    await expect(head).toBeVisible();
    await page.locator('.drawer--sheet').evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
    const box = await head.boundingBox();
    await page.mouse.move(195, box.y + 20);
    await page.mouse.down();
    await page.mouse.move(195, box.y + 20 + way, { steps: 5 });
    await page.waitForTimeout(200);
    await page.mouse.up();
  };

  test('the More sheet closes when it is pulled down, and springs back from a short pull', async ({ page }) => {
    await demo(page);
    const more = page.locator('.mobilenav__item').last(), sheet = page.locator('.drawer--sheet');
    await more.click();
    await drag(page, 30);
    await expect(sheet).toHaveAttribute('data-state', 'open');
    await expect.poll(() => sheet.evaluate(el => getComputedStyle(el).translate)).toBe('none');
    await drag(page, 160);
    await expect(sheet).toHaveCount(0);
    await more.click();
    await sheet.getByRole('button', { name: 'Schließen' }).click();
    await expect(sheet).toHaveCount(0);
  });

  test('nothing sits under the status bar or the home indicator', async ({ page, context }) => {
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 47, bottom: 34 } });
    await demo(page);
    expect((await page.locator('.contextbar').boundingBox()).y).toBeGreaterThanOrEqual(47);
    const tab = await page.locator('.mobilenav__item').first().boundingBox();
    expect(tab.height).toBeGreaterThanOrEqual(44);
    expect(tab.y + tab.height).toBeLessThanOrEqual(844 - 34);
  });
});

test('a larger browser text size enlarges the app without cutting it off', async ({ playwright, baseURL }) => {
  const browser = await playwright.chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined, args: ['--blink-settings=defaultFontSize=24'] });
  try {
    const page = await browser.newPage({ baseURL, viewport: { width: 390, height: 844 }, locale: 'de-DE' });
    for (const path of ['', '/positionen', '/allokation', '/dividenden', '/simulation']) {
      await demo(page, path);
      expect(await page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize))).toBeGreaterThan(20);
      expect(await page.locator('.app-shell__scroll').evaluate(el => el.scrollWidth - el.clientWidth), path).toBeLessThanOrEqual(1);
    }
  } finally { await browser.close(); }
});

test('"Increase contrast" strengthens secondary text and lines', async ({ page }) => {
  await demo(page);
  const read = () => page.evaluate(() => ['--ink-3', '--line'].map(name => getComputedStyle(document.documentElement).getPropertyValue(name).trim()));
  const normal = await read();
  await page.emulateMedia({ contrast: 'more' });
  const more = await read();
  const light = hex => parseInt(hex.slice(1, 3), 16);
  more.forEach((hex, i) => expect(light(hex)).toBeGreaterThan(light(normal[i]) + 40));
});

test('the demo highlights one button per view', async ({ page }) => {
  for (const path of ['', '/positionen', '/verlauf', '/allokation']) {
    await demo(page, path);
    await expect(page.locator('.app-shell__inner .button--primary:visible, .screen-intro .button--primary:visible, .workspace-tabs .cx-btn--primary')).toHaveCount(1);
  }
});
