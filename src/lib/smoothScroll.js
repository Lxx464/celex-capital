/**
 * Programmatic scrolls in the app's scroll container (jump to the import
 * step, back to the top). They stay native even while Lenis smooths the
 * wheel on the start page: the browser's scroll anchoring keeps the target
 * in place when content above it settles during the scroll, which a fixed
 * Lenis destination cannot (measured: the import step ended up 557px off
 * after leaving the demo). Lenis follows native scrolls on its own.
 * Smooth unless the user asks for reduced motion.
 */
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function scrollToTarget(target, { block = 'start', instant = false } = {}) {
  const behavior = reduced() || instant ? 'instant' : 'smooth';
  if (typeof target === 'number') {
    document.querySelector('.app-shell__scroll')?.scrollTo({ top: target, behavior });
    // Pages outside the app shell scroll the window instead.
    window.scrollTo({ top: target, behavior });
  } else target?.scrollIntoView({ behavior, block });
}
