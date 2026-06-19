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
    <div className="donut-container" style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 130 130" shapeRendering="geometricPrecision" textRendering="optimizeLegibility" style={{ transform: 'rotate(-90deg)', overflow: 'visible' }}>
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
              style={{
                transition: 'all 0.4s cubic-bezier(0.25, 1, 0.5, 1)',
                cursor: 'pointer',
                opacity: anyHovered ? (isHovered ? 1 : 0.4) : 1,
                transform: isHovered ? 'scale(1.03)' : 'scale(1)',
                transformOrigin: '65px 65px',
                zIndex: isHovered ? 10 : 1
              }}
            />
          );
          offset += dash + (segments.length > 1 ? gap : 0);
          return el;
        })}
      </svg>
      
      {/* Centerpiece Text with Smooth Swap */}
      <div className="donut-center" style={{
        position: 'absolute',
        top: 0, left: 0, right: 0, bottom: 0,
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        textAlign: 'center', pointerEvents: 'none'
      }}>
        <div key={hoveredIndex} className="donut-text-anim" style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center'
        }}>
          <span style={{ 
            fontSize: labelSize, fontWeight: 600, color: 'var(--text-secondary)',
            textTransform: 'uppercase', letterSpacing: '0.08em',
            marginBottom: 4
          }}>
            {hoveredSeg ? hoveredSeg.label : t('total_assets')}
          </span>
          <span style={{
            fontFamily: 'var(--font-mono)', fontSize: valSize, fontWeight: 800,
            color: 'var(--text-primary)', letterSpacing: '-0.02em', ...maskStyle(isPrivacyMode)
          }}>
            {hoveredSeg ? fmt(hoveredSeg.val) : fmt(totalValue)}
          </span>
          {hoveredSeg && (
            <span style={{
              fontSize: pctSize, fontWeight: 700, color: 'var(--text-secondary)', marginTop: 4
            }}>
              {hoveredSeg.pct.toFixed(1)}% {t('allocation_suffix')}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
