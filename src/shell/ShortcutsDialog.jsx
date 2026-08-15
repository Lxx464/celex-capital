import { Dialog } from '../ui/Overlay';
import { useLang } from '../context/LangCtx';

const KEYS = [
  ['1 – 7', 'nav_screens'],
  ['p', 'privacy_mode'],
  ['d', 'density'],
  ['r', 'refresh'],
  ['Esc', 'close'],
];

export default function ShortcutsDialog({ open, onClose }) {
  const t = useLang();
  return (
    <Dialog open={open} onClose={onClose} title={t('shortcuts')}>
      <table className="cx-table">
        <tbody>
          {KEYS.map(([k, label]) => (
            <tr key={k}>
              <td className="u-mono cx-table__primary s-shortcuts__key">{k}</td>
              <td>{t(label)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Dialog>
  );
}
