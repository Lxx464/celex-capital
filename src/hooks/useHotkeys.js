import { useEffect } from 'react';

const isTyping = el =>
  !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);

/**
 * Terminal keyboard layer. Inert while an input is focused so typing a
 * search term never navigates away.
 */
export function useHotkeys(map) {
  useEffect(() => {
    const onKey = e => {
      const keyLower = (e.key || '').toLowerCase();
      const hasMod = e.metaKey || e.ctrlKey;

      if (hasMod && keyLower === 'k') {
        e.preventDefault();
        e.stopPropagation();
        if (map['cmd+k']) map['cmd+k'](e);
        else if (map['ctrl+k']) map['ctrl+k'](e);
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isTyping(document.activeElement) && e.key !== 'Escape') return;

      const fn = map[e.key] || map[keyLower];
      if (!fn) return;
      // Escape has no browser default; preventing it would stop Radix
      // dialogs (ui/Overlay) from dismissing themselves.
      if (e.key !== 'Escape') e.preventDefault();
      fn(e);
    };

    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [map]);
}
