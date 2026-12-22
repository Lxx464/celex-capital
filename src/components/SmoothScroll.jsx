import { useEffect } from 'react';
import Lenis from 'lenis';

/**
 * Smooth wheel scrolling (Lenis) for the app's scroll container. Rendered
 * once in the root layout (App), active only on the start page, a
 * long read; working screens keep native scrolling for
 * exact jumps, scroll memory and keyboard work. Only for a mouse or
 * trackpad: touch is never smoothed (syncTouch off), so phones and
 * tablets skip Lenis entirely and keep the browser's own scrolling and
 * fling. Lenis drives itself
 * (autoRaf): nothing else in the app runs a frame loop for scrolling;
 * programmatic jumps stay native (lib/smoothScroll) and Lenis follows. Off
 * while the user asks for reduced motion, and switched off live if that
 * setting or the input device changes. Also off in Safari: by default it runs
 * page scripts at 60 frames a second, and at 30 in low power mode (Lenis
 * README, "Limitations"), so scrolling from a script stutters there, while
 * Safari's own scrolling uses the full rate of the display.
 */
const SAFARI = typeof window !== 'undefined' && 'GestureEvent' in window;   // WebKit only

export default function SmoothScroll({ enabled }) {
  useEffect(() => {
    if (!enabled || SAFARI || typeof matchMedia !== 'function') return undefined;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
    const wanted = () => finePointer.matches && !reduced.matches;
    let lenis = null;
    const start = () => {
      const wrapper = document.querySelector('.app-shell__scroll');
      const content = document.querySelector('.app-shell__inner');
      if (lenis || !wanted() || !wrapper || !content) return;
      lenis = new Lenis({ wrapper, content, autoRaf: true, lerp: 0.14, syncTouch: false });
    };
    const stop = () => {
      lenis?.destroy();
      lenis = null;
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
