import { createContext, useContext } from 'react';

export const PrivacyCtx = createContext({
  isPrivacyMode: false,
  setPrivacyMode: () => {}
});

export function usePrivacy() {
  return useContext(PrivacyCtx);
}
