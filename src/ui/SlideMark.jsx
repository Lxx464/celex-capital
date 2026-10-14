import { motion } from 'motion/react';
import { SNAP } from '../lib/fm';

/**
 * The "selected" fill of a segmented control, chip row or nav list.
 * Render it inside the active item only; items in one group share
 * `id`, so Framer Motion slides the mark from the old item to the new
 * one instead of the fill jumping. Purely visual — selection state
 * stays on the button (aria-pressed / class).
 */
export default function SlideMark({ id, className = '' }) {
  return <motion.span layoutId={id} className={`cx-mark ${className}`} aria-hidden="true" transition={SNAP} />;
}
