import { test, expect } from '@playwright/test';
import { fetchHistory, clearHistoryCache } from '../src/lib/market.js';

const chart = { chart: { result: [{ timestamp: [1, 2], indicators: { quote: [{ close: [1.1, 1.2] }] }, meta: { currency: 'USD' } }] } };

test('histories are fetched once per symbol and range, failures are retried', async () => {
  const calls = [];
  let fail = false;
  const original = globalThis.fetch;
  globalThis.fetch = async url => { calls.push(url); return fail ? { ok: false } : { ok: true, json: async () => chart }; };
  try {
    clearHistoryCache();
    const [a, b] = await Promise.all([fetchHistory('EURUSD=X', '1y'), fetchHistory('EURUSD=X', '1y')]);
    expect(a).toBe(b);                       // one request for two concurrent callers
    expect(await fetchHistory('EURUSD=X', '1y')).toBe(a);
    expect(calls).toHaveLength(1);
    await fetchHistory('EURUSD=X', '3mo');   // another range is another request
    expect(calls).toHaveLength(2);
    fail = true;
    expect(await fetchHistory('EURCHF=X', '1y')).toBeNull();
    fail = false;
    expect((await fetchHistory('EURCHF=X', '1y')).closes).toEqual([1.1, 1.2]);
    expect(calls).toHaveLength(4);
  } finally {
    globalThis.fetch = original;
    clearHistoryCache();
  }
});
