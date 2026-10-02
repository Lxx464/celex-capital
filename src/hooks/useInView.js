import { useEffect, useState } from 'react';

/**
 * Tracks whether `ref` is near the viewport. `seen` latches true the first
 * time it is, so heavy content (Three.js) mounts once and stays; `inView`
 * keeps toggling so render loops can pause off-screen.
 */
export function useInView(ref, rootMargin = '200px 0px') {
  const [state, setState] = useState({ inView: false, seen: false });
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setState({ inView: true, seen: true });
      return;
    }
    const io = new IntersectionObserver(([e]) => {
      setState(s => ({ inView: e.isIntersecting, seen: s.seen || e.isIntersecting }));
    }, { rootMargin });
    io.observe(node);
    return () => io.disconnect();
  }, [ref, rootMargin]);
  return state;
}
