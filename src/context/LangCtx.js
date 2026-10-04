import { createContext, useContext, useMemo } from 'react';
import { mkT } from '../data/translations';

export const LangCtx = createContext('de');

export function useLang() {
  const lang = useContext(LangCtx);
  return useMemo(() => mkT(lang), [lang]);
}
