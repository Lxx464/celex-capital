import { createContext, useContext } from 'react';
import { mkT } from '../data/translations';

export const LangCtx = createContext('de');

export function useLang() {
  return mkT(useContext(LangCtx));
}
