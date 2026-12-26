import { test, expect } from '@playwright/test';
import { TRANSLATIONS } from '../src/data/translations';
import { routeText } from '../scripts/route-text.mjs';

test('contact notice discloses Resend Inbox processing in all translations and the German fallback', () => {
  for (const lang of ['de', 'en', 'zh']) {
    const text = TRANSLATIONS[lang].privacy_s5_p;
    for (const value of ['noreply@mail.celexstrategy.com', 'support@celexstrategy.com', 'info@celexstrategy.com', 'luca-b1@gmx.net', 'GMX', 'Resend', 'Anthropic', 'TypeSafe', 'https://resend.com/security/gdpr', 'https://resend.com/legal/dpa', 'https://resend.com/legal/subprocessors']) {
      expect(text, lang).toContain(value);
    }
    expect(text.match(/30\s*(?:Tage[n]?|days|天)/g), lang).toHaveLength(2);
  }
  const fallback = routeText('/datenschutz');
  expect(fallback).toContain('Anthropic');
  expect(fallback).toContain('<a href="mailto:support@celexstrategy.com">support@celexstrategy.com</a>');
  expect(fallback).toContain('<a href="https://resend.com/legal/dpa">https://resend.com/legal/dpa</a>');
});

test('contact notice renders in German and English without changing the feedback channel', async ({ page }) => {
  await page.goto('/datenschutz');
  const body = page.locator('.reader-style');
  await expect(body).toContainText('Anthropic');
  await expect(body.getByRole('link', { name: 'support@celexstrategy.com' }).first()).toHaveAttribute('href', 'mailto:support@celexstrategy.com');
  await expect(body.getByRole('link', { name: 'https://resend.com/legal/dpa' })).toHaveAttribute('href', 'https://resend.com/legal/dpa');
  const before = await body.innerText();
  await page.locator('.legal-lang button').click();
  await expect(body).toContainText('Anthropic');
  await expect(body).toContainText('info@celexstrategy.com');
  await expect(body).not.toHaveText(before);
  await expect(body.getByRole('link', { name: 'https://resend.com/legal/dpa' })).toHaveAttribute('href', 'https://resend.com/legal/dpa');
});


test.describe('legal pages and modal', () => {
  test('direct navigation to /impressum opens imprint modal', async ({ page }) => {
    await page.goto('/impressum');
    await expect(page.locator('.reader-style')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('.dialog__head')).toContainText(/Impressum|Imprint/i);
    await expect(page.locator('.reader-style')).toContainText('§ 5 DDG');
    await expect(page.locator('.reader-style')).toContainText('Luca Brandt');
    await expect(page.locator('.reader-style')).toContainText('Eichenweg 29');
    await expect(page.locator('.reader-style')).toContainText('50259 Pulheim');
    await expect(page.locator('.reader-style')).toContainText('luca-b1@gmx.net');
  });

  test('switching tabs inside legal modal updates view and URL', async ({ page }) => {
    await page.goto('/impressum');
    await expect(page.locator('.reader-style')).toBeVisible();

    // Click Datenschutz tab
    const privacyTab = page.locator('.legal-tab-btn', { hasText: /Datenschutz|Privacy/i });
    await privacyTab.click();
    await expect(page).toHaveURL(/\/datenschutz/);
    await expect(page.locator('.reader-style')).toContainText(/DSGVO|GDPR/i);
    await expect(page.locator('.reader-style')).toContainText('TDDDG');

    // Click Nutzungsbedingungen tab
    const termsTab = page.locator('.legal-tab-btn', { hasText: /Nutzungsbedingungen|Terms/i });
    await termsTab.click();
    await expect(page).toHaveURL(/\/terms/);
    await expect(page.locator('.reader-style')).toContainText(/Anlageberatung|Financial.*Advice/i);

    // Switch back to Impressum tab
    const imprintTab = page.locator('.legal-tab-btn', { hasText: /Impressum|Imprint/i });
    await imprintTab.click();
    await expect(page).toHaveURL(/\/impressum/);
    await expect(page.locator('.reader-style')).toContainText('§ 5 DDG');
  });

  test('direct navigation to /datenschutz opens privacy modal directly', async ({ page }) => {
    await page.goto('/datenschutz');
    await expect(page.locator('.reader-style')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('.dialog__head')).toContainText(/Datenschutz|Privacy/i);
    await expect(page.locator('.reader-style')).toContainText(/Speicherung im Browser|Storage in your browser/i);
  });

  test('direct navigation to /terms opens terms modal directly', async ({ page }) => {
    await page.goto('/terms');
    await expect(page.locator('.reader-style')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('.dialog__head')).toContainText(/Nutzungsbedingungen|Terms/i);
  });

  test('the terms keep the liability that cannot be excluded, in both languages', async ({ page }) => {
    await page.goto('/terms');
    const text = page.locator('.reader-style');
    await expect(text).toContainText(/unbeschränkt bei Vorsatz und grober Fahrlässigkeit|without limitation for intent and gross negligence/);
    await expect(text).toContainText('Produkthaftungsgesetz');
    await expect(text).not.toContainText(/Wir haften nicht|accept no liability/);
    await page.locator('.legal-lang button').click();
    await expect(text).toContainText('Produkthaftungsgesetz');
    await expect(text).not.toContainText(/Wir haften nicht|accept no liability/);
  });

  test('closing modal restores original URL', async ({ page }) => {
    await page.goto('/impressum');
    await expect(page.locator('.reader-style')).toBeVisible();
    await page.locator('.dialog__head button[aria-label="Schließen"], .dialog__head button[aria-label="Close"]').click();
    await expect(page.locator('.reader-style')).not.toBeVisible();
    await expect(page).toHaveURL(/^http:\/\/[^/]+\/?$/);
  });

  test('footer contains direct legal links in the bottom bar', async ({ page }) => {
    await page.goto('/');
    const imprintLink = page.locator('.cx-footer a[href="/impressum"]').first();
    await expect(imprintLink).toBeVisible();
    const privacyLink = page.locator('.cx-footer a[href="/datenschutz"]').first();
    await expect(privacyLink).toBeVisible();
    const termsLink = page.locator('.cx-footer a[href="/terms"]').first();
    await expect(termsLink).toBeVisible();
  });
});
