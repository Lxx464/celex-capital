import { eur, maskStyle } from '../lib/utils';
import { usePrivacy } from '../context/PrivacyCtx';
import { useFmt } from '../context/CurrencyCtx';

export default function InsightDonut({ segments, label, selectedKey, onSelectSegment, size = 110 }) {
  const fmt = useFmt();
  const { isPrivacyMode } = usePrivacy();
  const activeIdx = (selectedKey !== undefined && selectedKey !== null)
    ? segments.findIndex(s => s.key === selectedKey)
    : -1;
  const hasActive = activeIdx !== -1;
  const seg = hasActive ? segments[activeIdx] : null;
  const r = Math.round(size * 0.39);
  const cx = size / 2;
  const cy = size / 2;
  const circ = 2 * Math.PI * r;
  const gap = 2;
  const strokeNormal = Math.round(size * 0.18);
  const strokeActive = Math.round(size * 0.22);
  const dy = Math.sqrt(size / 110);
  const textSizes = size >= 160
    ? { label: 12, pct: 22, val: 10 }
    : size >= 120
    ? { label: 11, pct: 20, val: 10 }
    : { label: 10, pct: 18, val: 9 };
  const total = segments.reduce((s, g) => s + g.pct, 0) || 1;
  let offset = 0;
  return (
    <div className="id-wrap">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} shapeRendering="geometricPrecision" textRendering="optimizeLegibility" style={{ flexShrink: 0, cursor: 'pointer' }}>
        <circle cx={cx} cy={cy} r={r} fill="none" style={{ stroke: 'var(--surface-card)' }} strokeWidth={strokeNormal} />
        {segments.map((s, i) => {
          const frac = s.pct / total;
          const dash = Math.max(0, frac * (circ - segments.length * gap));
          const el = (
            <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={s.color}
              strokeWidth={activeIdx === i ? strokeActive : strokeNormal}
              strokeDasharray={`${dash} ${circ}`} strokeDashoffset={-(offset + i * gap)}
              style={{ transform: 'rotate(-90deg)', transformOrigin: `${cx}px ${cy}px`, transition: 'stroke-width .2s', cursor: 'pointer' }}
              onClick={() => {
                if (onSelectSegment) {
                  onSelectSegment(activeIdx === i ? null : s.key);
                }
              }} />
          );
          offset += dash;
          return el;
        })}
        <text x={cx} y={cy - Math.round(8 * dy)} textAnchor="middle" fontSize={textSizes.label} fill="var(--text-secondary)" letterSpacing=".08em" style={{ fontFamily: 'var(--font-mono)', textRendering: 'optimizeLegibility' }}>
          {seg ? seg.label.slice(0, 10) : label}
        </text>
        <text x={cx} y={cy + Math.round(10 * dy)} textAnchor="middle" fontSize={textSizes.pct} fontWeight="600" fill="var(--text-primary)" style={{ fontFamily: 'var(--font-mono)', textRendering: 'optimizeLegibility' }}>
          {seg ? `${seg.pct.toFixed(1)}%` : ''}
        </text>
        <text x={cx} y={cy + Math.round(26 * dy)} textAnchor="middle" fontSize={textSizes.val} fill="var(--text-secondary)" style={{ fontFamily: 'var(--font-mono)', textRendering: 'optimizeLegibility', ...maskStyle(isPrivacyMode) }}>
          {seg ? fmt(seg.val) : ''}
        </text>
      </svg>
      <div className="id-legend">
        {segments.map((s, i) => (
          <div key={i} className={`id-row${activeIdx===i?' id-row--on':''}`} onClick={() => {
            if (onSelectSegment) {
              onSelectSegment(activeIdx === i ? null : s.key);
            }
          }}>
            <div className="id-dot" style={{ background: s.color }} />
            <span className="id-name">{s.label}</span>
            <span className="id-pct">{s.pct.toFixed(1)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
