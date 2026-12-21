import { test, expect } from '@playwright/test';

/** "Share as image": local PNG of the portfolio mix, percent only. */
test.describe('Share as image', () => {
  test('demo: dialog shows the sample-data hint, draws locally and saves a PNG', async ({ page }) => {
    const requests = [];
    await page.goto('/demo/positionen');
    await expect(page.locator('.s-pos__table')).toBeVisible();
    page.on('request', r => requests.push({ url: r.url(), method: r.method() }));

    await page.locator('.s-pos__share').first().click();
    const dialog = page.getByRole('dialog', { name: /als bild teilen|share as image/i });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('.share-img__demo')).toBeVisible();

    const canvas = dialog.getByTestId('share-image');
    await expect(canvas).toHaveAttribute('data-ready', 'true');
    const size = await canvas.evaluate(c => [c.width, c.height]);
    expect(size).toEqual([1080, 1350]);

    // The canvas is not blank: the top-left is brand black, the title area has light pixels.
    const px = await canvas.evaluate(c => {
      const ctx = c.getContext('2d');
      const bg = Array.from(ctx.getImageData(10, 10, 1, 1).data);
      const area = ctx.getImageData(96, 230, 700, 120).data;
      let light = 0;
      for (let i = 0; i < area.length; i += 4) if (area[i] > 200) light++;
      return { bg, light };
    });
    expect(px.bg.slice(0, 3)).toEqual([16, 16, 16]);
    expect(px.light).toBeGreaterThan(200);

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      dialog.getByRole('button', { name: /PNG/i }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^celex-aufteilung-\d{4}-\d{2}-\d{2}\.png$/);

    // Nothing was sent anywhere while the image was made and saved: no upload,
    // no request to another host (same-origin GETs such as fonts or the favicon are fine).
    const origin = new URL(page.url()).origin;
    const outgoing = requests.filter(r => !/^(data|blob):/.test(r.url) && (r.method !== 'GET' || new URL(r.url).origin !== origin));
    expect(outgoing).toEqual([]);
  });

  test('positions can be hidden; the option redraws the image', async ({ page }) => {
    await page.goto('/demo');
    await page.getByRole('button', { name: /^(Teilen|Share)$/ }).first().click();
    const dialog = page.getByRole('dialog', { name: /als bild teilen|share as image/i });
    const canvas = dialog.getByTestId('share-image');
    await expect(canvas).toHaveAttribute('data-ready', 'true');
    const lowerArea = () => canvas.evaluate(c => {
      const d = c.getContext('2d').getImageData(96, 900, 888, 250).data;
      let light = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i] > 120) light++;
      return light;
    });
    const withPositions = await lowerArea();
    await dialog.getByRole('checkbox').uncheck();
    await expect.poll(lowerArea).toBeLessThan(withPositions / 4);
  });
});
