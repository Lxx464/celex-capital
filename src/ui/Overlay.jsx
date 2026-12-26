import { Dialog as RDialog } from 'radix-ui';
import { X } from 'lucide-react';
import { useLang } from '../context/LangCtx';
import { useEffect, useRef, useState } from 'react';

/**
 * Shared overlays on Radix Dialog: scroll lock, Esc to close, focus trap,
 * focus restore and aria wiring come from Radix instead of the hand-rolled
 * hook every overlay used to carry. Content portals into `.app-shell` so
 * `.privacy-on` still blurs figures inside drawers and dialogs.
 *
 * A closing overlay fades out (05-layout.css). By then the caller has often
 * cleared what it was about, so the last open title and content stay on
 * screen until it is gone.
 */
const shell = () => (typeof document !== 'undefined' && document.querySelector('.app-shell')) || undefined;

function useLastOpen(open, content) {
  const [last, setLast] = useState(content);
  if (!open) return last;
  if (last.title !== content.title || last.children !== content.children) setLast(content);
  return content;
}

function Shell({ open, onClose, title, className, children }) {
  const t = useLang();
  const opener = useRef(null);
  const focusHandlers = {
    onOpenAutoFocus: () => { opener.current = document.activeElement; },
    onCloseAutoFocus: event => {
      if (opener.current?.isConnected) { event.preventDefault(); opener.current.focus(); }
    },
  };
  return (
    <RDialog.Root open={open} onOpenChange={next => { if (!next) onClose(); }}>
      <RDialog.Portal container={shell()}>
        <RDialog.Overlay className="scrim" />
        {children(
          <RDialog.Close asChild>
            <button className="cx-iconbtn" aria-label={t('close')}>
              <X size={16} strokeWidth={2} />
            </button>
          </RDialog.Close>,
          <RDialog.Title className={`${className}__title`}>{title}</RDialog.Title>,
          focusHandlers
        )}
      </RDialog.Portal>
    </RDialog.Root>
  );
}

/**
 * Bottom sheet: pull its head down to close it. The close button and Esc stay,
 * so the gesture is never the only way. `translate` is separate from the
 * `transform` of the exit animation, so the sheet leaves from where it was let go.
 */
function sheetDrag(onClose) {
  let from = null;
  const settle = (sheet, away) => {
    if (from === null) return;
    from = null;
    if (away) { onClose(); return; }
    sheet.classList.add('is-settling');
    sheet.style.translate = '';
  };
  return {
    onPointerDown: e => {
      if (e.button || e.target.closest('button')) return;
      from = { y: e.clientY, at: e.timeStamp };
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.parentElement.classList.remove('is-settling');
    },
    onPointerMove: e => {
      if (from) e.currentTarget.parentElement.style.translate = `0 ${Math.max(0, e.clientY - from.y)}px`;
    },
    onPointerUp: e => {
      if (!from) return;
      const way = e.clientY - from.y, speed = way / Math.max(1, e.timeStamp - from.at);
      settle(e.currentTarget.parentElement, way > 96 || (way > 24 && speed > 0.5));
    },
    onPointerCancel: e => settle(e.currentTarget.parentElement, false),
  };
}

export function Drawer({ open, onClose, title: nextTitle, children: nextChildren, actions, variant }) {
  const { title, children } = useLastOpen(open, { title: nextTitle, children: nextChildren });
  const [drag] = useState(() => { const latest = { close: null }; return { latest, handlers: sheetDrag(() => latest.close()) }; });
  useEffect(() => { drag.latest.close = onClose; });
  return (
    <Shell open={open} onClose={onClose} title={title} className="drawer">
      {(close, heading, focusHandlers) => (
        <RDialog.Content
          {...focusHandlers}
          className={`drawer${variant ? ' drawer--' + variant : ''}`}
          aria-label={title}
          aria-describedby={undefined}
        >
          <div className="drawer__head" {...(variant === 'sheet' ? drag.handlers : null)}>
            {heading}
            <div className="u-row">
              {actions}
              {close}
            </div>
          </div>
          <div className="drawer__body" data-lenis-prevent>{children}</div>
        </RDialog.Content>
      )}
    </Shell>
  );
}

export function Dialog({ open, onClose, title: nextTitle, children: nextChildren }) {
  const { title, children } = useLastOpen(open, { title: nextTitle, children: nextChildren });
  return (
    <Shell open={open} onClose={onClose} title={title} className="dialog">
      {(close, heading, focusHandlers) => (
        // The portal watches this wrapper, so it carries the state for the exit too.
        <div className="dialog-wrap" data-state={open ? 'open' : 'closed'}>
          <RDialog.Content {...focusHandlers} className="dialog" aria-label={title} aria-describedby={undefined}>
            {/* A div, not <header>: inside the dialog it would be a second banner landmark next to the context bar. */}
            <div className="dialog__head">
              {heading}
              {close}
            </div>
            <div className="dialog__body" data-lenis-prevent>{children}</div>
          </RDialog.Content>
        </div>
      )}
    </Shell>
  );
}
