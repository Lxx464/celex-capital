import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { DEFAULT_DEPOT, DEMO_DEPOTS } from '../src/data/demoDepots';
import { demoDividends } from '../src/data/demoDepotDividends';
import { DEMO_DIVIDENDS, DEMO_HOLDINGS, getDemoHistoryData } from '../src/data/demoData';
import { makeDemoJournal } from '../src/lib/journal';
import { fmtEur, fmtInput, fmtPercent, setNumberLocale } from '../src/lib/numfmt';
import { DEPOT_HUB } from './broker-help-paths.js';

const sum = (list, key) => list.reduce((total, x) => total + x[key], 0);

/** ISIN check digit (ISO 6166): letters as two digits, then Luhn. */
const validIsin = isin => {
  const digits = [...isin].map(c => parseInt(c, 36)).join('');
  const luhn = [...digits].reverse().reduce((total, d, i) => { const n = Number(d) * (i % 2 ? 2 : 1); return total + (n > 9 ? n - 9 : n); }, 0);
  return /^[A-Z]{2}[A-Z0-9]{9}\d$/.test(isin) && luhn % 10 === 0;
};

test('the default demo is unchanged', () => {
  expect(DEMO_DEPOTS[0]).toEqual({ id: DEFAULT_DEPOT, holdings: DEMO_HOLDINGS, swing: 1 });
  expect(demoDividends(DEFAULT_DEPOT)).toBe(DEMO_DIVIDENDS);
  expect(sum(DEMO_HOLDINGS, 'value')).toBeCloseTo(28193, 2);
  expect(makeDemoJournal()).toEqual(makeDemoJournal(28193));
  expect(makeDemoJournal().snapshots.map(s => s.value)).toEqual([24000, 26000, 28193]);
});

test('the further sample portfolios add up', () => {
  expect(DEMO_DEPOTS.map(d => d.id)).toEqual(['mix', 'etf-depot', 'dividendendepot', 'tech-depot']);
  for (const { id, holdings, swing } of DEMO_DEPOTS.slice(1)) {
    for (const h of holdings) {
      expect(h.value, h.name).toBeCloseTo(h.qty * h.price, 2);
      expect(h.gainEur, h.name).toBeCloseTo(h.value - h.buyCost, 2);
      if (h.type !== 'Crypto') expect(validIsin(h.isin), h.name + ' ' + h.isin).toBe(true);
    }
    expect(new Set(holdings.map(h => h.name)).size).toBe(holdings.length);
    const total = sum(holdings, 'value');
    expect(makeDemoJournal(total).snapshots.at(-1).value, id).toBe(total);
    expect(getDemoHistoryData('1y', total, swing).at(-1).val, id).toBe(total);
    expect(getDemoHistoryData('1y', total, swing).every(p => p.val > 0), id).toBe(true);
    for (const d of demoDividends(id)) {
      const h = holdings.find(x => x.isin === d.isin);
      expect(d.annualTotal, d.name).toBeCloseTo(h.qty * d.annualDiv, 2);
      expect(d.divYield, d.name).toBeGreaterThan(0);
      expect(d.divYield, d.name).toBeLessThan(0.08);
    }
  }
});

test('the overview pages show the figures of the demo', () => {
  for (const lang of ['de', 'en']) {
    setNumberLocale(lang);
    const html = fs.readFileSync(`.${DEPOT_HUB[lang]}index.html`, 'utf8').replace(/&amp;/g, '&');
    for (const { id, holdings } of DEMO_DEPOTS) {
      const total = sum(holdings, 'value'), sorted = [...holdings].sort((a, b) => b.value - a.value);
      const row = html.match(new RegExp(`<tr data-depot="${id}">.*</tr>`))[0];
      const cells = html => [...html.matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/g)].map(m => m[1]);
      expect(cells(row).slice(1), id).toEqual([String(holdings.length), fmtEur(total), fmtPercent(sorted[0].value / total * 100, 1), fmtEur(sum(demoDividends(id), 'annualTotal'))]);
      const section = html.slice(html.indexOf(`<h2 id="${id}">`)).split('<h2')[1];
      const rows = [...section.slice(section.indexOf('<tbody>')).matchAll(/<tr>.*<\/tr>/g)].map(m => cells(m[0]));
      expect(rows, id).toEqual(sorted.map(h => [h.name, fmtInput(h.qty), fmtEur(h.price), fmtEur(h.value), fmtPercent(h.value / total * 100, 1)]));
      expect(section).toContain(`href="${lang === 'en' ? '/en' : ''}/demo${id === DEFAULT_DEPOT ? '' : '/' + id}"`);
    }
  }
  setNumberLocale('en');
});
