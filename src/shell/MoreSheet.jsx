import { LineChart, PieChart, Calculator, Newspaper, Settings, BookOpen, MessageSquare } from 'lucide-react';
import { Drawer } from '../ui/Overlay';
import { useLang } from '../context/LangCtx';
import { SCREENS } from '../hooks/useRoute';

const ICONS = { history: LineChart, allocation: PieChart, simulation: Calculator, news: Newspaper };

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
    <Drawer open={open} onClose={onClose} title={t('nav_more')} variant="sheet">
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
              <span className="navitem__icon">{(() => { const I = ICONS[id]; return <I size={14} strokeWidth={1.9} />; })()}</span>
              <span className="navitem__label">{t(LABEL_KEY[id])}</span>
            </button>
          </div>
        ))}
      </div>
      <div className="sidebar__group">
        <button className="navitem" onClick={onOpenSettings}>
          <span className="navitem__icon"><Settings size={14} strokeWidth={1.9} /></span>
          <span className="navitem__label">{t('settings_nav')}</span>
        </button>
        <button className="navitem" onClick={onOpenGuide}>
          <span className="navitem__icon"><BookOpen size={14} strokeWidth={1.9} /></span>
          <span className="navitem__label">{t('nav_guide')}</span>
        </button>
        <button className="navitem" onClick={onOpenFeedback}>
          <span className="navitem__icon"><MessageSquare size={14} strokeWidth={1.9} /></span>
          <span className="navitem__label">{t('feedback')}</span>
        </button>
      </div>
    </Drawer>
  );
}
