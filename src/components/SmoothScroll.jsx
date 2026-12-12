import { useEffect } from 'react';
import Lenis from 'lenis';
import { setSmoothScroll } from '../lib/smoothScroll';

/**
 * Smooth wheel scrolling (Lenis) for the app's scroll container. Rendered
 * once in the root layout (App), active only on the start page, where the
 * scroll drives the sculpture; working screens keep native scrolling for
 * exact jumps, scroll memory and keyboard work. Only for a mouse or
 * trackpad: touch is never smoothed (syncTouch off), so phones and
 * tablets skip Lenis entirely and keep the browser's own scrolling and
 * fling. Lenis drives itself
 * (autoRaf): nothing else in the app runs a frame loop for scrolling. Off
 * while the user asks for reduced motion, and switched off live if that
 * setting or the input device changes.
 */
export default function SmoothScroll({ enabled }) {
  useEffect(() => {
    if (!enabled || typeof matchMedia !== 'function') return undefined;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
    const wanted = () => finePointer.matches && !reduced.matches;
    let lenis = null;
    const start = () => {
      const wrapper = document.querySelector('.app-shell__scroll');
      const content = document.querySelector('.app-shell__inner');
      if (lenis || !wanted() || !wrapper || !content) return;
      lenis = new Lenis({ wrapper, content, autoRaf: true, lerp: 0.14, syncTouch: false });
      setSmoothScroll(lenis);
    };
    const stop = () => {
      lenis?.destroy();
      lenis = null;
      setSmoothScroll(null);
    };
    const onChange = () => (wanted() ? start() : stop());
    start();
    reduced.addEventListener('change', onChange);
    finePointer.addEventListener('change', onChange);
    return () => {
      reduced.removeEventListener('change', onChange);
      finePointer.removeEventListener('change', onChange);
      stop();
    };
  }, [enabled]);
  return null;
}
