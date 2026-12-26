import { Dialog } from '../ui/Overlay';
import { useLang } from '../context/LangCtx';
import '../styles/06-screens/shortcuts.css';

export default function ShortcutsDialog({ open, onClose }) {
  const t = useLang();

  const groups = [
    {
      title: t('sc_search_cmds'),
      items: [
        { label: t('sc_open_cmd'), keys: ['⌘ / Ctrl', 'K'] },
      ],
    },
    {
      title: t('sc_switch_screens'),
      items: [
        { label: t('sc_jump_screens'), keys: ['1', '–', '7'] },
      ],
    },
    {
      title: t('sc_quick_actions'),
      items: [
        { label: t('privacy_mode'), keys: ['P'] },
        { label: t('density'), keys: ['D'] },
        { label: t('refresh'), keys: ['R'] },
        { label: t('undo_title'), keys: ['⌘ / Ctrl', 'Z'] },
      ],
    },
    {
      title: t('sc_news'),
      items: [
        { label: t('sc_news_move'), keys: ['J', 'K'] },
        { label: t('sc_news_open'), keys: ['Enter'] },
        { label: t('sc_news_clear'), keys: ['Esc'] },
      ],
    },
    {
      title: t('sc_dialogs_help'),
      items: [
        { label: t('sc_this_dialog'), keys: ['?'] },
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
