export const ASSET_CLASSES = ['asset_stock', 'asset_etf', 'asset_crypto'];
export const validTargets = values => values && ASSET_CLASSES.every(key => Number.isFinite(values[key]) && values[key] >= 0 && values[key] <= 100) && Math.abs(ASSET_CLASSES.reduce((s, key) => s + values[key], 0) - 100) < 0.005;
export function targetAllocation(holdings, targets, classify) {
  const total = holdings.reduce((sum, h) => sum + Math.max(0, Number(h.value) || 0), 0);
  return ASSET_CLASSES.map(key => {
    const value = holdings.filter(h => classify(h) === key).reduce((sum, h) => sum + Math.max(0, Number(h.value) || 0), 0);
    const actual = total > 0 ? value / total * 100 : 0;
    return { key, actual, target: targets[key], delta: actual - targets[key], adjustment: total * targets[key] / 100 - value };
  });
}
