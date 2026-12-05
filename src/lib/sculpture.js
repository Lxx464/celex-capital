import { classifyAsset } from './assetClass';

/**
 * Data for the start-page portfolio sculpture. One pillar per position of
 * the sample portfolio; nothing here is invented:
 *   height        ∝ current market value (same scale for every pillar, from 0)
 *   costHeight    ∝ amount invested (buy cost), same scale
 *   weight        = value / total value
 * A pillar that gained stands taller than its cost core; one that lost is
 * shorter than the outline of what was invested. Rows group asset classes.
 */
export const MAX_HEIGHT = 3.2;
const FOOTPRINT = 0.62;
const GAP_X = 0.36;
const ROW_GAP = 1.25;

export function buildSculpture(holdings) {
  const list = (holdings || []).filter(h => Number(h.value) > 0);
  const total = list.reduce((sum, h) => sum + Number(h.value), 0);
  if (!list.length || !(total > 0)) return { pillars: [], total: 0, invested: 0, gain: 0, rows: [] };
  const maxValue = Math.max(...list.map(h => Math.max(Number(h.value), Number(h.buyCost) || 0)));
  const scale = MAX_HEIGHT / maxValue;

  const pillars = list.map(h => {
    const value = Number(h.value);
    const cost = Number(h.buyCost) || 0;
    const gain = value - cost;
    return {
      key: h.isin || h.name,
      name: h.name,
      isin: h.isin || '',
      assetClass: classifyAsset(h),
      value,
      cost,
      gain,
      gainPct: cost > 0 ? gain / cost * 100 : 0,
      weight: value / total * 100,
      height: value * scale,
      costHeight: cost * scale,
    };
  });

  // ETFs stand in the back row (they are the broadest and tallest blocks),
  // single stocks in front. Inside a row, largest first from the centre out,
  // so the silhouette rises towards the middle.
  const classes = ['asset_etf', 'asset_stock', 'asset_crypto'].filter(c => pillars.some(p => p.assetClass === c));
  const rows = classes.map((assetClass, rowIndex) => {
    const members = pillars.filter(p => p.assetClass === assetClass).sort((a, b) => b.value - a.value);
    const centred = [];
    members.forEach((p, i) => (i % 2 ? centred.push(p) : centred.unshift(p)));
    const width = centred.length * FOOTPRINT + (centred.length - 1) * GAP_X;
    // Camera looks from +z: row 0 (ETFs) at negative z stands at the back.
    const z = (rowIndex - (classes.length - 1) / 2) * ROW_GAP;
    centred.forEach((p, i) => {
      p.x = -width / 2 + FOOTPRINT / 2 + i * (FOOTPRINT + GAP_X);
      p.z = z;
      p.row = rowIndex;
    });
    return { assetClass, keys: centred.map(p => p.key), z };
  });

  // Display order (tape, keyboard): by row, then left to right.
  const ordered = rows.flatMap(r => r.keys.map(k => pillars.find(p => p.key === k)));
  const invested = pillars.reduce((s, p) => s + p.cost, 0);
  return {
    pillars: ordered,
    total,
    invested,
    gain: total - invested,
    rows,
    footprint: FOOTPRINT,
    width: Math.max(...rows.map(r => r.keys.length)) * (FOOTPRINT + GAP_X) - GAP_X,
    depth: classes.length * ROW_GAP,
  };
}

/** The position with the largest value: the camera's detail stop. */
export function largestPillar(sculpture) {
  return sculpture.pillars.reduce((best, p) => (!best || p.value > best.value ? p : best), null);
}
