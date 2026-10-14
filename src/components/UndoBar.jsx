import { useEffect, useState } from 'react';
import { Button } from '@heroui/react';
import { AnimatePresence, motion } from 'motion/react';
import { TOAST } from '../lib/fm';
import { usePortfolio } from '../context/PortfolioCtx';
import { useLang } from '../context/LangCtx';
import { clearUndo, undoChange, undoCount } from '../lib/undo';

export default function UndoBar() {
  const { isDemo } = usePortfolio(), t = useLang();
  const scope = isDemo ? 'demo' : 'personal';
  const [count, setCount] = useState(() => undoCount(scope));
  const [error, setError] = useState(false);
  useEffect(() => {
    const sync = () => { setCount(undoCount(scope)); setError(false); };
    clearUndo();
    sync();
    window.addEventListener('celex-undo-change', sync);
    return () => { window.removeEventListener('celex-undo-change', sync); clearUndo(); };
  }, [scope]);
  return <AnimatePresence>{(count > 0 || error) && <motion.aside key="undo" {...TOAST} className="workspace-toolbar" aria-label={t('undo_title')}>
    <Button variant="secondary" isDisabled={!count} onPress={() => { try { undoChange(scope); } catch { setError(true); } }}>{t('undo_title')}</Button>
    {(error || count > 0) && <span className="workspace-note" role="status">{error ? t('undo_error') : t('undo_ready', { count })}</span>}
  </motion.aside>}</AnimatePresence>;
}
