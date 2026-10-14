import { LayoutDashboard, Table2, Coins, MoreHorizontal } from 'lucide-react';
import { useLang } from '../context/LangCtx';
import SlideMark from '../ui/SlideMark';

const PRIMARY = [
  { id: 'overview', key: 'nav_overview', Icon: LayoutDashboard },
  { id: 'positions', key: 'nav_positions', Icon: Table2 },
  { id: 'dividends', key: 'nav_dividends', Icon: Coins },
];

/**
 * Mobile is deliberately reduced: three core screens plus a sheet for
 * everything else. The dense terminal grid is desktop-only.
 */
export default function MobileNav({ screen, onNavigate, hasData, onOpenMore }) {
  const t = useLang();
  const inSheet = !PRIMARY.some(p => p.id === screen);

  return (
    <nav className="mobilenav" role="tablist">
      {PRIMARY.map(({ id, key, Icon }) => (
        <button
          key={id}
          role="tab"
          aria-selected={screen === id}
          disabled={!hasData && id !== 'overview'}
          className={`mobilenav__item${screen === id ? ' mobilenav__item--on' : ''}`}
          onClick={() => onNavigate(id)}
        >
          {screen === id && <SlideMark id="mobilenav-active" className="cx-mark--tab" />}
          <Icon size={18} strokeWidth={1.8} />
          {t(key)}
        </button>
      ))}
      <button
        className={`mobilenav__item${inSheet ? ' mobilenav__item--on' : ''}`}
        onClick={onOpenMore}
      >
        {inSheet && <SlideMark id="mobilenav-active" className="cx-mark--tab" />}
        <MoreHorizontal size={18} strokeWidth={1.8} />
        {t('nav_more')}
      </button>
    </nav>
  );
}
