import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';

/**
 * GSAP defaults tuned to DS-v2 motion (§8): --dur 160ms, --ease
 * cubic-bezier(0.2, 0, 0.2, 1) ≈ power2.out. Tweens only where motion
 * carries information. Under prefers-reduced-motion every tween
 * finishes instantly, matching the 1ms --dur tokens.
 */
gsap.registerPlugin(useGSAP);
gsap.defaults({ duration: 0.16, ease: 'power2.out' });

gsap.matchMedia().add('(prefers-reduced-motion: reduce)', () => {
  gsap.globalTimeline.timeScale(1000);
  return () => gsap.globalTimeline.timeScale(1);
});

export { gsap, useGSAP };
