import { LayoutDashboard, Table2, Coins, MoreHorizontal, Search } from 'lucide-react';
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
export default function MobileNav({ screen, onNavigate, onOpenMore, onOpenCommand }) {
  const t = useLang();
  const inSheet = !PRIMARY.some(p => p.id === screen);

  return (
    <nav className="mobilenav" aria-label={t('nav_primary')}>
      <div className="mobilenav__bar">
      {PRIMARY.map(({ id, key, Icon }) => (
        <button
          key={id}
          aria-current={screen === id ? 'page' : undefined}
          className={`mobilenav__item${screen === id ? ' mobilenav__item--on' : ''}`}
          onClick={() => onNavigate(id)}
        >
          {screen === id && <SlideMark id="mobilenav-active" className="cx-mark--tab" />}
          <Icon size={22} strokeWidth={1.7} />
          {t(key)}
        </button>
      ))}
      <button
        className={`mobilenav__item${inSheet ? ' mobilenav__item--on' : ''}`}
        aria-haspopup="dialog"
        onClick={onOpenMore}
      >
        {inSheet && <SlideMark id="mobilenav-active" className="cx-mark--tab" />}
        <MoreHorizontal size={22} strokeWidth={1.7} />
        {t('nav_more')}
      </button>
      </div>
      <button type="button" className="mobilenav__search" aria-label={t('global_search')} onClick={onOpenCommand}><Search size={21} strokeWidth={1.9} aria-hidden="true" /></button>
    </nav>
  );
}
