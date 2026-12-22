import { test, expect } from '@playwright/test';

test.describe('Position actions & share card', () => {
  test('allows editing and deleting a position, and opening share card', async ({ page }) => {
    // 1) Go to Demo Positions
    await page.goto('/en/demo/positionen');
    await expect(page.locator('.s-pos__table')).toBeVisible();

    // 2) Open Share Card modal
    const shareBtn = page.locator('.s-pos__share').first();
    await expect(shareBtn).toBeVisible();
    await shareBtn.click();

    const shareModal = page.getByRole('dialog', { name: /share|teilen/i });
    await expect(shareModal).toBeVisible();
    await expect(page.getByRole('button', { name: /kopieren|copy/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /PNG|speichern|save/i })).toBeVisible();

    // Close share modal
    await page.keyboard.press('Escape');
    await expect(shareModal).not.toBeVisible();

    // 3) Edit a position
    const editBtn = page.getByRole('button', { name: /^Position bearbeiten:|^Edit position:/i }).first();
    await expect(editBtn).toBeVisible();
    await editBtn.click();

    const editDialog = page.getByRole('dialog', { name: /position bearbeiten|edit position/i });
    await expect(editDialog).toBeVisible();

    // Fill new shares
    const qtyInput = editDialog.locator('#edit-pos-qty');
    await qtyInput.fill('42');
    await editDialog.getByRole('button', { name: /speichern|save/i }).click();

    await expect(editDialog).not.toBeVisible();
    await expect(page.locator('.s-pos__table')).toContainText('42.00');

    // 4) Delete a position
    const delBtn = page.getByRole('button', { name: /^Position löschen:|^Delete position:/i }).first();
    await expect(delBtn).toBeVisible();
    await delBtn.click();

    const delDialog = page.getByRole('dialog', { name: /position löschen|delete position/i });
    await expect(delDialog).toBeVisible();
    await delDialog.getByRole('button', { name: /löschen|remove|delete/i }).click();

    await expect(delDialog).not.toBeVisible();
  });
});
