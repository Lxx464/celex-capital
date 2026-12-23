/**
 * Positions typed in by hand but not imported yet. Kept in this tab, so a
 * reload, the back button or a cancelled check does not lose them; gone once
 * they are imported, discarded or the tab is closed. Belongs to one account.
 */
const KEY = 'celex_manual_draft_v1';
const CLEARED = 'celex-manual-draft-cleared';
const text = (value, max) => typeof value === 'string' && value.length <= max;
const valid = r => r && text(r.key, 40) && r.key && text(r.name, 200) && text(r.symbol, 40) && text(r.isin, 12) && ['qty', 'buyPrice', 'price'].every(k => text(r[k], 40));

export function readManualDraft(account) {
  try {
    const draft = JSON.parse(sessionStorage.getItem(KEY));
    if (draft?.account !== account || !Array.isArray(draft.rows) || !draft.rows.every(valid)) return [];
    return draft.rows.slice(0, 200).map(({ key, name, symbol, isin, qty, buyPrice, price }) => ({ key, name, symbol, isin, qty, buyPrice, price, loading: false }));
  } catch { return []; }
}
export function writeManualDraft(account, rows) {
  try {
    if (rows.length) sessionStorage.setItem(KEY, JSON.stringify({ account, rows }));
    else if (JSON.parse(sessionStorage.getItem(KEY))?.account === account) sessionStorage.removeItem(KEY);
  } catch { /* the entries stay in the open form */ }
}
/** Without an account: whatever is stored. */
export function clearManualDraft(account) {
  try { if (account && JSON.parse(sessionStorage.getItem(KEY))?.account !== account) return; sessionStorage.removeItem(KEY); } catch { /* nothing stored */ }
  window.dispatchEvent(new Event(CLEARED));
}
export function onManualDraftCleared(run) {
  window.addEventListener(CLEARED, run);
  return () => window.removeEventListener(CLEARED, run);
}
