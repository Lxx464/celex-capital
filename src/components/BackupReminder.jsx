import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Button } from '@heroui/react';
import { Download } from 'lucide-react';
import { useLang } from '../context/LangCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { exportFullBackup, lastBackup, reminderDue, snoozeReminder, startReminder } from '../lib/backupReminder';
import { LOCALES } from '../lib/displayData';
import { FADE } from '../lib/fm';

/** Asks for a backup file on the overview, see lib/backupReminder. Only for the visitor's own portfolio. */
export default function BackupReminder() {
  const t = useLang();
  const { journal } = usePortfolio();
  const [state, setState] = useState(() => (reminderDue(journal) ? 'due' : null));   // due | saved | failed | null
  const [last] = useState(lastBackup);
  const text = useRef(null);
  useEffect(() => { startReminder(journal); }, [journal]);
  // The pressed button is gone afterwards, so the answer takes the focus.
  useEffect(() => { if (state === 'saved' || state === 'failed') text.current?.focus(); }, [state]);

  const save = () => { try { exportFullBackup(); setState('saved'); } catch { setState('failed'); } };
  const close = () => { setState(null); document.getElementById('workspace-main')?.focus({ preventScroll: true }); };
  const message = state === 'saved' ? t('backup_remind_saved') : state === 'failed' ? t('backup_remind_failed')
    : last ? t('backup_remind_again', { date: new Date(last).toLocaleDateString(LOCALES[t('lang')], { dateStyle: 'long' }) }) : t('backup_remind_first');
  return (
    <AnimatePresence initial={false}>
      {state && (
        <motion.section key="backup" className="cx-panel backup-reminder" aria-labelledby="backup-reminder-title" exit={{ opacity: 0 }} transition={FADE}>
          <div className="backup-reminder__text">
            <h2 id="backup-reminder-title" className="backup-reminder__title">{t('backup_remind_title')}</h2>
            <p ref={text} tabIndex={-1} role={state === 'failed' ? 'alert' : undefined}>{message}</p>
          </div>
          <div className="backup-reminder__actions">
            {state === 'saved'
              ? <Button variant="secondary" onPress={close}>{t('backup_remind_ok')}</Button>
              : <>
                <Button variant="secondary" onPress={save}><Download size={14} strokeWidth={2} />{t('backup_remind_now')}</Button>
                <Button variant="ghost" onPress={() => { snoozeReminder(); close(); }}>{t('backup_remind_later')}</Button>
              </>}
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
