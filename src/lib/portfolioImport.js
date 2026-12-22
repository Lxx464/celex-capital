import { holdingKey, importDiff } from './analysis';

export function combineHoldings(previous, incoming, mode) {
  if (mode !== 'add') return incoming;
  const rows = new Map(previous.map(h => [holdingKey(h), h]));
  incoming.forEach(h => {
    const before = rows.get(holdingKey(h));
    if (!before) { rows.set(holdingKey(h), h); return; }
    // One part without a buy price leaves the cost of the whole position unknown.
    const qty = before.qty + h.qty, buyCost = (before.buyCost > 0 || !before.qty) && h.buyCost > 0 ? before.buyCost + h.buyCost : 0;
    const value = qty * h.price, gainEur = buyCost ? value - buyCost : 0;
    rows.set(holdingKey(h), { ...before, ...h, qty, buyCost, buyPrice: qty ? buyCost / qty : 0, value, gainEur, gainPct: buyCost ? gainEur / buyCost * 100 : 0 });
  });
  return [...rows.values()];
}

export function compareHoldings(previous, next) {
  const old = new Map(previous.map(h => [holdingKey(h), h]));
  return importDiff(previous, next).map(h => {
    const before = old.get(holdingKey(h)), removed = h.change === 'removed';
    const beforeQty = before?.qty || 0, afterQty = removed ? 0 : h.qty;
    return { ...h, beforeQty, afterQty, deltaQty: afterQty - beforeQty, beforeValue: before?.value || 0, afterValue: removed ? 0 : h.value };
  });
}

export const validIdentifier = value => typeof value === 'string' && (value === '' || /^[A-Z]{2}[A-Z0-9]{9}[0-9]$/.test(value));
export const validQuoteSymbol = value => typeof value === 'string' && (value === '' || /^[A-Z0-9^][A-Z0-9.^=/-]{0,23}$/.test(value));
export function validCorrections(profiles) {
  return !!profiles && typeof profiles === 'object' && !Array.isArray(profiles) && Object.keys(profiles).length <= 100 && Object.entries(profiles).every(([source, mappings]) => source.length <= 100 && mappings && typeof mappings === 'object' && !Array.isArray(mappings) && Object.keys(mappings).length <= 2000 && Object.entries(mappings).every(([key, value]) => key.length <= 200 && value && validIdentifier(value.isin) && validQuoteSymbol(value.quoteSymbol)));
}

export function correctedRows(rows, profiles, source) {
  if (!validCorrections(profiles)) return rows;
  return rows.map(h => {
    const mapping = Object.hasOwn(profiles, source) && Object.hasOwn(profiles[source], holdingKey(h)) ? profiles[source][holdingKey(h)] : null;
    return mapping ? { ...h, ...mapping } : h;
  });
}

export function importSource(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  const header = lines.find(line => /Open Positions,Header|Positions,Header/.test(line)) || lines.find(line => /isin|symbol|name|bezeichnung|holding|produkt|titel|wpnr|wpkurs|bez1|kwww/i.test(line)) || lines[0];
  let hash = 2166136261;
  for (const char of header.trim()) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return 'csv-' + (hash >>> 0).toString(16);
}
