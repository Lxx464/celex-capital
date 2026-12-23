import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { activateAccount, deleteAccount, renameAccount } from '../src/lib/accounts.js';
import { SEO_ROUTES, renderRoute } from '../scripts/seo-prerender.mjs';
import { TRANSLATIONS } from '../src/data/translations.js';

/** Behaves like localStorage: the entries are its own keys. `refuse` lets the first write of one key fail. */
function memory(entries = {}, refuse = null) {
  const store = { ...entries }, hidden = value => ({ value, enumerable: false });
  return Object.defineProperties(store, {
    getItem: hidden(k => Object.hasOwn(store, k) ? store[k] : null),
    setItem: hidden((k, v) => { if (k === refuse) { refuse = null; throw new Error('full'); } store[k] = String(v); }),
    removeItem: hidden(k => { delete store[k]; }),
  });
}
const rows = name => JSON.stringify([{ name, qty: 1, price: 2, value: 2, buyCost: 1 }]);
const state = () => ({ active: 'a', accounts: [{ id: 'a', name: '', data: {} }, { id: 'b', name: 'B', data: { port_v2: rows('second') } }] });

test('renaming changes only the name and refuses an empty one', () => {
  const storage = memory({ port_v2: rows('first') });
  const next = renameAccount(state(), 'b', '  Rente ', storage);
  expect(next.accounts[1]).toEqual({ id: 'b', name: 'Rente', data: { port_v2: rows('second') } });
  expect(storage.getItem('port_v2')).toBe(rows('first'));
  expect(() => renameAccount(state(), 'b', '   ', storage)).toThrow();
  expect(() => renameAccount(state(), 'x', 'Name', storage)).toThrow();
});

test('deleting another portfolio leaves the open one alone', () => {
  const storage = memory({ port_v2: rows('first') });
  expect(deleteAccount(state(), 'b', storage).accounts.map(a => a.id)).toEqual(['a']);
  expect(storage.getItem('port_v2')).toBe(rows('first'));
});

test('deleting the open portfolio loads the next one and keeps nothing of the old', () => {
  const storage = memory({ port_v2: rows('first') });
  const next = deleteAccount(state(), 'a', storage);
  expect(next.active).toBe('b');
  expect(storage.getItem('port_v2')).toBe(rows('second'));
  expect(JSON.stringify(next) + storage.getItem('celex_accounts_v1')).not.toContain('first');
});

test('the last portfolio cannot be deleted, and a full storage changes nothing', () => {
  const storage = memory({ port_v2: rows('first') });
  expect(() => deleteAccount({ active: 'a', accounts: [{ id: 'a', name: '', data: {} }] }, 'a', storage)).toThrow();
  const full = memory({ port_v2: rows('first') }, 'port_v2');
  expect(() => deleteAccount(state(), 'a', full)).toThrow('full');
  expect(full.getItem('port_v2')).toBe(rows('first'));
  expect(full.getItem('celex_accounts_v1')).toBeNull();
  // Switching still works afterwards.
  expect(activateAccount(state(), 'b', full).accounts[0].data.port_v2).toBe(rows('first'));
});

const graph = html => JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
const questions = html => graph(html).find(g => g['@type'] === 'FAQPage')?.mainEntity.map(q => [q.name, q.acceptedAnswer.text]);
const visible = lang => [1, 2, 3, 4].map(n => [TRANSLATIONS[lang]['faq_q' + n], TRANSLATIONS[lang]['faq_a' + n]]);

test('only the start pages carry the FAQ markup, with the questions people see there', () => {
  const html = fs.readFileSync('index.html', 'utf8');
  expect(questions(html)).toEqual(visible('de'));
  for (const route of SEO_ROUTES) expect(questions(renderRoute(html, route)), route.path).toEqual(route.path === '/en' ? visible('en') : undefined);
});

test('every prerendered page has a text of its own without JavaScript', () => {
  const html = fs.readFileSync('index.html', 'utf8'), seen = new Map();
  const fallback = out => out.slice(out.indexOf('<div id="app-fallback">'), out.indexOf('</div></div>')).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  for (const route of [null, ...SEO_ROUTES]) {
    const text = fallback(route ? renderRoute(html, route) : html), path = route?.path || '/';
    expect(text.length, path).toBeGreaterThan(300);
    expect(seen.has(text), `${path} repeats ${seen.get(text)}`).toBe(false);
    seen.set(text, path);
  }
});
