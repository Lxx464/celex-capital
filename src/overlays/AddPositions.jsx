import { Dialog } from '../ui/Overlay';
import { useLang } from '../context/LangCtx';
import ImportWays from '../components/import/ImportWays';

/** Adds to an existing portfolio: by hand, from a file or with the guide of a broker. */
export default function AddPositions({ open, onClose, onImportFile, onManualEntry, onOpenGuide }) {
  const t = useLang();
  return (
    <Dialog open={open} onClose={onClose} title={t('next_import')}>
      <div className="u-stack add-positions">
        <p>{t('add_positions_hint')}</p>
        <ImportWays manualFirst onImportFile={onImportFile} onManualEntry={onManualEntry} onOpenGuide={onOpenGuide} />
      </div>
    </Dialog>
  );
}
