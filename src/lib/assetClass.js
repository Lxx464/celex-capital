import { ETF_DOMICILE } from './market';

/**
 * Asset-class classification, extracted from AssetAllocationCard so both
 * the Overview weight bar and the Allocation donut agree on the answer.
 * Returns a translation key, not a display string.
 */
const CRYPTO_NAMES = ['bitcoin', 'ethereum', 'crypto', 'solana', 'cardano', 'ripple', 'dogecoin', 'litecoin', 'polkadot', 'chainlink'];
const CRYPTO_SYMS = ['btc-usd', 'eth-usd', 'sol-usd', 'ada-usd', 'xrp-usd', 'doge-usd', 'ltc-usd'];
const ETF_NAMES = ['etf', 'etp', 'ucits', 'ishares', 'vanguard', 'xtrackers', 'amundi', 'lyxor', 'invesco', 'wisdomtree', 'spdr', 'msci', 'stoxx'];

/** Short label next to a holding's name. */
export const TAG_KEY = { asset_etf: 'tag_etf', asset_stock: 'tag_stock', asset_crypto: 'tag_crypto' };

/** One colour per asset class, whatever its share: a class that overtakes
 *  another keeps its hue, and the start page shows the same colours. */
export const CLASS_COLORS = { asset_stock: 'var(--cat-1)', asset_etf: 'var(--cat-2)', asset_crypto: 'var(--cat-3)' };

export function classifyAsset(h) {
  const name = (h.name || '').toLowerCase();
  const type = (h.type || '').toLowerCase();
  const isin = (h.isin || '').toUpperCase();
  const sym = (h.liveSymbol || h.wkn || '').toLowerCase();

  // What the broker itself says goes before a guess from the name ("Netflix" contains "etf").
  if (type === 'crypto') return 'asset_crypto';
  if (type === 'stock') return 'asset_stock';
  if (CRYPTO_NAMES.some(k => name.includes(k)) || CRYPTO_SYMS.some(k => sym.includes(k))) return 'asset_crypto';
  if (ETF_NAMES.some(k => name.includes(k)) || type === 'etf' || ETF_DOMICILE.has(isin.slice(0, 2))) return 'asset_etf';
  return 'asset_stock';
}
