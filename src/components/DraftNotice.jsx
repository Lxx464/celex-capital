import { useEffect, useState } from 'react';
import { useLang } from '../context/LangCtx';
import { hasDrafts, setDraftMessage } from '../hooks/useFormDraft';
export default function DraftNotice() {
  const t = useLang(), [dirty, setDirty] = useState(hasDrafts);
  useEffect(() => { setDraftMessage(t('unsaved_leave')); }, [t]);
  useEffect(() => { const update = () => setDirty(hasDrafts()); window.addEventListener('celex-drafts-change', update); update(); return () => window.removeEventListener('celex-drafts-change', update); }, []);
  return dirty ? <p className="workspace-note draft-notice" role="status">{t('unsaved_hint')}</p> : null;
}
