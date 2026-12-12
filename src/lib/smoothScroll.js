/**
 * The one Lenis instance (components/SmoothScroll) registers here, so code
 * that scrolls programmatically goes through Lenis while it runs and falls
 * back to native scrolling everywhere else (working screens, reduced motion).
 */
let lenis = null;

export function setSmoothScroll(instance) { lenis = instance; }

const easeInOutCubic = t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Scroll the app's scroll container to an element (block 'start' or
 * 'center') or to a pixel offset. Smooth unless reduced motion is on.
 */
export function scrollToTarget(target, { block = 'start' } = {}) {
  const scroller = document.querySelector('.app-shell__scroll');
  if (lenis && scroller) {
    let top = target;
    if (target instanceof Element) {
      const box = target.getBoundingClientRect();
      top = scroller.scrollTop + box.top - scroller.getBoundingClientRect().top;
      if (block === 'center') top -= Math.max((scroller.clientHeight - box.height) / 2, 0);
    }
    // Long programmatic jumps ease in and out instead of the wheel's lerp,
    // which would start with a hard first step.
    lenis.scrollTo(Math.max(top, 0), { duration: 0.8, easing: easeInOutCubic });
    return;
  }
  const behavior = reduced() ? 'instant' : 'smooth';
  if (typeof target === 'number') {
    scroller?.scrollTo({ top: target, behavior });
    // Pages outside the app shell scroll the window instead.
    window.scrollTo({ top: target, behavior });
  } else target?.scrollIntoView({ behavior, block });
}
