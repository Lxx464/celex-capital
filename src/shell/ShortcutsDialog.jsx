import { Dialog } from '../ui/Overlay';
import { useLang } from '../context/LangCtx';

export default function ShortcutsDialog({ open, onClose }) {
  const t = useLang();
  const de = t('lang') === 'de';

  const groups = [
    {
      title: de ? 'Suche & Befehle' : 'Search & Commands',
      items: [
        { label: de ? 'Command Palette öffnen' : 'Open Command Palette', keys: ['⌘ / Ctrl', 'K'] },
      ],
    },
    {
      title: de ? 'Bereiche wechseln' : 'Switch Screens',
      items: [
        { label: de ? 'Reiter 1 bis 7 anspringen' : 'Jump to screen 1–7', keys: ['1', '–', '7'] },
      ],
    },
    {
      title: de ? 'Schnellsteuerung' : 'Quick Actions',
      items: [
        { label: t('privacy_mode'), keys: ['P'] },
        { label: t('density'), keys: ['D'] },
        { label: t('refresh'), keys: ['R'] },
      ],
    },
    {
      title: de ? 'Hilfe & Dialoge' : 'Dialogs & Help',
      items: [
        { label: de ? 'Dieses Tastenkürzel-Fenster' : 'Shortcuts Dialog', keys: ['?'] },
        { label: t('close'), keys: ['Esc'] },
      ],
    },
  ];

  return (
    <Dialog open={open} onClose={onClose} title={t('shortcuts')}>
      <div className="s-shortcuts">
        {groups.map((g, idx) => (
          <div key={idx} className="s-shortcuts__group">
            <span className="s-shortcuts__title">{g.title}</span>
            {g.items.map((item, j) => (
              <div key={j} className="s-shortcuts__row">
                <span className="s-shortcuts__label">{item.label}</span>
                <div className="s-shortcuts__keys">
                  {item.keys.map((k, ki) => (
                    <kbd key={ki} className="cx-kbd">{k}</kbd>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </Dialog>
  );
}
