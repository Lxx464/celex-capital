import { useEffect, useState } from 'react';
import { Button } from '@heroui/react';
import { AnimatePresence, motion } from 'motion/react';
import { TOAST } from '../lib/fm';
import { usePortfolio } from '../context/PortfolioCtx';
import { useLang } from '../context/LangCtx';
import { clearUndo, undoChange, undoCount } from '../lib/undo';
import { dialogOpen, isTyping } from '../lib/keyboard';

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
  const undo = () => { try { undoChange(scope); } catch { setError(true); } };
  // Cmd/Ctrl+Z. In a text field the key belongs to the text, in a dialog to the dialog.
  useEffect(() => {
    if (!count) return undefined;
    const onKey = e => {
      if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'z') return;
      if (isTyping(document.activeElement) || dialogOpen()) return;
      e.preventDefault();
      try { undoChange(scope); } catch { setError(true); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [count, scope]);
  return <AnimatePresence>{(count > 0 || error) && <motion.aside key="undo" {...TOAST} className="workspace-toolbar" aria-label={t('undo_title')}>
    <Button variant="secondary" isDisabled={!count} onPress={undo}>{t('undo_title')}</Button>
    {(error || count > 0) && <span className="workspace-note" role="status">{error ? t('undo_error') : t('undo_ready', { count })}</span>}
  </motion.aside>}</AnimatePresence>;
}
