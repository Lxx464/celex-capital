import { useLayoutEffect, useRef } from 'react';
import { REDUCED_MOTION, tweenNumber } from '../lib/motion';

/**
 * A figure that ticks to its new value instead of jumping. `render` formats
 * the number as text; everything else (class, data-private) belongs on the
 * parent. The first value shows at once.
 *
 * React only ever renders the final text. The steps in between go straight
 * into the text node: a price refresh moves over a hundred figures at the
 * same time, and rendering each of them again on every frame made the page
 * stutter. Figures in rows that are out of view (`data-offscreen`) skip the
 * steps. A value that changes mid-way carries on from the figure on screen.
 */
export default function TweenNum({ value, render, duration = 200 }) {
  const target = Number.isFinite(value) ? value : 0;
  const el = useRef(null);
  const shown = useRef(target);   // the number on screen right now
  const format = useRef(render);
  useLayoutEffect(() => { format.current = render; });

  useLayoutEffect(() => {
    const from = shown.current, node = el.current;
    if (from === target) return undefined;
    const show = v => { shown.current = v; node.textContent = format.current(v); };
    if (REDUCED_MOTION || duration <= 0 || node.closest('[data-offscreen]')) { show(target); return undefined; }
    show(from);
    return tweenNumber(from, target, duration, show);
  }, [target, duration]);

  return <span ref={el}>{render(target)}</span>;
}
