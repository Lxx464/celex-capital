import { useLang } from '../context/LangCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { DEMO_DEPOTS } from '../data/demoDepots';
import { pathOf } from '../hooks/useRoute';
import SlideMark from '../ui/SlideMark';

/**
 * Switch between the sample portfolios of the demo. Real links, since each
 * one has its own address; a plain click stays on the screen and swaps the
 * data without a reload.
 */
export default function DemoDepots({ screen, lang }) {
  const t = useLang();
  const { depotId, showDemo } = usePortfolio();
  return (
    <nav className="cx-seg demo-depots" aria-label={t('demo_depots')}>
      {DEMO_DEPOTS.map(({ id }) => (
        <a
          key={id}
          href={pathOf(screen, true, lang, id)}
          aria-current={id === depotId ? 'page' : undefined}
          className={`cx-seg__btn${id === depotId ? ' cx-seg__btn--on' : ''}`}
          onClick={e => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            if (id !== depotId) showDemo(screen, id);
          }}
        >
          {id === depotId && <SlideMark id="demo-depot" />}
          {t('demo_depot_' + id)}
        </a>
      ))}
    </nav>
  );
}
