import { createContext, useCallback, useContext } from 'react';
import { latestEurUsd, eurUsdIsLive } from '../lib/market';
import { formatCurrency } from '../lib/utils';

export const CurrencyCtx = createContext('EUR');

export function useFmt() {
  const currency = useContext(CurrencyCtx);
  // Stable until the currency or the rate changes, so memoized rows keep still.
  const rate = latestEurUsd, live = eurUsdIsLive;
  return useCallback(value => formatCurrency(value, currency, rate, live), [currency, rate, live]);
}

export function useCurrency() {
  return useContext(CurrencyCtx);
}
