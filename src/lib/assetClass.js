import { ETF_DOMICILE } from './market';

/**
 * Asset-class classification, extracted from AssetAllocationCard so both
 * the Overview weight bar and the Allocation donut agree on the answer.
 * Returns a translation key, not a display string.
 */
const CRYPTO_NAMES = ['bitcoin', 'ethereum', 'crypto', 'solana', 'cardano', 'ripple', 'dogecoin', 'litecoin', 'polkadot', 'chainlink'];
const CRYPTO_SYMS = ['btc-usd', 'eth-usd', 'sol-usd', 'ada-usd', 'xrp-usd', 'doge-usd', 'ltc-usd'];
const FUND_NAMES = ['ucits', 'ishares', 'vanguard', 'xtrackers', 'amundi', 'lyxor', 'invesco', 'wisdomtree', 'spdr', 'msci', 'stoxx', 'xetra-gold', 'euwax gold'];
// Short words only on their own: "Netflix" contains "etf".
const FUND_WORDS = /(?:^|[^a-z])(?:(?:etf|etp|etc|etn)s?|ishs?|phys|physical)(?![a-z])/;

/** Most securities with an Irish or Luxembourg ISIN are funds. These are companies; the quote tells the rest. */
const COMPANIES = new Set([
  'IE000S9YS762', // Linde
  'IE00B4BNMY34', // Accenture
  'LU1778762911', // Spotify
  'IE00BTN1Y115', // Medtronic
  'IE00B8KQN827', // Eaton
  'IE00BY7QL619', // Johnson Controls
  'IE00BK9ZQ967', // Trane Technologies
  'IE00BLP1HW54', // Aon
  'IE00BKVD2N49', // Seagate
  'IE0001827041', // CRH
  'IE00BYTBXV33', // Ryanair
  'IE00BWT6H894', // Flutter
  'IE0004906560', // Kerry Group
  'IE0004927939', // Kingspan
  'IE00028FXN24', // Smurfit Westrock
  'IE00BF0L3536', // AIB Group
  'IE00BD1RP616', // Bank of Ireland
  'LU1598757687', // ArcelorMittal
  'LU2598331598', // Tenaris
  'LU0061462528', // RTL Group
  'LU1673108939', // Aroundtown
  'LU0775917882', // Grand City Properties
]);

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

  // What the broker itself says goes before a guess from the name.
  if (type === 'crypto') return 'asset_crypto';
  if (type === 'stock' || type === 'aktie') return 'asset_stock';
  if (CRYPTO_NAMES.some(k => name.includes(k)) || CRYPTO_SYMS.some(k => sym.includes(k))) return 'asset_crypto';
  if (type === 'etf' || FUND_NAMES.some(k => name.includes(k)) || FUND_WORDS.test(name)) return 'asset_etf';
  // Then the kind the quote names. Gold and other ETCs are quoted as shares, but their names say so above.
  if (h.quoteKind === 'ETF' || h.quoteKind === 'MUTUALFUND') return 'asset_etf';
  if (h.quoteKind === 'EQUITY' || COMPANIES.has(isin)) return 'asset_stock';
  return ETF_DOMICILE.has(isin.slice(0, 2)) ? 'asset_etf' : 'asset_stock';
}
