// Axis marks for the line and bar charts: round values inside the range that
// is drawn, so the lines never have to be stretched to fit the scale.
import { fmtNum, fmtPercent, isGermanNumbers } from './numfmt';

const STEPS = [1, 2, 2.5, 5, 10];

/** Round values between `min` and `max`, about `target` of them, with the decimals they need. */
export function axisTicks(min, max, target = 4) {
  const span = max - min;
  if (!Number.isFinite(span) || span <= 0) return { values: Number.isFinite(min) ? [min] : [], digits: 2 };
  const raw = span / target, power = Math.floor(Math.log10(raw)), base = 10 ** power;
  const factor = STEPS.find(s => s * base >= raw * 0.999) || 10;
  const step = factor * base;
  const digits = Math.max(0, -power + (factor === 2.5 ? 1 : 0) - (factor === 10 ? 1 : 0));
  const values = [];
  for (let k = Math.ceil(min / step - 1e-9); k * step <= max + step * 1e-9; k++) values.push(Number((k * step).toFixed(digits)) || 0);
  return { values, digits };
}

/** An amount on the axis: no cents unless the steps are that small. `28.000 €`, `$28,000`. */
export function fmtAxisMoney(value, digits, currency = 'EUR') {
  const sign = value < 0 ? '-' : '', n = fmtNum(Math.abs(value), digits, { grouping: true }), usd = currency === 'USD';
  return isGermanNumbers() ? `${sign}${n} ${usd ? '$' : '€'}` : `${sign}${usd ? '$' : '€'}${n}`;
}

/**
 * Marks for euro amounts, round in the currency on screen: `value` stays in
 * euros (the unit of the line), `label` is what the reader sees.
 */
export function moneyMarks(min, max, { currency = 'EUR', rate = 1, target } = {}) {
  const r = currency === 'USD' && rate > 0 ? rate : 1;
  const { values, digits } = axisTicks(min * r, max * r, target);
  return values.map(v => ({ value: v / r, label: fmtAxisMoney(v, digits, currency) }));
}

export function percentMarks(min, max, target) {
  const { values, digits } = axisTicks(min, max, target);
  return values.map(v => ({ value: v, label: fmtPercent(v, digits) }));
}

/** Up to `count` positions spread evenly over `length` points, first and last included. */
export function spreadIndexes(length, count = 5) {
  if (length < 1) return [];
  const n = Math.min(length, count);
  return n === 1 ? [0] : Array.from({ length: n }, (_, i) => Math.round(i * (length - 1) / (n - 1)));
}
