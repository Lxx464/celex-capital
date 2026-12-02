/**
 * Sorted horizontal bars — the readable form for many categories.
 * Every bar carries a direct value label, so identity is never colour-alone.
 */
import { fmtPercent } from '../lib/numfmt';
export default function BarList({ segments, onSelect, selectedKey, formatValue, hoverKey, onHover }) {
  const max = segments.reduce((m, s) => Math.max(m, s.pct), 0) || 1;

  return (
    <ul className="chart-bars">
      {segments.map((seg, i) => {
        const dim = (selectedKey && selectedKey !== seg.key) || (hoverKey && hoverKey !== seg.key);
        return (
          <li key={seg.key} className={`chart-bars__row${dim ? ' is-dim' : ''}${hoverKey === seg.key ? ' is-hover' : ''}${selectedKey === seg.key ? ' is-selected' : ''}`}>
            <button
              className="chart-bars__hit"
              onClick={() => onSelect && onSelect(selectedKey === seg.key ? null : seg.key)}
              onMouseEnter={() => onHover && onHover(seg.key)}
              onMouseLeave={() => onHover && onHover(null)}
              onFocus={() => onHover && onHover(seg.key)}
              onBlur={() => onHover && onHover(null)}
              aria-pressed={selectedKey === seg.key}
            >
              <span className="chart-bars__label">
                <span className="chart-bars__swatch" aria-hidden="true" style={{ background: seg.color }} />
                {seg.label}
              </span>
              <span className="chart-bars__track" aria-hidden="true">
                <span
                  className="chart-bars__fill"
                  style={{ width: `${(seg.pct / max) * 100}%`, background: seg.color, '--i': i }}
                />
              </span>
              <span className="chart-bars__value num">
                {fmtPercent(seg.pct, 1)}
                {formatValue && <span className="chart-bars__abs" data-private>{formatValue(seg.val)}</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
