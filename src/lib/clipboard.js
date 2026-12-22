/**
 * Copies text and reports whether it worked. Browsers reject the call when
 * the permission is denied or the page is not focused; an unhandled rejection
 * would bring up the crash notice (public/error-guard.js).
 */
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch { return false; }
}
