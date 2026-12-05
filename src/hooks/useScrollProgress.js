import { useCallback, useEffect, useRef, useState } from 'react';

/** The nearest ancestor set up to scroll (the app shell's scroller), else
 *  the page. Decided by its overflow style only: at mount the content may
 *  not be taller yet (sections still loading), and a check on the heights
 *  then picked the window, which never scrolls here. */
function scrollParent(node) {
  for (let el = node?.parentElement; el; el = el.parentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(el).overflowY)) return el;
  }
  return null;
}

/** Phase for progress `p`, with a small dead band around each threshold so
 *  resting exactly on one cannot flip the captions back and forth. */
export function phaseAt(p, thresholds, prev = 0, band = 0.006) {
  const raw = thresholds.reduce((n, at) => (p >= at ? n + 1 : n), 0);
  if (raw > prev && p < thresholds[raw - 1] + band) return Math.max(raw - 1, prev);
  if (raw < prev && p > thresholds[prev - 1] - band) return Math.min(raw + 1, prev);
  return raw;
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
      // The stage sticks for (track − stage) pixels; the stage can be taller
      // than the scroller on short phones (min-height), so use its height.
      const range = Math.max(track.offsetHeight - (stageRef.current?.offsetHeight || height), 1);
      const p = enabled ? Math.min(Math.max(-top / range, 0), 1) : 0;
      if (Math.abs(p - progress.current) > 1e-4) {
        progress.current = p;
        stageRef.current?.style.setProperty('--p', p.toFixed(4));
        notify();
      }
      setPhase(prev => phaseAt(p, thresholds, prev));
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
