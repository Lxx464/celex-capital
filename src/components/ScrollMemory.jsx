import { useLayoutEffect } from 'react';
import { usePortfolio } from '../context/PortfolioCtx';
import { useWorkspaceState } from '../hooks/useWorkspaceState';

export default function ScrollMemory({ screen }) {
  const { isDemo, accountsState } = usePortfolio();
  const [view] = useWorkspaceState('history.view', 'journal');
  const key = `celex-scroll-v1:${isDemo ? 'demo' : accountsState.active}:${screen}:${screen === 'history' ? view : ''}`;
  useLayoutEffect(() => {
    const scroller = document.querySelector('.app-shell__scroll'), inner = document.querySelector('.app-shell__inner');
    if (!scroller || !inner) return;
    let desired = 0;
    try { const saved = Number(sessionStorage.getItem(key)); if (Number.isFinite(saved) && saved >= 0) desired = saved; } catch { /* session storage may be disabled */ }
    let restoring = true, last = desired;
    const restore = () => { if (!restoring) return; scroller.scrollTop = desired; if (scroller.scrollHeight - scroller.clientHeight >= desired) { restoring = false; last = scroller.scrollTop; } };
    const observer = new ResizeObserver(restore);
    observer.observe(inner);
    restore();
    const scroll = () => { if (!restoring) last = scroller.scrollTop; };
    const cancel = () => { restoring = false; last = scroller.scrollTop; };
    const persist = () => { try { sessionStorage.setItem(key, String(last)); } catch { /* no persistence */ } };
    scroller.addEventListener('scroll', scroll, { passive: true });
    scroller.addEventListener('wheel', cancel, { passive: true });
    scroller.addEventListener('touchstart', cancel, { passive: true });
    scroller.addEventListener('keydown', cancel);
    window.addEventListener('pagehide', persist);
    window.addEventListener('beforeunload', persist);
    return () => {
      observer.disconnect();
      scroller.removeEventListener('scroll', scroll); scroller.removeEventListener('wheel', cancel); scroller.removeEventListener('touchstart', cancel); scroller.removeEventListener('keydown', cancel);
      window.removeEventListener('pagehide', persist); window.removeEventListener('beforeunload', persist); persist();
    };
  }, [key]);
  return null;
}
