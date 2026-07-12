import { useState } from 'react';
import { useLang } from '../context/LangCtx';
import { eur, maskStyle } from '../lib/utils';
import { usePrivacy } from '../context/PrivacyCtx';
import { useFmt } from '../context/CurrencyCtx';

export default function DonutChart({ segments, totalValue, size = 260, strokeWidth = 24 }) {
  const t = useLang();
  const fmt = useFmt();
  const r = 50, cx = 65, cy = 65, circ = 2 * Math.PI * r, gap = 2;
  const [hoveredIndex, setHoveredIndex] = useState(null);
  
  const total = segments.reduce((s, seg) => s + seg.val, 0);
  let offset = 0;

  const hoveredSeg = hoveredIndex !== null ? segments[hoveredIndex] : null;
  const { isPrivacyMode } = usePrivacy();

  // Dynamic font sizing for centerpiece readability based on chart diameter
  const labelSize = size > 300 ? 13 : 11;
  const valSize = size > 300 ? 26 : 20;
  const pctSize = size > 300 ? 14 : 12;

  return (
    <div className="donut-container" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 130 130" shapeRendering="geometricPrecision" textRendering="optimizeLegibility" className="donut-svg">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--surface)" strokeWidth={strokeWidth} />
        {segments.map((seg, i) => {
          const frac = seg.val / (total || 1);
          const dash = Math.max(0, frac * (circ - (segments.length > 1 ? segments.length * gap : 0)));
          const isHovered = hoveredIndex === i;
          const anyHovered = hoveredIndex !== null;
          
          const el = (
            <circle
              key={seg.label + i}
              className="donut-segment"
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={seg.color}
              strokeWidth={strokeWidth}
              strokeDasharray={`${dash} ${circ}`}
              strokeDashoffset={-offset}
              strokeLinecap="round"
              onMouseEnter={() => setHoveredIndex(i)}
              onMouseLeave={() => setHoveredIndex(null)}
              className="donut-segment"
              style={{
                opacity: anyHovered ? (isHovered ? 1 : 0.4) : 1,
                transform: isHovered ? 'scale(1.03)' : 'scale(1)',
                zIndex: isHovered ? 10 : 1
              }}
            />
          );
          offset += dash + (segments.length > 1 ? gap : 0);
          return el;
        })}
      </svg>
      
      {/* Centerpiece Text with Smooth Swap */}
      <div className="donut-center">
        <div key={hoveredIndex} className="donut-text-anim">
          <span className="donut-label" style={{ fontSize: labelSize }}>
            {hoveredSeg ? hoveredSeg.label : t('total_assets')}
          </span>
          <span className="donut-value" style={{ fontSize: valSize, ...maskStyle(isPrivacyMode) }}>
            {hoveredSeg ? fmt(hoveredSeg.val) : fmt(totalValue)}
          </span>
          {hoveredSeg && (
            <span className="donut-pct-label" style={{ fontSize: pctSize }}>
              {hoveredSeg.pct.toFixed(1)}% {t('allocation_suffix')}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
