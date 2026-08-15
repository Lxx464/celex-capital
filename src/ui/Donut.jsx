import { useState } from 'react';

/**
 * Donut for part-to-whole with few slices only. Anything with more than a
 * handful of categories belongs in BarList — a twelve-segment donut is
 * guesswork. A 2px ground-coloured gap separates adjacent segments.
 */
export default function Donut({ segments, size = 150, thickness = 16, centerLabel, centerValue, onSelect, selectedKey }) {
  const [hover, setHover] = useState(null);
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  const gap = 2;

  let offset = 0;

  return (
    <div className="chart-donut" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img">
        <circle
          cx={size / 2} cy={size / 2} r={r}
          fill="none" stroke="var(--bg-raised)" strokeWidth={thickness}
        />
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
              strokeDasharray={dash}
              strokeDashoffset={dashOffset}
              opacity={dim ? 0.28 : 1}
              className="chart-donut__seg"
              onMouseEnter={() => setHover(seg.key)}
              onMouseLeave={() => setHover(null)}
              onClick={() => onSelect && onSelect(selectedKey === seg.key ? null : seg.key)}
            >
              <title>{`${seg.label}: ${seg.pct.toFixed(1)}%`}</title>
            </circle>
          );
        })}
      </svg>
      <div className="chart-donut__center">
        <span className="chart-donut__label">{centerLabel}</span>
        <span className="chart-donut__value num" data-private>{centerValue}</span>
      </div>
    </div>
  );
}
