import { createContext, useContext } from 'react';

/**
 * Holdings, live prices and derived metrics for every screen.
 * Single source of truth — the KPI bar and each screen read the same object.
 */
export const PortfolioCtx = createContext(null);

export function usePortfolio() {
  const ctx = useContext(PortfolioCtx);
  if (!ctx) throw new Error('usePortfolio must be used inside PortfolioCtx.Provider');
  return ctx;
}
