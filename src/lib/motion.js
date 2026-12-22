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
 * Tweens a number to its new value so a figure ticks instead of jumping.
 * The first value renders immediately unless `fromZero` asks for the
 * initial count-up (hero reveal). Cubic ease-out on requestAnimationFrame;
 * honors prefers-reduced-motion.
 */
export function useTween(value, duration = 200, { fromZero = false } = {}) {
  const target = Number.isFinite(value) ? value : 0;
  const [shown, setShown] = useState(fromZero ? 0 : target);
  const proxy = useRef({ v: fromZero ? 0 : target });   // last rendered value

  useEffect(() => {
    const p = proxy.current;
    const from = fromZero ? 0 : p.v;
    if (REDUCED_MOTION || duration <= 0 || from === target) {
      p.v = target;
      setShown(target);
      return;
    }
    p.v = from;
    // power2.out (cubic ease-out), as GSAP drove it before; a plain rAF loop
    // keeps the 60 kB GSAP runtime off the first screen.
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const k = Math.min(1, (now - start) / duration);
      p.v = from + (target - from) * (1 - (1 - k) ** 3);
      setShown(p.v);
      if (k < 1) frame = requestAnimationFrame(step);
    });
    // Cancelling mid-flight leaves p.v where it was, so a value that
    // changes mid-tween (or a StrictMode re-run) never snaps.
    return () => cancelAnimationFrame(frame);
  }, [target, duration, fromZero]);

  return shown;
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
