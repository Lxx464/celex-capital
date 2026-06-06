import { createContext, useContext } from 'react';
import { mkT } from '../lib/translations';

export const LangCtx = createContext('de');

export function useLang() {
  return mkT(useContext(LangCtx));
}
