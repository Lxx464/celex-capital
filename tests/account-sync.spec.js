// Requires: app dev server (`npm run dev`), the Node server (`npm run server`), and a
// reachable Postgres instance with DATABASE_URL/JWT_SECRET set, per
// docs/superpowers/specs/2026-07-21-accounts-cloud-sync-design.md.
// These tests hit real /api/auth and /api/portfolio endpoints (no mocking), so they
// cannot run in isolation — they need the full stack (app + server + Postgres) up
// and BASE_URL pointed at the app.
const { test, expect } = require('@playwright/test');

// Mirrors the shape produced by src/lib/demoData.js (name/isin/wkn/type/qty/buyPrice/
// buyCost/price/priceDate/value/gainEur/gainPct) rather than a { ticker, ... } shape —
// the app's holdings model is ISIN-based, not ticker-based (see src/lib/csv.js parsers
// and src/lib/demoData.js), and PortfolioManagerPanel renders `{h.name}` per row
// (src/components/PortfolioManagerPanel.jsx:154,232), so we assert on the name text.
const DEMO_HOLDINGS = [
  {
    name: 'Apple Inc.',
    isin: 'US0378331005', wkn: '865985', type: 'Aktie',
    qty: 15, buyPrice: 148.20, buyCost: 2223.00,
    price: 195.80, priceDate: '', value: 2937.00,
    gainEur: 714.00, gainPct: 32.12,
  },
];

function uniqueEmail() {
  return `pw-test-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
}

async function seedLocalHoldings(page) {
  await page.goto('/');
  await page.evaluate((h) => localStorage.setItem('port_v2', JSON.stringify(h)), DEMO_HOLDINGS);
  await page.reload();
}

async function signUp(page, email, password) {
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  // Segmented mode toggle — text verified against AccountPanel.jsx:66-68 / t('account_signup') = 'Sign up'.
  await page.getByRole('button', { name: 'Sign up', exact: true }).click();
  await page.getByPlaceholder('Email').fill(email);
  await page.getByPlaceholder('Password').fill(password);
  // Submit button scoped to the account form to avoid colliding with the "Sign up"/"Sign in"
  // segmented-toggle buttons, which share text with the submit button in "signin" mode.
  await page.locator('form.s-account-form button[type="submit"]').click();
  // Confirms the signup succeeded and session state flipped (AccountPanel.jsx:52-54,
  // t('account_logout_btn') = 'Log out').
  await expect(page.getByText('Log out')).toBeVisible();
}

test.describe('Account sync confirm/dismiss flows', () => {
  test('sync confirm accepted: local holdings sync to account and persist to a fresh session', async ({ page, browser }) => {
    await seedLocalHoldings(page);
    const email = uniqueEmail();
    const password = 'correct-horse-battery';

    await signUp(page, email, password);

    // App.jsx's handleSessionChange (App.jsx:111-128) opens the sync-confirm modal
    // immediately once the local holdings are seen, so no reload is needed here.
    await expect(page.getByText('Sync this portfolio to your account?')).toBeVisible();

    const pushResponse = page.waitForResponse((res) => res.url().includes('/api/portfolio') && res.request().method() === 'PUT');
    // t('sync_confirm_yes') = 'Sync' (SyncConfirmModal.jsx:14, translations.js:381).
    await page.getByRole('button', { name: 'Sync', exact: true }).click();
    await pushResponse;

    // Fresh device: a brand-new browser context has no cookies or localStorage carried
    // over (unlike a second page in the same context, which would share both).
    const freshContext = await browser.newContext();
    const freshPage = await freshContext.newPage();
    await freshPage.goto('/');
    await freshPage.getByRole('button', { name: 'Settings', exact: true }).click();
    await freshPage.getByPlaceholder('Email').fill(email);
    await freshPage.getByPlaceholder('Password').fill(password);
    await freshPage.locator('form.s-account-form button[type="submit"]').click();
    await expect(freshPage.getByText('Log out')).toBeVisible();

    // This fresh context has no local holdings, so handleSessionChange (App.jsx:111-128)
    // takes the else-branch and fetches the synced remote portfolio immediately — no
    // reload needed.
    await expect(freshPage.getByText('Apple Inc.')).toBeVisible();

    await freshContext.close();
  });

  // The debounced auto-push effect (App.jsx:152-162) only fires when `syncEnabled` is
  // true, and `syncEnabled` is only set by confirmSync (App.jsx:138-148) or by the
  // no-local-holdings branch of handleSessionChange — dismissSync (App.jsx:150) never
  // sets it. So dismissing the modal here reliably prevents any auto-push.
  test('sync confirm dismissed: holdings stay local-only, no account portfolio created', async ({ page }) => {
    await seedLocalHoldings(page);
    const email = uniqueEmail();
    const password = 'correct-horse-battery';

    await signUp(page, email, password);

    await expect(page.getByText('Sync this portfolio to your account?')).toBeVisible();
    // t('sync_confirm_no') = 'Not now' (SyncConfirmModal.jsx:13, translations.js:381).
    await page.getByRole('button', { name: 'Not now', exact: true }).click();
    await expect(page.getByText('Sync this portfolio to your account?')).not.toBeVisible();

    const remote = await page.evaluate(async () => {
      const res = await fetch('/api/portfolio', { credentials: 'include' });
      return res.json();
    });
    // server/routes/portfolio.js:15 returns `null` (200) when no row exists for the user.
    expect(remote).toBeNull();
  });
});
