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

/**
 * Counts from one number to another, cubic ease-out, and hands each step to
 * `onStep`; the last one is exactly `to`. Returns the function that stops it.
 * A plain rAF loop keeps the 60 kB GSAP runtime off the first screen.
 */
export function tweenNumber(from, to, duration, onStep) {
  const start = performance.now();
  let frame = requestAnimationFrame(function step(now) {
    const k = Math.min(1, Math.max(0, (now - start) / duration));
    onStep(k < 1 ? from + (to - from) * (1 - (1 - k) ** 3) : to);
    if (k < 1) frame = requestAnimationFrame(step);
  });
  return () => cancelAnimationFrame(frame);
}

/**
 * The last value for `ms` after it turned empty: a dialog that is mounted
 * only while it has something to show can still fade out with its content.
 */
export function useHeld(value, ms = 200) {
  const [held, setHeld] = useState(value);
  if (value && value !== held) setHeld(value);
  useEffect(() => {
    if (value || !held) return;
    const id = setTimeout(() => setHeld(null), ms);
    return () => clearTimeout(id);
  }, [value, held, ms]);
  return value || held;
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
