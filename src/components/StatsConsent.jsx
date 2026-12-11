import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { TOAST } from '../lib/fm';
import { useLang } from '../context/LangCtx';
import { readConsent, setConsent, statsPossible } from '../lib/statsConsent';

// Asks once whether page statistics may run (§ 25 TDDDG). Shown only where
// they could run at all: the production host without Do Not Track. Not a
// modal: the app stays usable, and nothing is counted until "Allow".
// "Decline" and "Allow" are the same size and style, so neither is pushed.
export default function StatsConsent() {
  const t = useLang();
  const [open, setOpen] = useState(() => statsPossible() && readConsent() === null);
  const answer = granted => {
    try { setConsent(granted); } catch { /* storage blocked: nothing loads */ }
    setOpen(false);
  };
  return (
    <AnimatePresence>
      {open && (
        <motion.aside key="stats-consent" {...TOAST} className="stats-consent" aria-labelledby="stats-consent-title">
          <h2 id="stats-consent-title" className="stats-consent__title">{t('analytics_label')}</h2>
          <p className="stats-consent__text">
            {t('consent_text')}{' '}
            <a className="stats-consent__link" href="/datenschutz">{t('consent_details')}</a>
          </p>
          <div className="stats-consent__actions">
            <button type="button" className="cx-btn cx-btn--sm" onClick={() => answer(false)}>{t('consent_decline')}</button>
            <button type="button" className="cx-btn cx-btn--sm" onClick={() => answer(true)}>{t('consent_accept')}</button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
