import { useTween } from '../lib/motion';

/**
 * A figure that ticks to its new value. `render` formats the tweened
 * number; everything else (class, data-private) belongs on the parent.
 */
export default function TweenNum({ value, render, duration, fromZero }) {
  const shown = useTween(value, duration, { fromZero });
  return render(shown);
}
