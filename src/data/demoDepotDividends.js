import { DEMO_DIVIDENDS } from './demoData';
import { DEFAULT_DEPOT, demoDepot } from './demoDepots';

/**
 * Payouts of the further sample portfolios, by ISIN: symbol, rhythm, EUR per share over
 * the latest twelve months, last payment (as of 22 December 2026).
 */
const PAYOUTS = {
  DE0002635307: ['EXSA.DE', 'freq_quarterly', 1.64, '2026-12-15'], // iShares STOXX Europe 600 UCITS ETF
  IE00B8GKDB10: ['VGWD.DE', 'freq_quarterly', 2.13, '2026-12-17'], // Vanguard FTSE All-World High Dividend Yield UCITS ETF
  DE0008430026: ['MUV2.DE', 'freq_annual', 24.00, '2026-04-30'], // Münchener Rück AG
  DE0005557508: ['DTE.DE', 'freq_annual', 1.00, '2026-04-02'], // Deutsche Telekom AG
  US1912161007: ['KO', 'freq_quarterly', 1.98, '2026-12-01'], // Coca-Cola Company
  US4781601046: ['JNJ', 'freq_quarterly', 4.97, '2026-11-24'], // Johnson & Johnson
  US7427181091: ['PG', 'freq_quarterly', 4.04, '2026-10-23'], // Procter & Gamble
  US7561091049: ['O', 'freq_monthly', 3.04, '2026-11-30'], // Realty Income Corporation
  DE000BASF111: ['BAS.DE', 'freq_annual', 2.25, '2026-05-04'], // BASF SE
  US02079K3059: ['GOOGL', 'freq_quarterly', 0.81, '2026-12-07'], // Alphabet Inc.
  NL0010273215: ['ASML.AS', 'freq_quarterly', 8.06, '2026-10-26'], // ASML Holding N.V.
  DE0006231004: ['IFX.DE', 'freq_annual', 0.35, '2026-02-20'], // Infineon Technologies AG
  US70450Y1038: ['PYPL', 'freq_quarterly', 0.52, '2026-12-04'], // PayPal Holdings Inc.
};
const PER_YEAR = { freq_annual: 1, freq_quarterly: 4, freq_monthly: 12 };

export function demoDividends(depotId) {
  if (depotId === DEFAULT_DEPOT) return DEMO_DIVIDENDS;
  return demoDepot(depotId).holdings.filter(h => PAYOUTS[h.isin]).map(({ name, isin, qty, price, value }) => {
    const [sym, freq, annualDiv, last] = PAYOUTS[isin];
    return {
      name, sym, isin, qty, val: value, annualDiv, divYield: annualDiv / price, freq, annualTotal: Math.round(qty * annualDiv * 100) / 100,
      lastDivs: [{ date: Date.parse(last + 'T12:00:00Z') / 1000, amount: annualDiv / PER_YEAR[freq] }],
    };
  }).sort((a, b) => b.annualTotal - a.annualTotal);
}
