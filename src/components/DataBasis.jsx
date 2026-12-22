import { useEffect, useState } from 'react';
import { Button } from '@heroui/react';
import { useLang } from '../context/LangCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { dataBasis, displayTime } from '../lib/displayData';
import { importDate } from '../lib/journal';
import DataState from './DataState';

export default function DataBasis({ onStartOwn }) {
  const t = useLang();
  const { holdings, isDemo, syncedAt, updatedTimestamp, refresh, status } = usePortfolio();
  const [now, setNow] = useState(Date.now);
  // The demo's way out: import your own holdings, or return to them if they exist.
  const [ownExists] = useState(() => { try { return !!JSON.parse(localStorage.getItem('port_v2') || 'null')?.length; } catch { return false; } });
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(id); }, []);
  const counts = dataBasis(holdings || [], Math.max(now, Date.now())), sources = Object.entries(counts).filter(([, count]) => count);
  return <aside className="data-basis" aria-label={t('data_basis_title')}>
    {!isDemo && <DataState failed={['stale', 'error'].includes(status)} label={t('ux_quotes')} />}
    <div className="workspace-toolbar">{!isDemo && status === 'loading' ? <DataState loading brief label={t('ux_quotes')} /> : <span className={'workspace-note' + (isDemo ? '' : ' data-basis__counts')}>{isDemo ? t('data_sample') : sources.map(([key, count]) => `${t('data_' + key)}: ${count}`).join(' · ')}</span>}{isDemo && onStartOwn && <Button variant="primary" onPress={onStartOwn}>{t(ownExists ? 'demo_back_own' : 'demo_start_own')}</Button>}{!isDemo && <Button variant="ghost" isDisabled={status === 'loading'} onPress={refresh}>{t(status === 'loading' ? 'updating' : 'data_refresh')}</Button>}</div>
    {!isDemo && <details><summary>{t('data_basis_title')}{sources.length > 1 ? ' · ' + t('data_mixed') : ''}</summary><dl className="screen-intro__terms"><div><dt>{t('data_import_date')}</dt><dd>{importDate(syncedAt) || '—'}</dd></div><div><dt>{t('data_fetch_time')}</dt><dd>{displayTime(updatedTimestamp, t('lang'))}</dd></div></dl><p className="workspace-note">{t('data_basis_hint')}</p></details>}
  </aside>;
}
