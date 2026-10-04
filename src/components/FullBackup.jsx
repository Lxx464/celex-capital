import { useRef, useState } from 'react';
import { Button } from '@heroui/react';
import { useLang } from '../context/LangCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { makeFullBackup, validateFullBackup, downloadJSON } from '../lib/fullBackup';
import { displayTime } from '../lib/displayData';

export default function FullBackup() {
  const t = useLang(), input = useRef(null);
  const { restoreBackup, isDemo } = usePortfolio();
  const [pending, setPending] = useState(null), [error, setError] = useState(false);
  const [started, setStarted] = useState(() => { try { const value = Number(localStorage.getItem('celex_backup_export_started_v1')); return Number.isFinite(value) && value > 0 ? value : null; } catch { return null; } });
  const [downloadStarted, setDownloadStarted] = useState(false);
  const exportBackup = () => {
    try { downloadJSON(makeFullBackup(), 'celex-complete-' + new Date().toISOString().slice(0, 10) + '.json'); const stamp = Date.now(); setStarted(stamp); setDownloadStarted(true); setError(false); try { localStorage.setItem('celex_backup_export_started_v1', String(stamp)); } catch { /* download is independent of storage */ } } catch { setError(true); }
  };
  const load = async file => {
    if (!file) return;
    try { if (file.size > 20 * 1024 * 1024) throw Error(); setPending(validateFullBackup(JSON.parse(await file.text()))); setError(false); } catch { setError(true); setPending(null); }
  };
  const restore = () => { try { if (restoreBackup(pending) === false) return; setPending(null); } catch { setError(true); } };
  return <section id="backup-panel" className="cx-panel"><header className="cx-panel__head"><h2 className="cx-panel__title">{t('backup_title')}</h2></header><div className="cx-panel__body u-stack"><p>{t('backup_hint')}</p><p className="workspace-note">{started ? t('backup_last', { time: displayTime(started, t('lang')) }) : t('backup_never')}</p>{downloadStarted && <p role="status">{t('backup_started')}</p>}{isDemo && <p>{t('backup_demo')}</p>}<div className="workspace-toolbar"><Button variant="secondary" onPress={exportBackup}>{t('backup_export')}</Button><Button variant="secondary" onPress={() => input.current.click()}>{t('backup_import')}</Button></div><input ref={input} tabIndex={-1} aria-hidden="true" className="sr-only" type="file" accept=".json,application/json" aria-label={t('backup_import')} onChange={e => { load(e.target.files[0]); e.target.value = ''; }} />
    {pending && <div className="u-stack"><p>{t('backup_preview', { count: pending.accounts.length })}</p><ul>{pending.accounts.map(a => <li key={a.id}>{a.name || t('account_default')}</li>)}</ul><div className="workspace-toolbar"><Button variant="primary" onPress={restore}>{t('backup_confirm')}</Button><Button variant="secondary" onPress={() => setPending(null)}>{t('cancel')}</Button></div></div>}{error && <p role="alert">{t('backup_invalid')}</p>}
  </div></section>;
}
