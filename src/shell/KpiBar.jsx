import { useLang } from '../context/LangCtx';
import { useFmt } from '../context/CurrencyCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { direction, dirClass, signed, signedPct } from '../lib/portfolio';

const ARROW = { up: '↗', down: '↘', flat: '→' };

/** Direction tag: `↗ +14,42 %`. The arrow carries the direction, the tint repeats it. */
export function DeltaTag({ value, digits = 2 }) {
  const dir = direction(value);
  return (
    <span className={`cx-tag cx-tag--delta${dir === 'flat' ? '' : ' cx-tag--' + dir}`}>
      <span aria-hidden="true">{ARROW[dir]}</span>
      {signedPct(value, digits)}
    </span>
  );
}

function Cell({ label, value, tone, flash, priv = true, delta }) {
  return (
    <div className="kpibar__cell">
      <span className="kpibar__label">{label}</span>
      <span className="kpibar__row">
        <span
          className={`kpibar__value${tone ? ' ' + tone : ''}${flash ? ' cx-flash' : ''}`}
          {...(priv ? { 'data-private': '' } : {})}
        >
          {value}
        </span>
        {delta !== undefined && <DeltaTag value={delta} />}
      </span>
    </div>
  );
}

/**
 * The headline numbers, visible on every data screen. This is only
 * possible because live prices moved out of PortfolioTab into context.
 * Each absolute figure carries its relative delta as a tag, so the
 * number and its context read as one unit.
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
        delta={metrics.totalGainPct}
      />
      <Cell
        label={t('day_change')}
        value={signed(metrics.dayChangeEur, fmt)}
        tone={dirClass(metrics.dayChangeEur)}
        flash={flash}
        delta={metrics.dayChangePct}
      />
      <div className="kpibar__cell kpibar__spacer" />
    </div>
  );
}
