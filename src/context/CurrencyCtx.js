import { createContext, useContext } from 'react';
import { latestEurUsd } from '../lib/market';
import { formatCurrency } from '../lib/utils';

export const CurrencyCtx = createContext('EUR');

export function useFmt() {
  const currency = useContext(CurrencyCtx);
  return (value) => formatCurrency(value, currency, latestEurUsd);
}

export function useCurrency() {
  return useContext(CurrencyCtx);
}
