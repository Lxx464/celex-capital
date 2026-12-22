import { test, expect } from '@playwright/test';
import { toSegments } from '../src/hooks/useInsights.js';
import { CLASS_COLORS } from '../src/lib/assetClass.js';
import { buildShareData, drawShareImage, SHARE_H, SHARE_W } from '../src/lib/shareImage.js';

const label = k => k;

test('an asset class keeps its colour when it overtakes another', () => {
  const opts = { colors: CLASS_COLORS };
  const color = (map, key) => toSegments(map, label, opts).find(s => s.key === key).color;
  for (const key of ['asset_stock', 'asset_etf', 'asset_crypto']) {
    expect(color({ asset_stock: 9, asset_etf: 5, asset_crypto: 1 }, key)).toBe(CLASS_COLORS[key]);
    expect(color({ asset_stock: 1, asset_etf: 5, asset_crypto: 9 }, key)).toBe(CLASS_COLORS[key]);
  }
  expect(new Set(Object.values(CLASS_COLORS)).size).toBe(3);
});

test('segments without fixed colours are coloured by rank, the rest is grouped', () => {
  const segments = toSegments({ a: 1, b: 4, c: 3, d: 2 }, label, { limit: 2 });
  expect(segments.map(s => s.key)).toEqual(['b', 'c', '__other__']);
  expect(segments[0].color).toBe('var(--cat-1)');
  expect(segments[2]).toMatchObject({ val: 3, isOther: true });
});

/** Records what is drawn; text is measured as 0.56em per letter. */
function fakeCanvas() {
  const rects = [], texts = [], lines = [];
  const ctx = {
    font: '', beginPath() {}, arc() {}, fill() {}, stroke() {}, moveTo() {}, save() {}, restore() {},
    lineTo(x, y) { lines.push(y); },
    size() { return +/(\d+)px/.exec(this.font)[1]; },
    measureText(s) { return { width: s.length * this.size() * 0.56 }; },
    fillRect(x, y, w, h) { rects.push({ x, y, w, h }); },
    fillText(s, x, y) { texts.push({ s, x, y, right: x + this.measureText(s).width, size: this.size() }); },
  };
  return { ctx, rects, texts, lines };
}

test('the share image stays inside its frame with three asset classes and a long title', () => {
  const stocks = ['Apple', 'Allianz', 'Siemens', 'Nestlé', 'Intel'].map((name, i) => ({ name, isin: 'DE000' + i, value: 900 - i * 100 }));
  const data = buildShareData([...stocks, { name: 'iShares Core MSCI World', isin: 'IE00B4L5Y983', value: 2000 }, { name: 'Bitcoin', wkn: 'BTC-EUR', value: 500 }]);
  expect(data.classes).toHaveLength(3);
  const title = 'Meine Depot-Aufteilung';
  const { ctx, rects, texts, lines } = fakeCanvas();
  drawShareImage(ctx, data, { title, classesHead: 'Anlageklassen', positionsHead: 'Größte Positionen', rest: 'Übrige (2)', classNames: {}, footnote: 'Nur Anteile', date: 'Dezember 2026' });
  // The whole title is shown, smaller if need be, not cut with an ellipsis.
  expect(texts.find(x => x.s === title)?.right).toBeLessThanOrEqual(SHARE_W - 96);
  const bars = rects.filter(r => r.h === 6);
  expect(bars.length).toBeGreaterThanOrEqual(12);
  const footer = Math.max(...lines);
  expect(footer).toBe(SHARE_H - 130);
  expect(Math.max(...bars.map(r => r.y + r.h))).toBeLessThanOrEqual(footer - 24);
});
