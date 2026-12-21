import {
  LayoutDashboard, Table2, LineChart, PieChart,
  Coins, Calculator, Newspaper, Settings, BookOpen, MessageSquare,
} from 'lucide-react';
import { useLang } from '../context/LangCtx';
import { SCREENS } from '../hooks/useRoute';
import SlideMark from '../ui/SlideMark';

const ICONS = {
  overview: LayoutDashboard,
  positions: Table2,
  history: LineChart,
  allocation: PieChart,
  dividends: Coins,
  simulation: Calculator,
  news: Newspaper,
};

const LABEL_KEY = {
  overview: 'nav_overview',
  positions: 'nav_positions',
  history: 'nav_history',
  allocation: 'nav_allocation',
  dividends: 'nav_dividends',
  simulation: 'nav_simulation',
  news: 'nav_news',
};

export function CelexMark({ size = 20 }) {
  return (
    <img className="sidebar__logo" src="/celex-mark.svg?v=brand1" width={size} height={size} alt="" aria-hidden="true" />
  );
}

export default function Sidebar({ screen, onNavigate, hasData, onOpenSettings, onOpenGuide, onOpenFeedback, onBrandClick }) {
  const t = useLang();

  return (
    <nav className="sidebar" data-lenis-prevent aria-label={t('nav_primary')}>
      <button className="sidebar__brand" onClick={onBrandClick} aria-label="Celex Strategy">
        <CelexMark />
        <span className="sidebar__name">Celex Strategy</span>
      </button>

      <div className={`sidebar__group${hasData ? '' : ' sidebar__group--quiet'}`} role="tablist">
        {SCREENS.map((id, i) => {
          const Icon = ICONS[id];
          // Without a portfolio, every screen past Overview opens with sample
          // data, so a new visitor can look around instead of hitting a lock.
          const preview = !hasData && id !== 'overview';
          return (
            <div key={id}>
              <button
                role="tab"
                aria-selected={screen === id}
                title={preview ? t('nav_preview_hint') : t(LABEL_KEY[id])}
                className={`navitem${screen === id ? ' navitem--on' : ''}`}
                onClick={() => onNavigate(id)}
              >
                {screen === id && <SlideMark id="nav-active" className="cx-mark--nav" />}
                <span className="navitem__icon"><Icon size={14} strokeWidth={1.9} /></span>
                <span className="navitem__label">{t(LABEL_KEY[id])}</span>
                <span className="navitem__key">{i + 1}</span>
              </button>
            </div>
          );
        })}
      </div>

      <div className="sidebar__group sidebar__group--end">
        <button className="navitem" onClick={onOpenSettings} title={t('settings_nav')}>
          <span className="navitem__icon"><Settings size={14} strokeWidth={1.9} /></span>
          <span className="navitem__label">{t('settings_nav')}</span>
        </button>
        <button className="navitem" onClick={onOpenGuide} title={t('nav_guide')}>
          <span className="navitem__icon"><BookOpen size={14} strokeWidth={1.9} /></span>
          <span className="navitem__label">{t('nav_guide')}</span>
        </button>
        <button className="navitem" onClick={onOpenFeedback} title={t('feedback')}>
          <span className="navitem__icon"><MessageSquare size={14} strokeWidth={1.9} /></span>
          <span className="navitem__label">{t('feedback')}</span>
        </button>
      </div>
    </nav>
  );
}
