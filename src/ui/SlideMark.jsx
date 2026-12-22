import { memo } from 'react';
import { motion } from 'motion/react';
import { SNAP } from '../lib/fm';

/**
 * The "selected" fill of a segmented control, chip row or nav list.
 * Render it inside the active item only; items in one group share
 * `id`, so Framer Motion slides the mark from the old item to the new
 * one instead of the fill jumping. Purely visual — selection state
 * stays on the button (aria-pressed / class).
 *
 * Memoized: Framer Motion measures the page (a forced layout) every time a
 * layout element renders. The mark only has to be measured when it moves to
 * another item, which mounts a new one, not on every price refresh around it.
 */
function SlideMark({ id, className = '' }) {
  return <motion.span layoutId={id} className={`cx-mark ${className}`} aria-hidden="true" transition={SNAP} />;
}

export default memo(SlideMark);
