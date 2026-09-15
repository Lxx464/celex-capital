import { useState, useEffect, useRef } from 'react';
import { useLang } from '../context/LangCtx';

/**
 * Motion that carries information: a price moved, a number changed,
 * data is n seconds old. Nothing here is decorative.
 */

/** Class suffix for a price-update flash: ' cx-flash cx-flash--up' etc. */
export function flashClass(dir) {
  if (!dir) return '';
  return dir === 'up' || dir === 'down' ? ` cx-flash cx-flash--${dir}` : ' cx-flash';
}

export const REDUCED_MOTION = typeof window !== 'undefined'
  && typeof window.matchMedia === 'function'
  && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const easeOut = t => 1 - Math.pow(1 - t, 3);

/**
 * Tweens a number to its new value so a figure ticks instead of jumping.
 * The first value renders immediately unless `fromZero` asks for the
 * initial count-up (hero reveal). Honors prefers-reduced-motion.
 */
export function useTween(value, duration = 480, { fromZero = false } = {}) {
  const target = Number.isFinite(value) ? value : 0;
  const [shown, setShown] = useState(fromZero ? 0 : target);
  const shownRef = useRef(fromZero ? 0 : target);   // last rendered value
  const raf = useRef(0);

  useEffect(() => {
    const from = fromZero ? 0 : shownRef.current;
    if (REDUCED_MOTION || duration <= 0 || from === target) {
      shownRef.current = target;
      setShown(target);
      return;
    }
    const t0 = performance.now();
    const step = now => {
      const k = Math.min(1, (now - t0) / duration);
      const v = k < 1 ? from + (target - from) * easeOut(k) : target;
      shownRef.current = v;
      setShown(v);
      if (k < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    // On cleanup the tween resumes from wherever it was, so a value
    // that changes mid-flight (or a StrictMode re-run) never snaps.
    return () => cancelAnimationFrame(raf.current);
  }, [target, duration, fromZero]);

  return shown;
}

/** "just now" / "12 s ago" / "3 min ago", re-evaluated every 5 s. */
export function useRelativeTime(timestamp) {
  const t = useLang();
  const [rel, setRel] = useState('');

  useEffect(() => {
    if (!timestamp) { setRel(''); return; }
    const calc = () => {
      const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
      if (diffSec < 5) setRel(t('ago_just_now'));
      else if (diffSec < 60) setRel(t('ago_sec', { s: diffSec, n: diffSec }));
      else {
        const min = Math.floor(diffSec / 60);
        setRel(t('ago_min_short', { m: min, n: min }));
      }
    };
    calc();
    const id = setInterval(calc, 5000);
    return () => clearInterval(id);
  }, [timestamp, t]);

  return rel;
}

/**
 * Direction of the last change to `value`, held for `hold` ms, then null.
 * For figures that are derived (KPI totals) rather than keyed by holding.
 */
export function useChangeFlash(value, hold = 700) {
  const [dir, setDir] = useState(null);
  const prev = useRef(value);
  useEffect(() => {
    const before = prev.current;
    prev.current = value;
    if (!Number.isFinite(value) || !Number.isFinite(before) || before === value) return;
    setDir(value > before ? 'up' : 'down');
    const id = setTimeout(() => setDir(null), hold);
    return () => clearTimeout(id);
  }, [value, hold]);
  return dir;
}
