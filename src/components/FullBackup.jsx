import { useRef, useState } from 'react';
import { Button } from '@heroui/react';
import { useLang } from '../context/LangCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { makeFullBackup, validateFullBackup, downloadJSON } from '../lib/fullBackup';

export default function FullBackup() {
  const t = useLang(), input = useRef(null);
  const { restoreBackup, isDemo } = usePortfolio();
  const [pending, setPending] = useState(null), [error, setError] = useState(false);
  const load = async file => {
    if (!file) return;
    try { if (file.size > 20 * 1024 * 1024) throw Error(); setPending(validateFullBackup(JSON.parse(await file.text()))); setError(false); } catch { setError(true); setPending(null); }
  };
  const restore = () => { try { restoreBackup(pending); setPending(null); } catch { setError(true); } };
  return <section className="cx-panel"><header className="cx-panel__head"><h2 className="cx-panel__title">{t('backup_title')}</h2></header><div className="cx-panel__body u-stack"><p>{t('backup_hint')}</p>{isDemo && <p>{t('backup_demo')}</p>}<div className="workspace-toolbar"><Button variant="secondary" onPress={() => { try { downloadJSON(makeFullBackup(), 'celex-complete-' + new Date().toISOString().slice(0, 10) + '.json'); } catch { setError(true); } }}>{t('backup_export')}</Button><Button variant="secondary" onPress={() => input.current.click()}>{t('backup_import')}</Button></div><input ref={input} className="sr-only" type="file" accept=".json,application/json" aria-label={t('backup_import')} onChange={e => { load(e.target.files[0]); e.target.value = ''; }} />
    {pending && <div className="u-stack"><p>{t('backup_preview', { count: pending.accounts.length })}</p><ul>{pending.accounts.map(a => <li key={a.id}>{a.name || t('account_default')}</li>)}</ul><div className="workspace-toolbar"><Button variant="primary" onPress={restore}>{t('backup_confirm')}</Button><Button variant="secondary" onPress={() => setPending(null)}>{t('cancel')}</Button></div></div>}{error && <p role="alert">{t('backup_invalid')}</p>}
  </div></section>;
}
