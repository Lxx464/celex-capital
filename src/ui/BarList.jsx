/**
 * Sorted horizontal bars — the readable form for many categories.
 * Every bar carries a direct value label, so identity is never colour-alone.
 * When values change (prices, a refresh, sector data arriving) a bar
 * resizes in place and a row that changes rank glides to its new place,
 * so the reader sees what moved instead of a list that jumps.
 */
import { motion } from 'motion/react';
import { SNAP } from '../lib/fm';
import { fmtPercent } from '../lib/numfmt';
export default function BarList({ segments, onSelect, selectedKey, formatValue, hoverKey, onHover }) {
  const max = segments.reduce((m, s) => Math.max(m, s.pct), 0) || 1;

  // Measure the rows only when their order changes, not on every hover or refresh.
  const order = segments.map(s => s.key).join('|');

  return (
    <ul className="chart-bars">
      {segments.map((seg, i) => {
        const dim = (selectedKey && selectedKey !== seg.key) || (hoverKey && hoverKey !== seg.key);
        return (
          <motion.li layout="position" layoutDependency={order} transition={SNAP} key={seg.key} className={`chart-bars__row${dim ? ' is-dim' : ''}${hoverKey === seg.key ? ' is-hover' : ''}${selectedKey === seg.key ? ' is-selected' : ''}`}>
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
          </motion.li>
        );
      })}
    </ul>
  );
}
