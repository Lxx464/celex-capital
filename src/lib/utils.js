import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { fmtNum, fmtEur, fmtUsd, fmtPercent } from './numfmt';

/** Class joiner used by shadcn / Magic UI / Aceternity components. */
export const cn = (...inputs) => twMerge(clsx(inputs));

export const eur = n =>
  (n == null || isNaN(n) ? 0 : n).toLocaleString('de-DE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

/** `rateIsLive` false means the EUR/USD rate is the built-in fallback: the USD figure is then marked as approximate. */
export const formatCurrency = (value, currency = 'EUR', eurUsdRate = 1, rateIsLive = true) => {
  const v = value == null || isNaN(value) ? 0 : value;
  if (currency === 'USD') return (rateIsLive ? '' : '≈ ') + fmtUsd(v * (eurUsdRate || 1));
  return fmtEur(v);
};

/** A quote in the currency of its listing: euros and dollars with their sign, anything else with its code (`450,00 GBp`). */
export const formatQuote = (price, currency) => {
  if (currency === 'EUR') return fmtEur(price);
  if (currency === 'USD') return fmtUsd(price);
  return `${fmtNum(price, Math.abs(price) < 1 ? 4 : 2, { grouping: true })} ${currency || ''}`.trim();
};

/** Only http(s) links from third-party feeds may be opened or rendered. */
export const safeUrl = u => {
  try { return /^https?:$/.test(new URL(u).protocol) ? u : null; } catch { return null; }
};

export const safe = (n, fallback = 0) =>
  n == null || isNaN(n) ? fallback : n;

export function fmtTkr(v, kind) {
  if (v == null || isNaN(v)) return '—';
  if (kind === 'fx') return fmtNum(v, 4);
  if (kind === 'yield') return fmtNum(v, 3);
  const dp = Math.abs(v) >= 10 ? 2 : 4;
  return fmtNum(v, dp, { grouping: true });
}

export function fmtPct(p, always = true) {
  if (p == null || isNaN(p)) return '—';
  const sign = p > 0 ? '+' : p < 0 ? '−' : '';
  return `${sign}${fmtPercent(Math.abs(p), 2)}`;
}

export function fmtLabel(k, t) {
  if (k === '__other__') return t('r_others') || 'Sonstige';
  const s = t(k);
  if (s !== k) return s;
  if (typeof k === 'string' && k.startsWith('r_')) {
    return k.slice(2).split('_')
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }
  return k;
}

export const maskStyle = (isPrivacy) => ({
  filter: isPrivacy ? 'blur(5.5px)' : 'none',
  opacity: isPrivacy ? 0.55 : 1,
  transition: 'filter 0.22s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.22s cubic-bezier(0.4, 0, 0.2, 1)',
  userSelect: isPrivacy ? 'none' : 'auto',
  pointerEvents: isPrivacy ? 'none' : 'auto',
  display: 'inline-block'
});
