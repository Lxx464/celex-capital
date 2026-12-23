import { useEffect, useState } from 'react';
import { Button } from '@heroui/react';
import { useLang } from '../context/LangCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { dataBasis, displayTime } from '../lib/displayData';
import { importDate } from '../lib/journal';
import DataState from './DataState';
import DemoDepots from './DemoDepots';

/** Prices could not be loaded: stays at the top where the rest of the block sits below the content. */
export function QuoteWarning() {
  const t = useLang(), { settledStatus } = usePortfolio();
  return <DataState failed={['stale', 'error'].includes(settledStatus)} label={t('ux_quotes')} />;
}

export default function DataBasis({ onStartOwn, screen, lang, below }) {
  const t = useLang();
  const { holdings, isDemo, syncedAt, updatedTimestamp, refresh, status } = usePortfolio();
  const loading = !isDemo && status === 'loading';
  const [now, setNow] = useState(Date.now);
  // The demo's way out: import your own holdings, or return to them if they exist.
  const [ownExists] = useState(() => { try { return !!JSON.parse(localStorage.getItem('port_v2') || 'null')?.length; } catch { return false; } });
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(id); }, []);
  const counts = dataBasis(holdings || [], Math.max(now, Date.now())), sources = Object.entries(counts).filter(([, count]) => count);
  // Prices refresh every minute, so nothing here may change its size while they
  // load: the warning waits for the result, and both texts of the row and of
  // the button share one place (u-swap).
  return <aside className="data-basis" aria-label={t('data_basis_title')}>
    {!isDemo && !below && <QuoteWarning />}
    <div className="workspace-toolbar">{isDemo ? <><DemoDepots screen={screen} lang={lang} /><span className="workspace-note demo-depots__note">{t('data_sample')}</span></> : <div className="data-basis__status u-swap">
      <span className={`workspace-note data-basis__counts${loading ? ' is-off' : ''}`}>{sources.map(([key, count]) => `${t('data_' + key)}: ${count}`).join(' · ')}</span>
      {loading && <DataState loading brief label={t('ux_quotes')} />}
    </div>}{isDemo && onStartOwn && <Button variant="primary" onPress={onStartOwn}>{t(ownExists ? 'demo_back_own' : 'demo_start_own')}</Button>}{!isDemo && <Button variant="ghost" isDisabled={loading} onPress={refresh}><span className="u-swap"><span className={loading ? 'is-off' : undefined}>{t('data_refresh')}</span><span className={loading ? undefined : 'is-off'}>{t('updating')}</span></span></Button>}</div>
    {!isDemo && <details><summary>{t('data_basis_title')}{sources.length > 1 ? ' · ' + t('data_mixed') : ''}</summary><dl className="screen-intro__terms"><div><dt>{t('data_import_date')}</dt><dd>{importDate(syncedAt) || '—'}</dd></div><div><dt>{t('data_fetch_time')}</dt><dd>{displayTime(updatedTimestamp, t('lang'))}</dd></div></dl><p className="workspace-note">{t('data_basis_hint')}</p></details>}
  </aside>;
}
