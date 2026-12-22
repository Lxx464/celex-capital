import { useLang } from '../context/LangCtx';
import { useFmt } from '../context/CurrencyCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { direction, dirClass, signed, signedPct } from '../lib/portfolio';
import { useChangeFlash, flashClass } from '../lib/motion';
import TweenNum from '../ui/TweenNum';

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

/** `raw` is the number; `render` formats it. The cell tweens the number
 *  so the figure ticks to its new value and flashes in the direction
 *  it moved. */
function Cell({ label, raw, render, tone, priv = true, delta, unknown }) {
  const dir = useChangeFlash(raw);
  return (
    <div className="kpibar__cell">
      <span className="kpibar__label">{label}</span>
      <span className="kpibar__row">
        <span
          className={`kpibar__value${tone ? ' ' + tone : ''}${flashClass(dir)}`}
          {...(priv ? { 'data-private': '' } : {})}
        >
          {unknown ? '—' : <TweenNum value={raw} render={render} />}
        </span>
        {delta !== undefined && !unknown && <DeltaTag value={delta} />}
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
  const { metrics } = usePortfolio();

  return (
    <div className="kpibar" role="status" aria-live="polite">
      <Cell label={t('ux_value')} raw={metrics.totalValue} render={fmt} />
      <Cell
        label={t('ux_gain')}
        raw={metrics.totalGainEur}
        render={v => signed(v, fmt)}
        tone={dirClass(metrics.totalGainEur)}
        delta={metrics.totalGainPct}
        unknown={metrics.missingCost > 0 && !metrics.totalCost}
      />
      <Cell
        label={t('day_change')}
        raw={metrics.dayChangeEur}
        render={v => signed(v, fmt)}
        tone={dirClass(metrics.dayChangeEur)}
        delta={metrics.dayChangePct}
      />
      <div className="kpibar__cell kpibar__spacer" />
    </div>
  );
}
