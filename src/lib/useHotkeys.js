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
      if (e.metaKey || e.ctrlKey) {
        const comboKey = `cmd+${keyLower}`;
        if (map[comboKey]) {
          e.preventDefault();
          map[comboKey](e);
          return;
        }
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isTyping(document.activeElement) && e.key !== 'Escape') return;
      const fn = map[e.key];
      if (!fn) return;
      e.preventDefault();
      fn(e);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [map]);
}
