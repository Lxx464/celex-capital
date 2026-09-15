import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';

/**
 * Shared overlay behaviour: scroll lock, Esc to close, focus trap and
 * focus restore. Previously each of the five overlays reimplemented
 * some subset of this — mostly the subset that omitted the focus trap.
 */
function useOverlay(open, onClose, ref) {
  useEffect(() => {
    if (!open) return;

    const previouslyFocused = document.activeElement;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';

    const node = ref.current;
    const first = node && node.querySelector(FOCUSABLE);
    if (first) first.focus();

    const onKey = e => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); return; }
      if (e.key !== 'Tab' || !node) return;
      const items = [...node.querySelectorAll(FOCUSABLE)].filter(el => el.offsetParent !== null);
      if (!items.length) return;
      const head = items[0], tail = items[items.length - 1];
      if (e.shiftKey && document.activeElement === head) { e.preventDefault(); tail.focus(); }
      else if (!e.shiftKey && document.activeElement === tail) { e.preventDefault(); head.focus(); }
    };

    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.body.style.overflow = overflow;
      if (previouslyFocused && previouslyFocused.focus) previouslyFocused.focus();
    };
  }, [open, onClose, ref]);
}

export function Drawer({ open, onClose, title, children, actions, variant }) {
  const ref = useRef(null);
  useOverlay(open, onClose, ref);
  if (!open) return null;

  return (
    <>
      <div className="scrim" onClick={onClose} />
      <aside className={`drawer${variant ? ' drawer--' + variant : ''}`} role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        <header className="drawer__head">
          <h2 className="drawer__title">{title}</h2>
          <div className="u-row">
            {actions}
            <button className="cx-iconbtn" onClick={onClose} aria-label="Close">
              <X size={16} strokeWidth={2} />
            </button>
          </div>
        </header>
        <div className="drawer__body">{children}</div>
      </aside>
    </>
  );
}

export function Dialog({ open, onClose, title, children }) {
  const ref = useRef(null);
  useOverlay(open, onClose, ref);
  if (!open) return null;

  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="dialog-wrap">
        <div className="dialog" role="dialog" aria-modal="true" aria-label={title} ref={ref}>
          <header className="dialog__head">
            <h2 className="dialog__title">{title}</h2>
            <button className="cx-iconbtn" onClick={onClose} aria-label="Close">
              <X size={16} strokeWidth={2} />
            </button>
          </header>
          <div className="dialog__body">{children}</div>
        </div>
      </div>
    </>
  );
}
