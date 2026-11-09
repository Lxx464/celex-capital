import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const source = await readFile(new URL('../src/lib/usageAnalytics.js', import.meta.url), 'utf8');
const { trackUsage } = await import(`data:text/javascript,${encodeURIComponent(source)}`);
function environment({ host = 'celexstrategy.com', disabled = false, dnt, tracker = true } = {}) {
  const sent = [], timers = [];
  globalThis.window = {
    location: { hostname: host }, navigator: { doNotTrack: dnt },
    localStorage: { getItem: () => disabled ? '1' : null },
    setTimeout: callback => timers.push(callback),
    umami: tracker ? { track: callback => sent.push(callback({ hostname: host, website: 'test', language: 'en', screen: '100x100', url: '/?secret=Apple', title: 'private €1000', referrer: 'secret', data: { qty: 10 } })) } : undefined,
  };
  return { sent, timers };
}
test('only fixed event names and non-financial metadata are sent', () => {
  const { sent } = environment();
  trackUsage('demo_started'); trackUsage('portfolio_import_completed'); trackUsage('private-name'); trackUsage('__proto__');
  assert.deepEqual(sent, [
    { hostname: 'celexstrategy.com', website: 'test', language: 'en', screen: '100x100', name: 'demo_started', url: '/demo', title: 'Celex demo', referrer: '' },
    { hostname: 'celexstrategy.com', website: 'test', language: 'en', screen: '100x100', name: 'portfolio_import_completed', url: '/', title: 'Celex portfolio', referrer: '' },
  ]);
});
test('preview hosts, opt-out, DNT and unavailable storage send nothing', () => {
  for (const options of [{host:'localhost'}, {host:'preview.celexstrategy.com'}, {disabled:true}, {dnt:'1'}, {dnt:'yes'}]) {
    const { sent, timers } = environment(options); trackUsage('demo_started');
    assert.equal(sent.length, 0); assert.equal(timers.length, 0);
  }
  const { sent } = environment(); window.localStorage.getItem = () => { throw Error('blocked'); };
  trackUsage('demo_started'); assert.equal(sent.length, 0);
});
test('delayed tracker sends once; queued events respect later opt-out', () => {
  const { sent, timers } = environment({tracker:false}); trackUsage('demo_started');
  window.umami = { track: cb => sent.push(cb({})) }; timers.shift()(); assert.equal(sent.length, 1); assert.equal(timers.length, 0);
  const pending = environment({tracker:false}); trackUsage('demo_started');
  window.localStorage.getItem = () => '1'; window.umami = { track: cb => pending.sent.push(cb({})) };
  pending.timers.shift()(); assert.equal(pending.sent.length, 0); assert.equal(pending.timers.length, 0);
});
test('blocked tracker has bounded retries and failed sends never throw', async () => {
  const { sent, timers } = environment({tracker:false}); trackUsage('demo_started');
  let count = 0; while (timers.length) { timers.shift()(); count++; } assert.equal(count, 29); assert.equal(sent.length, 0);
  environment(); window.umami.track = () => { throw Error('blocked'); }; assert.doesNotThrow(() => trackUsage('demo_started'));
  window.umami.track = () => Promise.reject(Error('offline')); trackUsage('demo_started'); await new Promise(resolve => setImmediate(resolve));
});
