// Sample portfolio for demo mode — real ISINs so live-price refresh works
export const DEMO_HOLDINGS = [
  {
    name: 'iShares Core MSCI World ETF',
    isin: 'IE00B4L5Y983', wkn: 'A0RPWH', type: 'ETF',
    qty: 45, buyPrice: 82.50, buyCost: 3712.50,
    price: 118.40, priceDate: '', value: 5328.00,
    gainEur: 1615.50, gainPct: 43.51,
  },
  {
    name: 'Vanguard FTSE All-World ETF',
    isin: 'IE00B3RBWM25', wkn: 'A1JX52', type: 'ETF',
    qty: 20, buyPrice: 89.20, buyCost: 1784.00,
    price: 122.15, priceDate: '', value: 2443.00,
    gainEur: 659.00, gainPct: 36.94,
  },
  {
    name: 'Apple Inc.',
    isin: 'US0378331005', wkn: '865985', type: 'Aktie',
    qty: 15, buyPrice: 148.20, buyCost: 2223.00,
    price: 195.80, priceDate: '', value: 2937.00,
    gainEur: 714.00, gainPct: 32.12,
  },
  {
    name: 'Microsoft Corporation',
    isin: 'US5949181045', wkn: '870747', type: 'Aktie',
    qty: 8, buyPrice: 285.40, buyCost: 2283.20,
    price: 415.20, priceDate: '', value: 3321.60,
    gainEur: 1038.40, gainPct: 45.48,
  },
  {
    name: 'SAP SE',
    isin: 'DE0007164600', wkn: '716460', type: 'Aktie',
    qty: 12, buyPrice: 118.60, buyCost: 1423.20,
    price: 198.40, priceDate: '', value: 2380.80,
    gainEur: 957.60, gainPct: 67.28,
  },
  {
    name: 'NVIDIA Corporation',
    isin: 'US67066G1040', wkn: '918422', type: 'Aktie',
    qty: 10, buyPrice: 42.80, buyCost: 428.00,
    price: 134.50, priceDate: '', value: 1345.00,
    gainEur: 917.00, gainPct: 214.25,
  },
  {
    name: 'Allianz SE',
    isin: 'DE0008404005', wkn: '840400', type: 'Aktie',
    qty: 18, buyPrice: 195.40, buyCost: 3517.20,
    price: 268.20, priceDate: '', value: 4827.60,
    gainEur: 1310.40, gainPct: 37.26,
  },
  {
    name: 'iShares Core € Corp Bond ETF',
    isin: 'IE00B3F81R35', wkn: 'A0RGEP', type: 'ETF',
    qty: 50, buyPrice: 118.40, buyCost: 5920.00,
    price: 112.20, priceDate: '', value: 5610.00,
    gainEur: -310.00, gainPct: -5.24,
  },
];

/** Where the sample value stood, as a share of today: days ago → share. */
const DEMO_ANCHORS = [[500, 0.65], [250, 0.81], [90, 0.91], [30, 0.96], [5, 0.985], [0, 1]];

/**
 * Ups and downs between two anchors, zero at both ends. A fixed random walk,
 * so every visit and every range shows the same made-up days.
 */
const DEMO_WAVES = (() => {
  let seed = 41;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
  const waves = {};
  for (let a = 1; a < DEMO_ANCHORS.length; a++) {
    const from = DEMO_ANCHORS[a - 1][0], to = DEMO_ANCHORS[a][0], n = from - to, walk = [0];
    for (let k = 1; k <= n; k++) walk.push(walk[k - 1] + next() * 0.021);
    walk.forEach((w, k) => { waves[from - k] = w - walk[n] * k / n; });
  }
  return waves;
})();

function demoShare(daysAgo, swing) {
  const a = Math.max(1, DEMO_ANCHORS.findIndex(([d]) => d <= daysAgo));
  const [from, low] = DEMO_ANCHORS[a - 1], [to, high] = DEMO_ANCHORS[a];
  return (low + (high - low) * (from - daysAgo) / (from - to)) * (1 + swing * DEMO_WAVES[daysAgo]);
}

export function getDemoHistoryData(range = '3mo', totalValue = 28193, swing = 1) {
  const days = range === '5d' ? 5 : range === '1mo' ? 30 : range === '1y' ? 250 : range === 'max' ? 500 : 90;
  const now = Math.floor(Date.now() / 1000);
  const pts = [];
  for (let ago = days; ago >= 0; ago--) {
    pts.push({ ts: now - ago * 86400, val: ago ? Math.round(totalValue * demoShare(ago, swing) * 100) / 100 : totalValue });
  }
  return pts;
}

/** A year's payments in equal parts, the latest first. */
const payments = (latest, annual, count) => Array.from({ length: count }, (_, i) => {
  const d = new Date(latest * 1000);
  return { date: Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - i * 12 / count, d.getUTCDate(), 12) / 1000, amount: annual / count };
});

export const DEMO_DIVIDENDS = [
  {
    name: 'Allianz SE', sym: 'ALV.DE', isin: 'DE0008404005', qty: 18, val: 4827.60,
    annualDiv: 13.80, divYield: 0.0514, freq: 'freq_annual', annualTotal: 248.40,
    lastDivs: [{ date: 1715126400, amount: 13.80 }], yearly: payments(1715126400, 13.80, 1),
  },
  {
    name: 'Apple Inc.', sym: 'AAPL', isin: 'US0378331005', qty: 15, val: 2937.00,
    annualDiv: 1.00, divYield: 0.0051, freq: 'freq_quarterly', annualTotal: 15.00,
    lastDivs: [{ date: 1715817600, amount: 0.25 }], yearly: payments(1715817600, 1.00, 4),
  },
  {
    name: 'Microsoft Corporation', sym: 'MSFT', isin: 'US5949181045', qty: 8, val: 3321.60,
    annualDiv: 3.00, divYield: 0.0072, freq: 'freq_quarterly', annualTotal: 24.00,
    lastDivs: [{ date: 1718236800, amount: 0.75 }], yearly: payments(1718236800, 3.00, 4),
  },
  {
    name: 'SAP SE', sym: 'SAP.DE', isin: 'DE0007164600', qty: 12, val: 2380.80,
    annualDiv: 2.20, divYield: 0.0111, freq: 'freq_annual', annualTotal: 26.40,
    lastDivs: [{ date: 1715817600, amount: 2.20 }], yearly: payments(1715817600, 2.20, 1),
  },
  {
    name: 'Vanguard FTSE All-World ETF', sym: 'VWRD.L', isin: 'IE00B3RBWM25', qty: 20, val: 2443.00,
    annualDiv: 1.85, divYield: 0.0151, freq: 'freq_quarterly', annualTotal: 37.00,
    lastDivs: [{ date: 1719360000, amount: 0.46 }], yearly: payments(1719360000, 1.85, 4),
  },
  {
    name: 'iShares Core € Corp Bond ETF', sym: 'IEAC.L', isin: 'IE00B3F81R35', qty: 50, val: 5610.00,
    annualDiv: 3.12, divYield: 0.0278, freq: 'freq_semi', annualTotal: 156.00,
    lastDivs: [{ date: 1718236800, amount: 1.56 }], yearly: payments(1718236800, 3.12, 2),
  },
];
