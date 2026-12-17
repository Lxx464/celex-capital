import { useRef, useState, useCallback, useId } from 'react';
import { Search, FileUp, PencilLine, UploadCloud } from 'lucide-react';
import { Button } from '@heroui/react';
import { useLang } from '../../context/LangCtx';
import BrokerFinder from './BrokerFinder';

/**
 * Import step of the start page: three equal ways in (find your broker, I
 * already have a file, enter by hand) without a mandatory wizard. Owns the
 * file input and the drop target; parsing and review stay in App.
 */
export default function ImportDock({ dockRef, onImportFile, onManualEntry, onOpenGuide }) {
  const t = useLang();
  const inputRef = useRef(null);
  const finderToggle = useRef(null);
  const finderId = useId();
  const [dragging, setDragging] = useState(false);
  const [finderOpen, setFinderOpen] = useState(false);
  const chooseFile = useCallback(() => inputRef.current?.click(), []);
  const closeFinder = useCallback(() => {
    setFinderOpen(false);
    finderToggle.current?.focus();
  }, []);

  return (
    <section ref={dockRef} className="s-import-dock" tabIndex={-1} aria-label={t('import_csv')}>
      <input
        ref={inputRef}
        type="file"
        accept=".csv,.txt,.tsv,.pdf,text/csv,text/plain,text/tab-separated-values,application/vnd.ms-excel,application/pdf"
        aria-label={t('import_csv')}
        className="s-import__file"
        onChange={e => { const f = e.target.files && e.target.files[0]; if (f) onImportFile(f); e.target.value = ''; }}
      />
      <div className="s-import-dock__header">
        <h2 className="s-import-dock__title">{t('story_step_4_title')}</h2>
        <p className="s-import-dock__desc">{t('story_step_4_desc')}</p>
      </div>

      <div className="ipaths" role="group" aria-label={t('ip_paths_label')}>
        <article className="ipath">
          <h3 className="ipath__title"><Search size={16} strokeWidth={1.8} aria-hidden="true" />{t('ip_find_title')}</h3>
          <p className="ipath__desc">{t('ip_find_desc')}</p>
          <Button ref={finderToggle} variant="secondary" aria-expanded={finderOpen} aria-controls={finderOpen ? finderId : undefined} onPress={() => setFinderOpen(v => !v)}>{t('ip_find_btn')}</Button>
        </article>

        <article
          className={`ipath ipath--file${dragging ? ' is-dragging' : ''}`}
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={e => { e.preventDefault(); e.stopPropagation(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) onImportFile(f); }}
        >
          <h3 className="ipath__title"><FileUp size={16} strokeWidth={1.8} aria-hidden="true" />{t('ip_file_title')}</h3>
          <p className="ipath__desc">{dragging ? t('drop_hint_long') : t('ip_file_desc')}</p>
          <Button variant="primary" onPress={chooseFile}><UploadCloud size={14} strokeWidth={2} />{t('import_btn')}</Button>
        </article>

        <article className="ipath">
          <h3 className="ipath__title"><PencilLine size={16} strokeWidth={1.8} aria-hidden="true" />{t('ip_manual_title')}</h3>
          <p className="ipath__desc">{t('ip_manual_desc')}</p>
          <Button variant="secondary" onPress={() => onManualEntry()}><PencilLine size={13} strokeWidth={2} />{t('manual_entry')}</Button>
        </article>
      </div>

      {finderOpen && <BrokerFinder id={finderId} onClose={closeFinder} onChooseFile={chooseFile} onManual={() => onManualEntry()} onOpenGuide={onOpenGuide} />}

      <p className="s-import__note">
        {t('import_formats')}
        <button type="button" className="s-import__link" onClick={() => onOpenGuide()}>{t('view_guide')}</button>
      </p>
    </section>
  );
}
