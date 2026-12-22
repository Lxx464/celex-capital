import { alternatesFor, isStartPath, stripLang } from '../lib/langPath';
import { isDemoPath } from '../hooks/useRoute';

/** Address of the shown page in the other language; the start page where there is no twin. */
function twinPath(to) {
  const here = window.location.pathname;
  const page = isStartPath(here) || !isDemoPath(here) ? '/' : stripLang(here).replace(/\/+$/, '');
  return new URL(alternatesFor(page).find(([lang]) => lang === to)[1]).pathname;
}

/**
 * Link to the page in the other language: a real link (crawlable, hreflang),
 * since the address picks the language (lib/langPath.js). A plain click
 * switches in place instead of reloading. `short` shows "DE"/"EN" where the
 * row is full.
 */
export default function LangLink({ lang, onSwitchLang, className, short = false, children }) {
  const to = lang === 'en' ? 'de' : 'en';
  const name = to === 'de' ? 'Deutsch' : 'English';
  return (
    <a
      href={twinPath(to)}
      hrefLang={to}
      lang={to}
      className={className}
      aria-label={short ? name : undefined}
      onClick={e => {
        if (!onSwitchLang || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        onSwitchLang(to);
      }}
    >
      {children}{short ? to.toUpperCase() : name}
    </a>
  );
}
