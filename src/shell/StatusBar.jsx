import { Eye, EyeOff, RefreshCw, Rows3, Rows4, Command } from 'lucide-react';
import { useLang } from '../context/LangCtx';
import { usePrivacy } from '../context/PrivacyCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { APP_VERSION } from '../lib/changelog';

const DOT = { ok: 'dot--ok', loading: 'dot--loading', error: 'dot--error', stale: 'dot--stale', idle: '' };

export default function StatusBar({ density, onToggleDensity, currency, syncedAt, onOpenLegal, onOpenChangelog, onOpenShortcuts }) {
  const t = useLang();
  const { isPrivacyMode, setPrivacyMode } = usePrivacy();
  const { status, updatedAt, metrics, refresh, hasData } = usePortfolio();

  const label = status === 'loading'
    ? t('syncing_data')
    : status === 'error'
      ? t('offline')
      : updatedAt || t('csv_snapshot');

  return (
    <div className="statusbar">
      <span className="statusbar__item">
        <span className={`dot ${DOT[status] || ''}`} />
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
        <button className="statusbar__btn" onClick={onOpenShortcuts} title="?">
          <Command size={11} strokeWidth={2} />
          {t('shortcuts_nav')}
        </button>
      )}

      <button className="statusbar__btn" onClick={() => onOpenLegal('privacy')}>{t('privacy_policy')}</button>
      <button className="statusbar__btn" onClick={() => onOpenLegal('terms')}>{t('terms_of_service')}</button>
      <button className="statusbar__btn" onClick={() => onOpenLegal('imprint')}>{t('imprint')}</button>
      <button className="statusbar__btn statusbar__version" onClick={onOpenChangelog}>v{APP_VERSION}</button>
    </div>
  );
}
