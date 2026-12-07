/**
 * UI strings, one language at a time. Each language is its own chunk
 * (virtual:celex-lang/*, built by scripts/lang-split.mjs from
 * data/translations.js), so a visitor downloads one dictionary instead of
 * all three. main.jsx loads the active one before the first render; a
 * language switch loads the next one and keeps the old text until it is in.
 */
import { useEffect, useReducer, useRef } from 'react';

export const LANGS = ['de', 'en', 'zh'];

const LOADERS = {
  de: () => import('virtual:celex-lang/de'),
  en: () => import('virtual:celex-lang/en'),
  zh: () => import('virtual:celex-lang/zh'),
};

const dicts = {};
const pending = {};

/** Supported language for a stored setting; unknown values read as German, as before. */
export const langOf = lang => (LANGS.includes(lang) ? lang : 'de');

export const hasLang = lang => !!dicts[langOf(lang)];

/** Resolves once the dictionary is available. Rejects when the chunk cannot load (offline). */
export function loadLang(lang) {
  const l = langOf(lang);
  if (dicts[l]) return Promise.resolve(l);
  pending[l] ||= LOADERS[l]().then(m => { dicts[l] = m.default; return l; })
    .finally(() => { delete pending[l]; });
  return pending[l];
}

/** Translator for `lang`; falls back to any loaded dictionary, then to the key. */
export function mkT(lang) {
  const d = dicts[langOf(lang)] || dicts.de || dicts.en || dicts.zh || {};
  return (key, vars) => {
    let s = d[key] || key;
    if (vars) Object.entries(vars).forEach(([k, v]) => { s = s.replace(`{${k}}`, v); });
    return s;
  };
}

/**
 * The language to render: `want` once its dictionary has loaded, the last
 * loaded one until then (so a switch never flashes raw keys).
 */
export function useLoadedLang(want) {
  const l = langOf(want);
  const last = useRef(l);
  const [, rerender] = useReducer(n => n + 1, 0);
  useEffect(() => {
    if (!hasLang(l)) loadLang(l).then(rerender, () => {});
  }, [l]);
  if (hasLang(l)) last.current = l;
  return last.current;
}
