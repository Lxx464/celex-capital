import { useLang } from '../context/LangCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import PerformanceChart from '../components/PerformanceChart';

/**
 * Portfolio and benchmark are plotted as percentage change from the start
 * of the range — one shared axis, never two scales.
 */
export default function HistoryScreen() {
  const t = useLang();
  const { holdings } = usePortfolio();

  return (
    <section className="cx-panel s-history">
      <header className="cx-panel__head">
        <h2 className="cx-panel__title">{t('perf_title')}</h2>
        <span className="u-ink-3 s-history__note">{t('indexed_note')}</span>
      </header>
      <div className="cx-panel__body">
        <PerformanceChart holdings={holdings} />
      </div>
    </section>
  );
}
