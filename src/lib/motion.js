import { useState, useEffect, useRef } from 'react';
import { useLang } from '../context/LangCtx';
import { gsap } from './gsap';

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
 * initial count-up (hero reveal). Driven by GSAP (power2.out = the cubic
 * ease-out this used before); honors prefers-reduced-motion.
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
    const tween = gsap.to(p, {
      v: target,
      duration: duration / 1000,
      ease: 'power2.out',
      onUpdate: () => setShown(p.v),
    });
    // Killing mid-flight leaves p.v where it was, so a value that
    // changes mid-tween (or a StrictMode re-run) never snaps.
    return () => tween.kill();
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
