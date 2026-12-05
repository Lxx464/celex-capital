import { classifyAsset } from './assetClass';

/**
 * Data for the start-page portfolio sculpture. One pillar per position of
 * the sample portfolio; nothing here is invented:
 *   height        ∝ current market value (same scale for every pillar, from 0)
 *   costHeight    ∝ amount invested (buy cost), same scale
 *   weight        = value / total value
 * A pillar that gained stands taller than its cost core; one that lost is
 * shorter than the outline of what was invested. The pillars first stand
 * in one line by size, then regroup into one row per asset class.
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

  // Two arrangements of the same pillars; scrolling moves from one to the other.
  //   rank:  one line, largest left. No depth, so no perspective bias.
  //   group: one row per asset class, ETFs (the tallest) at the back so no
  //          row hides another; inside a row, still largest left.
  // Keeping the left-to-right order in both makes the move collision-free:
  // pillars first step back or forward into their row, then slide sideways
  // without passing each other (see pillarPosition).
  const ranked = [...pillars].sort((a, b) => b.value - a.value);
  const rankWidth = ranked.length * FOOTPRINT + (ranked.length - 1) * GAP_X;
  ranked.forEach((p, i) => { p.rank = { x: -rankWidth / 2 + FOOTPRINT / 2 + i * (FOOTPRINT + GAP_X), z: 0 }; });

  const classes = ['asset_etf', 'asset_stock', 'asset_crypto'].filter(c => pillars.some(p => p.assetClass === c));
  const rows = classes.map((assetClass, rowIndex) => {
    const members = ranked.filter(p => p.assetClass === assetClass);
    const width = members.length * FOOTPRINT + (members.length - 1) * GAP_X;
    // Camera looks from +z: row 0 (ETFs) at negative z stands at the back.
    const z = (rowIndex - (classes.length - 1) / 2) * ROW_GAP;
    members.forEach((p, i) => {
      p.group = { x: -width / 2 + FOOTPRINT / 2 + i * (FOOTPRINT + GAP_X), z };
      p.x = p.group.x;
      p.z = p.group.z;
      p.row = rowIndex;
    });
    return { assetClass, keys: members.map(p => p.key), z };
  });

  // Display order (tape, keyboard): by row, then left to right.
  const ordered = rows.flatMap(r => r.keys.map(k => pillars.find(p => p.key === k)));
  const invested = pillars.reduce((s, p) => s + p.cost, 0);
  const width = Math.max(...rows.map(r => r.keys.length)) * (FOOTPRINT + GAP_X) - GAP_X;
  const depth = classes.length * ROW_GAP;
  return {
    pillars: ordered,
    total,
    invested,
    gain: total - invested,
    rows,
    footprint: FOOTPRINT,
    width,
    rankWidth,
    depth,
    // The stone under both arrangements.
    plinth: { w: Math.max(width, rankWidth) + 1.5, d: depth + 0.9 },
  };
}

/**
 * Where a pillar stands at arrangement `t` (0 = rank line, 1 = class rows).
 * First half: straight back or forward into the row; second half: sideways
 * along the row. Order is kept in both halves, so pillars never cross.
 */
export function pillarPosition(p, t) {
  const k = Math.min(Math.max(Number(t) || 0, 0), 1);
  const ease = v => v * v * (3 - 2 * v);
  const zt = ease(Math.min(k * 2, 1));
  const xt = ease(Math.max(k * 2 - 1, 0));
  return { x: p.rank.x + (p.group.x - p.rank.x) * xt, z: p.rank.z + (p.group.z - p.rank.z) * zt };
}

/** Scroll progress → arrangement: rank line in the overview, class rows
 *  from the second phase on (the move finishes inside phase 2). */
export function arrangementAt(progress) {
  const p = Math.min(Math.max(Number(progress) || 0, 0), 1);
  const v = Math.min(Math.max((p - 0.12) / (0.46 - 0.12), 0), 1);
  return v;
}

/** The position with the largest value: the camera's detail stop. */
export function largestPillar(sculpture) {
  return sculpture.pillars.reduce((best, p) => (!best || p.value > best.value ? p : best), null);
}
