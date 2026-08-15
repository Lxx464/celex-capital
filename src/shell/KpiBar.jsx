import { useLang } from '../context/LangCtx';
import { useFmt } from '../context/CurrencyCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { dirClass, signed, signedPct } from '../lib/portfolio';

function Cell({ label, value, tone, flash, priv = true }) {
  return (
    <div className="kpibar__cell">
      <span className="kpibar__label">{label}</span>
      <span
        className={`kpibar__value${tone ? ' ' + tone : ''}${flash ? ' cx-flash' : ''}`}
        {...(priv ? { 'data-private': '' } : {})}
      >
        {value}
      </span>
    </div>
  );
}

/**
 * The headline numbers, visible on every data screen. This is only
 * possible because live prices moved out of PortfolioTab into context.
 */
export default function KpiBar() {
  const t = useLang();
  const fmt = useFmt();
  const { metrics, updatedKeys } = usePortfolio();
  const flash = updatedKeys.size > 0;

  return (
    <div className="kpibar" role="status" aria-live="polite">
      <Cell label={t('net_value')} value={fmt(metrics.totalValue)} flash={flash} />
      <Cell
        label={t('unrealized_pnl')}
        value={signed(metrics.totalGainEur, fmt)}
        tone={dirClass(metrics.totalGainEur)}
        flash={flash}
      />
      <Cell
        label={t('total_return')}
        value={signedPct(metrics.totalGainPct)}
        tone={dirClass(metrics.totalGainPct)}
        flash={flash}
        priv={false}
      />
      <Cell
        label={t('day_change')}
        value={signedPct(metrics.dayChangePct)}
        tone={dirClass(metrics.dayChangePct)}
        flash={flash}
        priv={false}
      />
      <div className="kpibar__cell kpibar__spacer" />
    </div>
  );
}
