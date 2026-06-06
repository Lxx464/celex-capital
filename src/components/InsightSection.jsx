import { useState, useEffect } from 'react';
import { useLang } from '../context/LangCtx';
import InsightDonut from './InsightDonut';
import { eur, maskStyle } from '../lib/utils';
import { usePrivacy } from '../context/PrivacyCtx';
import { useFmt } from '../context/CurrencyCtx';

function BarRow({ label, pct, val, color }) {
  const fmt = useFmt();
  const { isPrivacyMode } = usePrivacy();
  const [w, setW] = useState(0);
  useEffect(() => { const id = setTimeout(() => setW(pct), 80); return () => clearTimeout(id); }, [pct]);
  return (
    <div className="ins-bar-row">
      <div className="ins-bar-label">{label}</div>
      <div className="ins-bar-track"><div className="ins-bar-fill" style={{ width: `${w}%`, background: color }} /></div>
      <div className="ins-bar-nums">
        <span className="ins-bar-pct">{pct.toFixed(1)}%</span>
        <span className="ins-bar-val" style={maskStyle(isPrivacyMode)}>{fmt(val)}</span>
      </div>
    </div>
  );
}

export default function InsightSection({ icon, title, donutLabel, segments, showBars, loading }) {
  const t = useLang();
  return (
    <div className="ins-section">
      <div className="ins-section__head">
        <span className="ins-section__icon">{icon}</span>
        <span className="ins-section__title">{title}</span>
        {loading && <span className="ins-spinner" />}
      </div>
      {segments.length > 0 ? (
        <>
          <InsightDonut segments={segments} label={donutLabel} />
          {showBars && (
            <div className="ins-bars">
              {segments.map((s, i) => <BarRow key={i} label={s.label} pct={s.pct} val={s.val} color={s.color} />)}
            </div>
          )}
        </>
      ) : loading ? (
        <div className="ins-skeleton">
          {[80,60,45,30].map((w, i) => <div key={i} className="ins-skel-row" style={{ width: `${w}%` }} />)}
        </div>
      ) : (
        <div className="ins-empty">{t('no_data_hint')}</div>
      )}
    </div>
  );
}
