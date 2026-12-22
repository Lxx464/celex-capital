/** Shared checks for the window-level key handlers (useHotkeys, list screens). */

export const isTyping = el =>
  !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);

/** A focused control owns Enter: the list shortcut must not take it over. */
export const isControl = el =>
  !!el?.closest?.('button, a[href], summary, [role="button"], [role="switch"], [role="menuitem"]');

/** True while a dialog or drawer (ui/Overlay, Radix) is open: single keys belong to it. */
export const dialogOpen = () => !!document.querySelector('[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]');
