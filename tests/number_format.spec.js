import { test, expect } from '@playwright/test';
import { setNumberLocale, fmtNum, fmtPercent, fmtEur, fmtUsd } from '../src/lib/numfmt.js';
import { signed, signedPct } from '../src/lib/portfolio.js';
import { formatCurrency, fmtPct, fmtTkr } from '../src/lib/utils.js';

// Numbers follow the UI language. German is the DS-v2 form (decimal comma, a
// narrow no-break space before %); English and Chinese use a decimal point.
const NS = ' ';

test.describe('number formatting by language', () => {
  test.afterEach(() => setNumberLocale('en'));

  test('German: decimal comma, euro suffix, narrow space before %', () => {
    setNumberLocale('de');
    expect(fmtEur(28193)).toBe('28.193,00 €');
    expect(fmtEur(-310)).toBe('-310,00 €');
    expect(fmtEur(0)).toBe('0,00 €');
    expect(fmtPercent(52.5, 1)).toBe(`52,5${NS}%`);
    expect(signedPct(32.42)).toBe(`+32,42${NS}%`);
    expect(signedPct(-5.24)).toBe(`−5,24${NS}%`);
    expect(signedPct(0)).toBe(`0,00${NS}%`);
    expect(signed(1.5)).toBe('+1,50');
    expect(fmtNum(50, 2)).toBe('50,00');
    expect(fmtPct(1.5)).toBe(`+1,50${NS}%`);
    expect(fmtTkr(1.08123, 'fx')).toBe('1,0812');
    expect(fmtTkr(18234.5)).toBe('18.234,50');
  });

  for (const lang of ['en', 'zh']) {
    test(`${lang}: decimal point, euro prefix, no space before %`, () => {
      setNumberLocale(lang);
      expect(fmtEur(28193)).toBe('€28,193.00');
      expect(fmtEur(-310)).toBe('-€310.00');
      expect(fmtPercent(52.5, 1)).toBe('52.5%');
      expect(signedPct(32.42)).toBe('+32.42%');
      expect(signedPct(-5.24)).toBe('−5.24%');
      expect(signedPct(0)).toBe('0.00%');
      expect(signed(1.5)).toBe('+1.50');
      expect(fmtPct(1.5)).toBe('+1.50%');
      expect(fmtTkr(1.08123, 'fx')).toBe('1.0812');
      expect(fmtTkr(18234.5)).toBe('18,234.50');
    });
  }

  test('USD follows the language and is marked approximate while the rate is only the fallback', () => {
    setNumberLocale('en');
    expect(formatCurrency(100, 'USD', 1.1)).toBe('$110.00');
    expect(formatCurrency(100, 'USD', 1.1, false)).toBe('≈ $110.00');
    expect(formatCurrency(100, 'EUR', 1.1, false)).toBe('€100.00');
    setNumberLocale('de');
    expect(fmtUsd(110)).toMatch(/^110,00\s\$$/);
    expect(formatCurrency(100, 'USD', 1.1, false)).toMatch(/^≈ 110,00\s\$$/);
  });

  test('missing or broken values never print NaN', () => {
    for (const lang of ['de', 'en']) {
      setNumberLocale(lang);
      for (const bad of [null, undefined, NaN, 'abc']) {
        expect(fmtNum(bad, 2)).not.toMatch(/NaN/);
        expect(fmtEur(bad)).not.toMatch(/NaN/);
        expect(signedPct(bad)).not.toMatch(/NaN/);
      }
    }
  });
});

async function open(page, lang, path, settings = {}) {
  await page.addInitScript(([l, extra]) => localStorage.setItem('app_settings_v2', JSON.stringify({ lang: l, showTicker: false, ...extra })), [lang, settings]);
  await page.route('**/yf*/**', route => route.fulfill({ status: 503, body: '{}' }));
  await page.goto(path);
  await expect(page.locator('.contextbar')).toBeVisible();
}

for (const [lang, amount, delta, yieldPct] of [
  ['de', /28\.193,00 €/, /\+32,42 %/, /\d,\d{2} %/],
  ['en', /€28,193\.00/, /\+32\.42%/, /\d\.\d{2}%/],
  ['zh', /€28,193\.00/, /\+32\.42%/, /\d\.\d{2}%/],
]) {
  test(`demo screens write amounts and percentages in the ${lang} style`, async ({ page }) => {
    await open(page, lang, '/demo');
    // The overview's hero card carries value, day change and gain (the KPI bar is hidden there).
    const kpi = await page.locator('.s-overview__hero').innerText();
    expect(kpi).toMatch(amount);
    expect(kpi).toMatch(delta);
    expect(kpi).not.toMatch(/NaN|undefined/);
    await page.goto('/demo/dividenden');
    await expect(page.locator('.s-div__cell').first()).toBeVisible();
    expect(await page.locator('.app-shell__inner').innerText()).toMatch(yieldPct);
    // Weights and gains in the positions table use the same style.
    await page.goto('/demo/positionen');
    await expect(page.locator('.s-pos__table tbody tr').first()).toBeVisible();
    const row = await page.locator('.s-pos__table tbody tr').first().innerText();
    expect(row).toMatch(yieldPct);
    expect(row).toMatch(lang === 'de' ? /\d\.\d{3},\d{2} €/ : /€\d,\d{3}\.\d{2}/);
  });
}

for (const [lang, own, other] of [['de', ',', '.'], ['en', '.', ',']]) {
  test(`form fields use the decimal sign of the language (${lang})`, async ({ page }) => {
    await open(page, lang, '/demo');
    for (const path of ['/demo/allokation', '/demo/simulation']) {
      await page.goto(path);
      await expect(page.locator('input[data-number]').first()).toBeVisible();
      const values = await page.locator('input[data-number]').evaluateAll(els => els.map(el => el.value));
      expect(values.length, path).toBeGreaterThan(0);
      for (const value of values) expect(value, `${path} input value`).not.toContain(other);
      // The simulation starts with a return of 6 % and a savings growth with a fraction somewhere.
      if (path.endsWith('simulation')) expect(values.join(' ')).toContain(own);
    }
  });
}

test('USD is marked approximate in the UI until a live EUR/USD rate arrived', async ({ page }) => {
  await open(page, 'en', '/demo', { displayCurrency: 'USD' });
  expect(await page.locator('.s-overview__hero').innerText()).toMatch(/≈ \$\d{2},\d{3}\.\d{2}/);
});
