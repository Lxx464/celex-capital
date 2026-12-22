/**
 * Framer Motion (the `motion` package) presets for Celex DS-v2 §8.
 * Motion confirms a change and never delays content: no overshoot,
 * everything settles within --dur-slow (240ms). `MotionConfig
 * reducedMotion="user"` in main.jsx turns transforms off for users
 * who ask for reduced motion.
 */
export const SNAP = { type: 'spring', bounce: 0, duration: 0.24 };
export const FADE = { duration: 0.16, ease: [0.2, 0, 0.2, 1] };

/** Enter/exit without movement, for full-screen layers. */
export const VEIL = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: FADE };

/** Enter/exit for toasts and notices: a short rise and fade. */
export const TOAST = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 8 },
  transition: FADE,
};
