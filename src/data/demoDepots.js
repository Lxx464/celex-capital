import { DEMO_HOLDINGS } from './demoData';

/**
 * The sample portfolios of the demo. Each has its own address
 * (/demo/etf-depot, /en/demo/etf-depot, hooks/useRoute.js) and is described
 * on the static pages beispieldepots/ and en/sample-portfolios/
 * (tests/demo_depots_math.spec.js keeps their figures equal to these).
 *
 * `mix` is the original demo at /demo. The prices of the others are rounded
 * quotes in EUR from 22 December 2026; quantities and buy prices are made up.
 * Their payouts are in demoDepotDividends.js, which only the screens that show
 * dividends load.
 */
export const DEFAULT_DEPOT = 'mix';

/** name, ISIN, WKN, type, quantity, buy price, price (EUR) */
const ETF_ROWS = [
  ['Xtrackers MSCI World UCITS ETF', 'IE00BJ0KDQ92', 'A1XB5U', 'ETF', 165, 104.80, 142.50],
  ['iShares Core MSCI EM IMI UCITS ETF', 'IE00BKM4GZ66', 'A111X9', 'ETF', 130, 33.10, 44.03],
  ['iShares STOXX Europe 600 UCITS ETF', 'DE0002635307', '263530', 'ETF', 62, 54.60, 64.50],
  ['iShares Core Global Aggregate Bond UCITS ETF', 'IE00BDBRDM35', 'A2H6ZT', 'ETF', 1200, 4.96, 4.89],
];
const DIVIDEND_ROWS = [
  ['Vanguard FTSE All-World High Dividend Yield UCITS ETF', 'IE00B8GKDB10', 'A1T8FV', 'ETF', 140, 66.20, 82.60],
  ['Münchener Rück AG', 'DE0008430026', '843002', 'Aktie', 8, 492.00, 590.00],
  ['Deutsche Telekom AG', 'DE0005557508', '555750', 'Aktie', 160, 25.40, 28.87],
  ['Coca-Cola Company', 'US1912161007', '850663', 'Aktie', 55, 60.30, 87.10],
  ['Johnson & Johnson', 'US4781601046', '853260', 'Aktie', 18, 146.20, 237.70],
  ['Procter & Gamble', 'US7427181091', '852062', 'Aktie', 24, 159.80, 162.50],
  ['Realty Income Corporation', 'US7561091049', '899744', 'Aktie', 75, 53.40, 55.00],
  ['BASF SE', 'DE000BASF111', 'BASF11', 'Aktie', 60, 46.30, 49.94],
];
const TECH_ROWS = [
  ['Alphabet Inc.', 'US02079K3059', 'A14Y6F', 'Aktie', 35, 158.40, 270.80],
  ['Amazon.com Inc.', 'US0231351067', '906866', 'Aktie', 20, 196.20, 254.90],
  ['ASML Holding N.V.', 'NL0010273215', 'A1J4U4', 'Aktie', 3, 655.00, 1254.00],
  ['Infineon Technologies AG', 'DE0006231004', '623100', 'Aktie', 70, 34.20, 48.68],
  ['Bitcoin', '', '', 'Crypto', 0.06, 61200, 44450],
  ['PayPal Holdings Inc.', 'US70450Y1038', 'A14R7U', 'Aktie', 40, 66.80, 51.95],
];

const cents = n => Math.round(n * 100) / 100;

const holding = ([name, isin, wkn, type, qty, buyPrice, price]) => {
  const buyCost = cents(qty * buyPrice), value = cents(qty * price);
  return { name, isin, wkn, type, qty, buyPrice, buyCost, price, priceDate: '', value, gainEur: cents(value - buyCost), gainPct: cents((value - buyCost) / buyCost * 100) };
};

/** `swing` scales the ups and downs of the sample history: broad funds move less than a few tech stocks. */
const depot = (id, rows, swing) => ({ id, holdings: rows.map(holding), swing });

export const DEMO_DEPOTS = [
  { id: DEFAULT_DEPOT, holdings: DEMO_HOLDINGS, swing: 1 },
  depot('etf-depot', ETF_ROWS, 0.7),
  depot('dividendendepot', DIVIDEND_ROWS, 0.6),
  depot('tech-depot', TECH_ROWS, 2),
];

export const demoDepot = id => DEMO_DEPOTS.find(d => d.id === id) || DEMO_DEPOTS[0];
