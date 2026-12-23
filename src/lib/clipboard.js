/**
 * navigator.clipboard is missing over plain http (self-hosted in the home
 * network). The old copy command still works there. It reads the page's
 * selection, not a focused field: a field would lose its focus to an open dialog.
 */
function copyWithoutClipboardApi(text) {
  const mark = document.createElement('span');
  mark.textContent = text;
  mark.style.cssText = 'position:fixed;top:0;clip-path:inset(50%);white-space:pre;user-select:text;-webkit-user-select:text';
  // Hands over the plain text, without the span's formatting.
  const onCopy = e => {
    e.preventDefault();
    e.stopImmediatePropagation();
    e.clipboardData.setData('text/plain', text);
  };
  const selection = window.getSelection();
  const before = Array.from({ length: selection.rangeCount }, (_, i) => selection.getRangeAt(i));
  document.body.append(mark);
  window.addEventListener('copy', onCopy, true);
  try {
    selection.removeAllRanges();
    const range = document.createRange();
    range.selectNodeContents(mark);
    selection.addRange(range);
    return document.execCommand('copy');
  } finally {
    window.removeEventListener('copy', onCopy, true);
    selection.removeAllRanges();
    before.forEach(range => selection.addRange(range));
    mark.remove();
  }
}

/**
 * Copies text and reports whether it worked. Browsers reject the call when
 * the permission is denied or the page is not focused; an unhandled rejection
 * would bring up the crash notice (public/error-guard.js).
 */
export async function copyText(text) {
  try {
    if (!navigator.clipboard) return copyWithoutClipboardApi(text);
    await navigator.clipboard.writeText(text);
    return true;
  } catch { return false; }
}

/** Pictures have no such fallback: without HTTPS they can only be saved. */
export const canCopyImage = () => !!navigator.clipboard?.write && typeof ClipboardItem !== 'undefined';
