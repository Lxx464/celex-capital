import { eur, maskStyle } from '../lib/utils';
import { usePrivacy } from '../context/PrivacyCtx';
import { useFmt } from '../context/CurrencyCtx';

export default function InsightDonut({ segments, label, selectedKey, onSelectSegment }) {
  const fmt = useFmt();
  const { isPrivacyMode } = usePrivacy();
  const activeIdx = (selectedKey !== undefined && selectedKey !== null)
    ? segments.findIndex(s => s.key === selectedKey)
    : -1;
  const hasActive = activeIdx !== -1;
  const seg = hasActive ? segments[activeIdx] : null;
  const r = 43, cx = 55, cy = 55, circ = 2 * Math.PI * r, gap = 2;
  const total = segments.reduce((s, g) => s + g.pct, 0) || 1;
  let offset = 0;
  return (
    <div className="id-wrap">
      <svg width="110" height="110" viewBox="0 0 110 110" shapeRendering="geometricPrecision" textRendering="optimizeLegibility" style={{ flexShrink: 0, cursor: 'pointer' }}>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--surface)" strokeWidth="20" />
        {segments.map((s, i) => {
          const frac = s.pct / total;
          const dash = Math.max(0, frac * (circ - segments.length * gap));
          const el = (
            <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={s.color}
              strokeWidth={activeIdx === i ? 24 : 20}
              strokeDasharray={`${dash} ${circ}`} strokeDashoffset={-(offset + i * gap)}
              style={{ transform: 'rotate(-90deg)', transformOrigin: '55px 55px', transition: 'stroke-width .2s', cursor: 'pointer' }}
              onClick={() => {
                if (onSelectSegment) {
                  onSelectSegment(activeIdx === i ? null : s.key);
                }
              }} />
          );
          offset += dash;
          return el;
        })}
        <text x={cx} y={cy - 8} textAnchor="middle" fontFamily="monospace" fontSize="10" fill="var(--text-secondary)" letterSpacing=".08em" style={{ textRendering: 'optimizeLegibility' }}>
          {seg ? seg.label.slice(0, 10) : label}
        </text>
        <text x={cx} y={cy + 10} textAnchor="middle" fontFamily="serif" fontSize="18" fontWeight="500" fill="var(--text-primary)" style={{ textRendering: 'optimizeLegibility' }}>
          {seg ? `${seg.pct.toFixed(1)}%` : ''}
        </text>
        <text x={cx} y={cy + 26} textAnchor="middle" fontFamily="monospace" fontSize="9" fill="var(--text-secondary)" style={{ textRendering: 'optimizeLegibility', ...maskStyle(isPrivacyMode) }}>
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
