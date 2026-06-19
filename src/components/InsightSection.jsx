import { useState, useEffect } from 'react';
import { useLang } from '../context/LangCtx';
import InsightDonut from './InsightDonut';
import { eur, maskStyle } from '../lib/utils';
import { usePrivacy } from '../context/PrivacyCtx';
import { useFmt } from '../context/CurrencyCtx';

function BarRow({ label, pct, val, color, active, inactive, onClick }) {
  const fmt = useFmt();
  const { isPrivacyMode } = usePrivacy();
  const [w, setW] = useState(0);
  useEffect(() => { const id = setTimeout(() => setW(pct), 80); return () => clearTimeout(id); }, [pct]);
  return (
    <div className={`ins-bar-row${active ? ' ins-bar-row--active' : ''}${inactive ? ' ins-bar-row--inactive' : ''}`} onClick={onClick}>
      <div className="ins-bar-label" style={active ? { color: 'var(--text-primary)', fontWeight: 700 } : {}}>{label}</div>
      <div className="ins-bar-track"><div className="ins-bar-fill" style={{ width: `${w}%`, background: color }} /></div>
      <div className="ins-bar-nums">
        <span className="ins-bar-pct">{pct.toFixed(1)}%</span>
        <span className="ins-bar-val" style={maskStyle(isPrivacyMode)}>{fmt(val)}</span>
      </div>
    </div>
  );
}

export default function InsightSection({ icon, title, donutLabel, segments, showBars, loading, selectedKey, onSelectSegment, hero = false }) {
  const t = useLang();
  const hasActive = selectedKey !== undefined && selectedKey !== null && segments.some(s => s.key === selectedKey);

  const head = (
    <div className="ins-section__head">
      <span className="ins-section__icon">{icon}</span>
      <h2 className="ins-section__title">{title}</h2>
      {loading && <span className="ins-spinner" />}
    </div>
  );

  const bars = showBars && segments.length > 0 && (
    <div className="ins-bars">
      {segments.map((s, i) => {
        const isActive = s.key === selectedKey;
        const isInactive = hasActive && !isActive;
        return (
          <BarRow
            key={i}
            label={s.label}
            pct={s.pct}
            val={s.val}
            color={s.color}
            active={isActive}
            inactive={isInactive}
            onClick={() => { if (onSelectSegment) onSelectSegment(isActive ? null : s.key); }}
          />
        );
      })}
    </div>
  );

  const empty = loading ? (
    <div className="ins-skeleton">
      {[80, 60, 45, 30].map((w, i) => <div key={i} className="ins-skel-row" style={{ width: `${w}%` }} />)}
    </div>
  ) : (
    <div className="ins-empty">{t('no_data_hint')}</div>
  );

  if (hero) {
    return (
      <div className="ins-section ins-section--hero glow-card">
        {head}
        {segments.length > 0 ? (
          <div className="ins-hero__body">
            <div className="ins-hero__donut">
              <InsightDonut segments={segments} label={donutLabel} selectedKey={selectedKey} onSelectSegment={onSelectSegment} size={200} />
            </div>
            <div className="ins-hero__content animate-stagger">
              {bars}
            </div>
          </div>
        ) : empty}
      </div>
    );
  }

  return (
    <div className="ins-section ins-section--secondary glow-card">
      {head}
      {segments.length > 0 ? (
        <>
          <InsightDonut segments={segments} label={donutLabel} selectedKey={selectedKey} onSelectSegment={onSelectSegment} size={130} />
          {bars}
        </>
      ) : empty}
    </div>
  );
}
