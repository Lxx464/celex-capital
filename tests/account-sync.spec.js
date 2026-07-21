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

    // The sync-confirm modal is only triggered from App.jsx's mount-time getSession()
    // check (App.jsx:111-126), not from the interactive signup call — so reload to let
    // that check find the now-set session cookie alongside the still-present local holdings.
    await page.reload();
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

    // Interactive login (like interactive signup) only updates session state — it does not
    // fetch the remote portfolio (that only happens in App.jsx's mount-time getSession()
    // else-branch, App.jsx:117-124). Reload so that mount check runs with the session
    // cookie now set and no local holdings, pulling the synced portfolio down.
    await freshPage.reload();
    await expect(freshPage.getByText('Apple Inc.')).toBeVisible();

    await freshContext.close();
  });

  // KNOWN RISK (flagged during Task 10 static review, not fixed here — Code
  // Organization restricts this task to tests/account-sync.spec.js only):
  // App.jsx's debounced auto-push effect (App.jsx:142-151) fires whenever
  // `session && holdings && !syncConfirmOpen`, which becomes true immediately after
  // `signUp()` above (syncConfirmOpen defaults to false — it's only set true by the
  // mount-time getSession() check, not by the interactive signup path). That means the
  // portfolio may already be auto-pushed to the server ~2s after signup, independently
  // of whatever the user does with the sync-confirm modal shown post-reload. If that
  // race resolves before this test's assertion runs, this test can fail even though the
  // user explicitly dismissed the modal — that would indicate a real gap in Task 9's
  // confirm/dismiss wiring (interactive signup should arguably suppress the auto-push
  // until the confirm decision is made), not a flaw in this test's selectors.
  test('sync confirm dismissed: holdings stay local-only, no account portfolio created', async ({ page }) => {
    await seedLocalHoldings(page);
    const email = uniqueEmail();
    const password = 'correct-horse-battery';

    await signUp(page, email, password);

    await page.reload();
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
