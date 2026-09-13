import { Drawer } from '../ui/Overlay';
import { useLang } from '../context/LangCtx';
import { SCREENS } from '../lib/useRoute';

const PRIMARY = ['overview', 'positions', 'dividends'];
const LABEL_KEY = {
  history: 'nav_history', allocation: 'nav_allocation',
  simulation: 'nav_simulation', news: 'nav_news',
};

/** Mobile overflow: the screens the bottom bar has no room for. */
export default function MoreSheet({ open, onClose, screen, onNavigate, hasData, onOpenSettings, onOpenGuide, onOpenFeedback }) {
  const t = useLang();
  const rest = SCREENS.filter(id => !PRIMARY.includes(id));

  return (
    <Drawer open={open} onClose={onClose} title={t('nav_more')}>
      <div className="sidebar__group">
        {rest.map(id => (
          <div
            key={id}
            onClick={!hasData ? () => onNavigate(id) : undefined}
            style={!hasData ? { cursor: 'not-allowed' } : undefined}
          >
            <button
              disabled={!hasData}
              className={`navitem${screen === id ? ' navitem--on' : ''}${!hasData ? ' navitem--locked' : ''}`}
              onClick={!hasData ? undefined : () => onNavigate(id)}
            >
              {t(LABEL_KEY[id])}
            </button>
          </div>
        ))}
      </div>
      <div className="sidebar__group">
        <button className="navitem" onClick={onOpenSettings}>{t('settings_nav')}</button>
        <button className="navitem" onClick={onOpenGuide}>{t('nav_guide')}</button>
        <button className="navitem" onClick={onOpenFeedback}>{t('feedback')}</button>
      </div>
    </Drawer>
  );
}
