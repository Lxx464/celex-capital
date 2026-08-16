import {
  LayoutDashboard, Table2, LineChart, PieChart,
  Coins, Calculator, Newspaper, Settings, BookOpen, MessageSquare,
} from 'lucide-react';
import { useLang } from '../context/LangCtx';
import { SCREENS } from '../lib/useRoute';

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
      <defs>
        <linearGradient id="cx-mark-g" x1="72" y1="448" x2="440" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6E8BFF" />
          <stop offset="52%" stopColor="#A855F7" />
          <stop offset="100%" stopColor="#E000FF" />
        </linearGradient>
        <mask id="cx-mark-m">
          <rect width="512" height="512" fill="white" />
          <path d="M 72 448 C 160 448 380 72 440 60" stroke="black" strokeWidth="54" strokeLinecap="round" fill="none" />
        </mask>
      </defs>
      <path d="M 72 64 L 440 448" stroke="#A1A1AA" strokeOpacity="0.72" strokeWidth="30" strokeLinecap="round" mask="url(#cx-mark-m)" />
      <path d="M 72 448 C 160 448 380 72 440 60" stroke="url(#cx-mark-g)" strokeWidth="30" strokeLinecap="round" />
    </svg>
  );
}

export default function Sidebar({ screen, onNavigate, hasData, onOpenSettings, onOpenGuide, onOpenFeedback, onBrandClick }) {
  const t = useLang();

  return (
    <nav className="sidebar" aria-label={t('nav_overview')}>
      <button className="sidebar__brand" onClick={onBrandClick} aria-label="Celex">
        <CelexMark />
        <span className="sidebar__name">Celex</span>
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
                title={locked ? t('locked_hint') : undefined}
                className={`navitem${screen === id ? ' navitem--on' : ''}${locked ? ' navitem--locked' : ''}`}
                onClick={locked ? undefined : () => onNavigate(id)}
              >
                <span className="navitem__icon"><Icon size={14} strokeWidth={1.9} /></span>
                {t(LABEL_KEY[id])}
                <span className="navitem__key">{i + 1}</span>
              </button>
            </div>
          );
        })}
      </div>

      <div className="sidebar__group sidebar__group--end">
        <button className="navitem" onClick={onOpenSettings}>
          <span className="navitem__icon"><Settings size={14} strokeWidth={1.9} /></span>
          {t('settings_nav')}
        </button>
        <button className="navitem" onClick={onOpenGuide}>
          <span className="navitem__icon"><BookOpen size={14} strokeWidth={1.9} /></span>
          {t('nav_guide')}
        </button>
        <button className="navitem" onClick={onOpenFeedback}>
          <span className="navitem__icon"><MessageSquare size={14} strokeWidth={1.9} /></span>
          Feedback
        </button>
      </div>
    </nav>
  );
}
