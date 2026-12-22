import { useEffect } from 'react';
import { isTyping, dialogOpen } from '../lib/keyboard';

/**
 * Terminal keyboard layer. Inert while an input is focused so typing a
 * search term never navigates away, and while a dialog is open (except
 * Escape), so a key pressed there never switches the screen behind it.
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
      if (e.key !== 'Escape' && (isTyping(document.activeElement) || dialogOpen())) return;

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
