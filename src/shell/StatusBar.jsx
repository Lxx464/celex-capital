import { useState, useEffect } from 'react';
import { Eye, EyeOff, RefreshCw, Rows3, Rows4, Command } from 'lucide-react';
import { useLang } from '../context/LangCtx';
import { usePrivacy } from '../context/PrivacyCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { APP_VERSION } from '../data/version';
import { marketHours } from '../lib/marketHours';

import AppleSpinner from '../ui/AppleSpinner';
import { useRelativeTime } from '../lib/motion';

const DOT = { ok: 'dot--ok', loading: 'dot--loading', error: 'dot--error', stale: 'dot--stale', offline: 'dot--stale', idle: '' };

/** "14:05" today, "05.12. 14:05" (or the language's form) on an earlier day. */
function stampLabel(ts, lang) {
  const d = new Date(ts), locale = lang === 'de' ? 'de-DE' : lang === 'zh' ? 'zh-CN' : 'en-GB';
  const time = d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  return d.toDateString() === new Date().toDateString() ? time : `${d.toLocaleDateString(locale, { day: '2-digit', month: '2-digit' })} ${time}`;
}

function getMarketStatus(lang) {
  const { weekend, holiday, xetra, nyse, usPre } = marketHours();
  if (weekend) return { isOpen: false, text: lang === 'de' ? 'Wochenende' : lang === 'zh' ? '周末休市' : 'Weekend' };
  if (holiday) return { isOpen: false, text: lang === 'de' ? 'Feiertag' : lang === 'zh' ? '假日休市' : 'Holiday' };
  if (xetra && nyse) return { isOpen: true, text: 'XETRA & US' };
  if (xetra) return { isOpen: true, text: 'XETRA' };
  if (nyse) return { isOpen: true, text: 'NYSE' };
  if (usPre) return { isOpen: false, isPre: true, text: 'US Pre' };
  return { isOpen: false, text: lang === 'de' ? 'Börsen zu' : lang === 'zh' ? '休市' : 'Closed' };
}

export default function StatusBar({ density, onToggleDensity, currency, onCycleCurrency, syncedAt, onOpenLegal, onOpenChangelog, onOpenShortcuts }) {
  const t = useLang();
  const { isPrivacyMode, setPrivacyMode } = usePrivacy();
  const { status, settledStatus, updatedAt, updatedTimestamp, metrics, refresh, hasData, isDemo } = usePortfolio();
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const relTime = useRelativeTime(updatedTimestamp);
  const market = getMarketStatus(t('lang') || 'de');

  // The text stays while prices refresh (the sign turns into a spinner):
  // swapping it every minute pushed everything to its right back and forth.
  // Old prices stay on screen during an outage; say how old they are.
  const asOf = !isDemo && updatedTimestamp ? ` · ${t('prices_as_of', { time: stampLabel(updatedTimestamp, t('lang') || 'de') })}` : '';
  const label = !isOnline
    ? t('offline_mode') + asOf
    : isDemo
      ? t('sample_data')
      : settledStatus === 'stale'
        ? t('prices_stale') + asOf
        : settledStatus === 'idle' && status === 'loading'
          ? t('syncing_data')
          : settledStatus === 'error'
            ? t('offline')
            : relTime
              ? `${updatedAt || ''} (${relTime})`
              : updatedAt || (hasData ? t('csv_snapshot') : t('no_portfolio'));

  return (
    <div className="statusbar" role="region" aria-label={t('statusbar_lbl')}>
      <span className="statusbar__item" style={{ gap: '8px' }}>
        {status === 'loading' ? <span className="statusbar__spinner"><AppleSpinner size={8} /></span> : <span className={`dot ${!isOnline ? 'dot--stale' : (DOT[status] || '')}`} />}
        <span className={relTime && settledStatus === 'ok' ? 'statusbar__age' : undefined}>{label}</span>
      </span>

      <span
        className="statusbar__item"
        style={{ gap: '4px' }}
        title="XETRA: 09:00–17:30 CET · NYSE: 15:30–22:00 CET"
      >
        <span className={`dot ${market.isOpen ? 'dot--ok' : market.isPre ? 'dot--stale' : ''}`} />
        {market.text}
      </span>

      {hasData && (
        <span className="statusbar__item">
          {metrics.count} {t('positions_count')}
        </span>
      )}

      {syncedAt && !isDemo && <span className="statusbar__item">CSV {syncedAt}</span>}

      <span className="statusbar__spacer" />

      <button className="statusbar__btn" onClick={refresh} disabled={!hasData} title="r">
        <RefreshCw size={11} strokeWidth={2} />
        {t('refresh')}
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

      {onCycleCurrency ? (
        <button
          className="statusbar__btn"
          onClick={onCycleCurrency}
          title={t('currency_hint')}
          style={{ fontWeight: 'var(--fw-semibold)' }}
        >
          {currency}
        </button>
      ) : (
        <span className="statusbar__item">{currency}</span>
      )}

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
