import { test, expect } from '@playwright/test';

const apple = { name: 'Apple', isin: 'US0378331005', qty: 12, price: 100, value: 1200, buyCost: 960, buyPrice: 80, type: 'Stock' };
const csv = 'Name;ISIN;Stück;Kurs;Kaufkurs\nApple;US0378331005;3;110;100';
async function seed(page, rows = [apple]) {
  await page.route('**/yf*/**', r => r.fulfill({ status: 503, body: '{}' }));
  await page.addInitScript(rows => {
    if (!localStorage.getItem('app_settings_v2')) {
      localStorage.setItem('app_settings_v2', JSON.stringify({ lang: 'en', refreshInterval: 0, showTicker: false }));
      localStorage.setItem('port_v2', JSON.stringify(rows));
    }
  }, rows);
}
async function dropCSV(page, text = csv) {
  await expect(page.getByRole('button', { name: /^Edit position:/ }).first()).toBeVisible();
  await page.evaluate(text => {
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(new File([text], 'positions.csv', { type: 'text/csv' }));
    window.dispatchEvent(new DragEvent('drop', { dataTransfer, bubbles: true, cancelable: true }));
  }, text);
}

test('import previews both modes and stores corrections only after confirmation', async ({ page }) => {
  await seed(page); await page.goto('/positionen'); await dropCSV(page);
  const dialog = page.getByRole('dialog', { name: 'Review import' });
  await expect(dialog.getByRole('columnheader', { name: 'Quantity before' })).toBeVisible();
  await dialog.getByLabel('Import mode').selectOption('add');
  await expect(dialog.getByRole('row').filter({ hasText: 'Apple' }).first()).toContainText('15');
  await dialog.getByText('Correct values', { exact: true }).click();
  await dialog.getByLabel('Quote ticker').fill('AAPL');
  expect(await page.evaluate(() => localStorage.getItem('celex_workspace_v1:personal:import.corrections'))).toBeNull();
  await dialog.getByRole('button', { name: 'Confirm import', exact: true }).click();
  await expect(dialog).toBeHidden();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('port_v2'))[0])).toMatchObject({ qty: 15, buyCost: 1260, quoteSymbol: 'AAPL' });
  await page.reload(); await dropCSV(page);
  await dialog.getByText('Correct values', { exact: true }).click();
  await expect(dialog.getByLabel('Quote ticker')).toHaveValue('AAPL');
});

test('editing and deleting the last position can be undone and survive reload', async ({ page }) => {
  await seed(page); await page.goto('/positionen');
  await page.getByRole('button', { name: /^Edit position:/ }).click();
  const edit = page.getByRole('dialog', { name: 'Edit position', exact: true });
  await edit.locator('#edit-pos-qty').fill('15');
  await edit.getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('port_v2'))[0].qty)).toBe(12);
  await page.getByRole('button', { name: /^Delete position:/ }).click();
  await page.getByRole('dialog', { name: 'Delete position', exact: true }).getByRole('button', { name: /Delete|Remove/, exact: true }).click();
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: /^Edit position:/ })).toHaveCount(1);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('port_v2'))[0].qty)).toBe(12);
});

test('device transfer verifies the exported file without changing portfolio data', async ({ page }) => {
  await seed(page); await page.goto('/verlauf');
  await page.getByRole('tab', { name: 'Report & backup', exact: true }).click();
  const panel = page.locator('#backup-panel');
  await panel.getByText('Move to another device', { exact: true }).click();
  const download = page.waitForEvent('download');
  await panel.getByRole('button', { name: 'Export everything', exact: true }).click();
  const file = await (await download).path();
  await panel.getByLabel('Verify transfer file', { exact: true }).setInputFiles(file);
  await expect(panel.getByRole('status').filter({ hasText: 'matches your export' })).toBeVisible();
  await panel.getByLabel('Verify transfer file', { exact: true }).setInputFiles({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await expect(panel.getByRole('alert')).toContainText('does not match');
  await expect(panel.getByRole('status').filter({ hasText: 'matches your export' })).toHaveCount(0);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('port_v2')))).toEqual([apple]);
});

test('failed position saves retain the editor and the original saved holding', async ({ page }) => {
  await seed(page); await page.goto('/positionen');
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) { if (key === 'port_v2') throw new DOMException('Quota exceeded', 'QuotaExceededError'); return original.call(this, key, value); };
  });
  await page.getByRole('button', { name: /^Edit position:/ }).click();
  const edit = page.getByRole('dialog', { name: 'Edit position', exact: true });
  await edit.locator('#edit-pos-qty').fill('15');
  await edit.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(edit).toBeVisible();
  await expect(edit.getByRole('alert')).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('port_v2'))[0].qty)).toBe(12);
});

test('demo undo restores demo holdings without touching personal data', async ({ page }) => {
  await seed(page); await page.goto('/demo/positionen');
  const editButton = page.getByRole('button', { name: /^Edit position:/ }).first();
  await editButton.click();
  const edit = page.getByRole('dialog', { name: 'Edit position', exact: true });
  const original = await edit.locator('#edit-pos-qty').inputValue();
  await edit.locator('#edit-pos-qty').fill('42');
  await edit.getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await editButton.click();
  await expect(edit.locator('#edit-pos-qty')).toHaveValue(original);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('port_v2')))).toEqual([apple]);
});
