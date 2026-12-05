import { useCallback, useEffect, useRef, useState } from 'react';

/** The nearest ancestor that scrolls (the app shell's scroller), else the page. */
function scrollParent(node) {
  for (let el = node?.parentElement; el; el = el.parentElement) {
    const { overflowY } = getComputedStyle(el);
    if (/(auto|scroll)/.test(overflowY) && el.scrollHeight > el.clientHeight) return el;
  }
  return null;
}

/**
 * Scroll progress (0 → 1) of a tall track through its scroller, for a sticky
 * stage inside it. Native scrolling is never intercepted: progress is read
 * once per animation frame after a scroll event. The value lives in a ref
 * and a CSS custom property (`--p` on the stage), so scrolling does not
 * re-render React; only the coarse `phase` is state.
 *
 * `thresholds` are the phase starts, e.g. [0.2, 0.6, 0.92] → phases 0–3.
 */
export function useScrollProgress(trackRef, stageRef, thresholds, enabled = true) {
  const progress = useRef(0);
  const listeners = useRef(new Set());
  const [phase, setPhase] = useState(0);
  const [viewport, setViewport] = useState(null);

  const subscribe = useCallback(fn => {
    listeners.current.add(fn);
    return () => listeners.current.delete(fn);
  }, []);
  const notify = useCallback(() => listeners.current.forEach(fn => fn()), []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;
    const scroller = scrollParent(track) || document.scrollingElement;
    const target = scroller === document.scrollingElement ? window : scroller;
    let frame = 0;

    const measure = () => {
      frame = 0;
      const height = scroller.clientHeight || window.innerHeight;
      const top = track.getBoundingClientRect().top - (scroller === document.scrollingElement ? 0 : scroller.getBoundingClientRect().top);
      const range = Math.max(track.offsetHeight - height, 1);
      const p = enabled ? Math.min(Math.max(-top / range, 0), 1) : 0;
      if (Math.abs(p - progress.current) > 1e-4) {
        progress.current = p;
        stageRef.current?.style.setProperty('--p', p.toFixed(4));
        notify();
      }
      const next = thresholds.reduce((n, at) => (p >= at ? n + 1 : n), 0);
      setPhase(prev => (prev === next ? prev : next));
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(measure); };
    const onResize = () => {
      setViewport({ width: scroller.clientWidth, height: scroller.clientHeight || window.innerHeight });
      onScroll();
    };

    onResize();
    target.addEventListener('scroll', onScroll, { passive: true });
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(scroller === document.scrollingElement ? document.documentElement : scroller);
    window.addEventListener('resize', onResize);
    return () => {
      target.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [trackRef, stageRef, thresholds, enabled, notify]);

  return { progress, phase, subscribe, notify, viewport };
}

/** Live `prefers-reduced-motion`. */
export function useReducedMotion() {
  const [reduced, setReduced] = useState(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    if (typeof matchMedia === 'undefined') return undefined;
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

/** True while the document is visible (pauses rendering in background tabs). */
export function usePageVisible() {
  const [visible, setVisible] = useState(() => typeof document === 'undefined' || !document.hidden);
  useEffect(() => {
    const on = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);
  return visible;
}
