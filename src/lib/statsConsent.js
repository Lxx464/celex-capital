// Consent for the page statistics (Umami, /analytics.js). The script reads
// browser details from the device, so it runs only after an explicit "Allow"
// (§ 25 TDDDG). Storing the answer itself is necessary and needs no consent.
// "umami.disabled" is Umami's own off switch: kept in step so a tracker that
// is already loaded stops counting the moment consent is withdrawn.
export const CONSENT_KEY = 'celex_stats_consent_v1';
const OFF = 'umami.disabled';
export const CONSENT_EVENT = 'celex-stats-consent';

/** Statistics can only run on the production host without Do Not Track. */
export function statsPossible() {
  try {
    const dnt = [window.navigator.doNotTrack, window.doNotTrack];
    return ['celexstrategy.com', 'www.celexstrategy.com'].includes(window.location.hostname)
      && !dnt.includes('1') && !dnt.includes('yes');
  } catch { return false; }
}

/** 'granted' | 'denied' | null (not asked yet). An earlier opt-out counts as denied. */
export function readConsent() {
  try {
    if (window.localStorage.getItem(OFF)) return 'denied';
    const value = window.localStorage.getItem(CONSENT_KEY);
    return value === 'granted' || value === 'denied' ? value : null;
  } catch {
    // Storage blocked: the answer could not be kept, so never ask and never load.
    return 'denied';
  }
}

export function setConsent(granted) {
  window.localStorage.setItem(CONSENT_KEY, granted ? 'granted' : 'denied');
  if (granted) window.localStorage.removeItem(OFF);
  else window.localStorage.setItem(OFF, '1');
  if (granted) window.cxStats?.load?.();
  window.dispatchEvent(new Event(CONSENT_EVENT));
}
