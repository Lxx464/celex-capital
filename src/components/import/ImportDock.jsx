import { useLang } from '../../context/LangCtx';
import ImportWays from './ImportWays';

/** Import step of the start page, without a mandatory wizard. */
export default function ImportDock({ dockRef, onImportFile, onManualEntry, onOpenGuide }) {
  const t = useLang();
  return (
    <section ref={dockRef} className="s-import-dock" tabIndex={-1} aria-label={t('import_csv')}>
      <div className="s-import-dock__header">
        <h2 className="s-import-dock__title">{t('story_step_4_title')}</h2>
        <p className="s-import-dock__desc">{t('story_step_4_desc')}</p>
      </div>
      <ImportWays onImportFile={onImportFile} onManualEntry={onManualEntry} onOpenGuide={onOpenGuide} />
    </section>
  );
}
