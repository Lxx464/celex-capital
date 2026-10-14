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
    <svg className="sidebar__logo" width={size} height={size} viewBox="0 0 512 512" fill="none" aria-hidden="true">
      <rect width="512" height="512" rx="112" fill="#141938" />
      <g fill="#F1EBDD">
        <rect x="104" y="104" width="48" height="48" rx="8" />
        <rect x="168" y="168" width="48" height="48" rx="8" />
        <rect x="232" y="232" width="48" height="48" rx="8" />
        <rect x="296" y="296" width="48" height="48" rx="8" />
        <rect x="360" y="360" width="48" height="48" rx="8" />
        <rect x="360" y="104" width="48" height="48" rx="8" />
        <rect x="296" y="168" width="48" height="48" rx="8" />
        <rect x="168" y="296" width="48" height="48" rx="8" />
        <rect x="104" y="360" width="48" height="48" rx="8" />
      </g>
    </svg>
  );
}

export default function Sidebar({ screen, onNavigate, hasData, onOpenSettings, onOpenGuide, onOpenFeedback, onBrandClick }) {
  const t = useLang();

  return (
    <nav className="sidebar" aria-label={t('nav_overview')}>
      <button className="sidebar__brand" onClick={onBrandClick} aria-label="Celex Strategy">
        <CelexMark />
        <span className="sidebar__name">Celex Strategy</span>
      </button>

      <div className="sidebar__group" role="tablist">
        {SCREENS.map((id, i) => {
          const Icon = ICONS[id];
          // Everything past Overview needs imported holdings. Showing the
          // locked entries tells the user what import unlocks.
          const locked = !hasData && id !== 'overview';
          return (
            <div
              key={id}
              onClick={locked ? () => onNavigate(id) : undefined}
              style={locked ? { cursor: 'not-allowed' } : undefined}
            >
              <button
                role="tab"
                aria-selected={screen === id}
                disabled={locked}
                title={locked ? t('locked_hint') : t(LABEL_KEY[id])}
                className={`navitem${screen === id ? ' navitem--on' : ''}${locked ? ' navitem--locked' : ''}`}
                onClick={locked ? undefined : () => onNavigate(id)}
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
