import { useState, useEffect } from 'react';
import { Eye, EyeOff, RefreshCw, Rows3, Rows4, Command } from 'lucide-react';
import { useLang } from '../context/LangCtx';
import { usePrivacy } from '../context/PrivacyCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { APP_VERSION } from '../lib/changelog';

import AppleSpinner from '../ui/AppleSpinner';

const DOT = { ok: 'dot--ok', loading: 'dot--loading', error: 'dot--error', stale: 'dot--stale', idle: '' };

function useRelativeTime(timestamp) {
  const t = useLang();
  const [rel, setRel] = useState('');

  useEffect(() => {
    if (!timestamp) { setRel(''); return; }
    const calc = () => {
      const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
      if (diffSec < 5) setRel(t('ago_just_now'));
      else if (diffSec < 60) setRel(t('ago_sec', { s: diffSec, n: diffSec }));
      else {
        const min = Math.floor(diffSec / 60);
        setRel(t('ago_min', { m: min, n: min }));
      }
    };
    calc();
    const id = setInterval(calc, 5000);
    return () => clearInterval(id);
  }, [timestamp, t]);

  return rel;
}

export default function StatusBar({ density, onToggleDensity, currency, syncedAt, onOpenLegal, onOpenChangelog, onOpenShortcuts }) {
  const t = useLang();
  const { isPrivacyMode, setPrivacyMode } = usePrivacy();
  const { status, updatedAt, updatedTimestamp, metrics, refresh, hasData } = usePortfolio();
  const relTime = useRelativeTime(updatedTimestamp);

  const label = status === 'loading'
    ? t('syncing_data')
    : status === 'error'
      ? t('offline')
      : relTime ? `${updatedAt || ''} (${relTime})` : updatedAt || t('csv_snapshot');

  return (
    <div className="statusbar">
      <span className="statusbar__item" style={{ gap: '6px' }}>
        {status === 'loading' ? <AppleSpinner size={12} /> : <span className={`dot ${DOT[status] || ''}`} />}
        {label}
      </span>

      {hasData && (
        <span className="statusbar__item">
          {metrics.count} {t('positions_count')}
        </span>
      )}

      {syncedAt && <span className="statusbar__item">CSV {syncedAt}</span>}

      <span className="statusbar__spacer" />

      <button className="statusbar__btn" onClick={refresh} disabled={!hasData} title="r">
        <RefreshCw size={11} strokeWidth={2} />
        {t('refresh').replace('↻ ', '')}
      </button>

      <button className="statusbar__btn" onClick={onToggleDensity} title="d">
        {density === 'compact' ? <Rows4 size={11} strokeWidth={2} /> : <Rows3 size={11} strokeWidth={2} />}
        {density === 'compact' ? t('density_compact') : t('density_comfortable')}
      </button>

      <button
        className="statusbar__btn"
        onClick={() => setPrivacyMode(!isPrivacyMode)}
        title="p"
        aria-pressed={isPrivacyMode}
      >
        {isPrivacyMode ? <EyeOff size={11} strokeWidth={2} /> : <Eye size={11} strokeWidth={2} />}
        {isPrivacyMode ? 'ON' : 'OFF'}
      </button>

      <span className="statusbar__item">{currency}</span>

      {onOpenShortcuts && (
        <button className="statusbar__btn statusbar__shortcuts" onClick={onOpenShortcuts} title="?">
          <Command size={11} strokeWidth={2} />
          {t('shortcuts_nav')}
        </button>
      )}

      <button className="statusbar__btn statusbar__legal" onClick={() => onOpenLegal('privacy')}>{t('privacy_policy')}</button>
      <button className="statusbar__btn statusbar__legal" onClick={() => onOpenLegal('terms')}>{t('terms_of_service')}</button>
      <button className="statusbar__btn statusbar__legal" onClick={() => onOpenLegal('imprint')}>{t('imprint')}</button>
      <button className="statusbar__btn statusbar__version" onClick={onOpenChangelog}>v{APP_VERSION}</button>
    </div>
  );
}
