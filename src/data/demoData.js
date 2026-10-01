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
