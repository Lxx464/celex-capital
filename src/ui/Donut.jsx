import { fmtPercent } from '../lib/numfmt';
import { useState, useId } from 'react';

/**
 * Donut for part-to-whole with few slices only. Anything with more than a
 * handful of categories belongs in BarList — a twelve-segment donut is
 * guesswork. A 2px ground-coloured gap separates adjacent segments.
 * When the shares change, each arc grows or shrinks in place (CSS
 * transition on its dash), so the change itself is visible.
 */
export default function Donut({ segments, size = 150, thickness = 16, centerLabel, centerValue, formatValue, onSelect, selectedKey, hoverKey, onHover }) {
  // Hover is local unless the parent links it to a legend or list
  // (`hoverKey` + `onHover`), so both sides highlight the same slice.
  const maskId = `donut-${useId().replace(/:/g, '')}`;
  const [localHover, setLocalHover] = useState(null);
  const hover = hoverKey !== undefined ? hoverKey : localHover;
  const setHover = key => { setLocalHover(key); if (onHover) onHover(key); };
  const hovered = hover ? segments.find(s => s.key === hover) : null;
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  const gap = 2;

  // Screen readers get the whole distribution as one sentence; the bar
  // list or legend next to every donut carries the interactive version.
  const summary = `${centerLabel ? centerLabel + ': ' : ''}${segments.map(s => `${s.label} ${fmtPercent(s.pct, 1)}`).join(', ')}`;

  let offset = 0;

  return (
    <div
      className="chart-donut"
      style={{ width: size, height: size }}
      onMouseLeave={() => setHover(null)}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={summary}>
        <circle
          cx={size / 2} cy={size / 2} r={r}
          fill="none" stroke="var(--bg-raised)" strokeWidth={thickness}
        />
        {/* Draw-in: a mask ring sweeps open once per mount (CSS
            stroke-dashoffset), so segments appear in reading order. */}
        <defs>
          <mask id={maskId}>
            <circle
              cx={size / 2} cy={size / 2} r={r}
              fill="none" stroke="#fff" strokeWidth={thickness + 2}
              className="chart-donut__reveal"
              style={{ '--c': c }}
            />
          </mask>
        </defs>
        <g mask={`url(#${maskId})`}>
        {segments.map(seg => {
          const len = Math.max((seg.pct / 100) * c - gap, 0.5);
          const dash = `${len} ${c - len}`;
          const dashOffset = -offset;
          offset += (seg.pct / 100) * c;
          const dim = (hover && hover !== seg.key) || (selectedKey && selectedKey !== seg.key);
          return (
            <circle
              key={seg.key}
              cx={size / 2} cy={size / 2} r={r}
              fill="none"
              stroke={seg.color}
              strokeWidth={thickness}
              style={{ strokeDasharray: dash, strokeDashoffset: dashOffset }}
              opacity={dim ? 0.28 : 1}
              className="chart-donut__seg"
              onMouseEnter={() => setHover(seg.key)}
              onMouseLeave={() => setHover(null)}
              onClick={() => onSelect && onSelect(selectedKey === seg.key ? null : seg.key)}
            />
          );
        })}
        </g>
      </svg>
      <div className="chart-donut__center">
        <span className="chart-donut__label">{hovered ? hovered.label : centerLabel}</span>
        {hovered
          ? <span className="chart-donut__value num">{fmtPercent(hovered.pct, 1)}</span>
          : <span className="chart-donut__value num" data-private>{centerValue}</span>}
        {hovered && formatValue && (
          <span className="chart-donut__sub num" data-private>{formatValue(hovered.val)}</span>
        )}
      </div>
    </div>
  );
}
