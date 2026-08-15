import { createContext, useContext } from 'react';

/**
 * One resize listener for the whole app. Replaces the two identical
 * hooks that previously lived in NavTabs and PortfolioTab.
 */
export const BREAKPOINTS = { mobile: 600, desktop: 1024, wide: 1440 };

export const BreakpointCtx = createContext('desktop');

export function useBreakpoint() {
  return useContext(BreakpointCtx);
}

export function useIsMobile() {
  return useContext(BreakpointCtx) === 'mobile';
}
