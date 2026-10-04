import { useEffect, useState } from 'react';
import { useLang } from '../context/LangCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { useWorkspaceState } from '../hooks/useWorkspaceState';
import { targetAllocation, validTargets } from '../lib/allocationTargets';
import { classifyAsset } from '../lib/assetClass';

export default function LocalNotices() {
  const t = useLang();
  const { holdings, journal, isDemo } = usePortfolio();
  const [age, setAge] = useWorkspaceState('notices.age', 24, v => Number.isFinite(v) && v >= 1 && v <= 720);
  const [deviation, setDeviation] = useWorkspaceState('notices.deviation', 5, v => Number.isFinite(v) && v >= 1 && v <= 100);
  const [targets] = useWorkspaceState('allocation.targets', null, v => v === null || validTargets(v));
  const [now, setNow] = useState(Date.now);
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(id); }, []);
  const stale = isDemo ? 0 : holdings.filter(h => !h.quoteFetchedAt || now - h.quoteFetchedAt > age * 3600000 || h.quoteQuality === 'stale').length;
  const offTarget = targets ? targetAllocation(holdings, targets, classifyAsset).filter(r => Math.abs(r.delta) > deviation).length : 0;
  const messages = [...(stale ? [t('notices_stale', { count: stale })] : []), ...(!journal.flowsConfirmed && journal.snapshots.length > 1 ? [t('notices_flows')] : []), ...(offTarget ? [t('notices_targets', { count: offTarget })] : [])];
  return <section className="cx-panel"><header className="cx-panel__head"><h2 className="cx-panel__title">{t('notices_title')}</h2><span>{messages.length}</span></header><div className="cx-panel__body u-stack"><p className="u-ink-3">{t('notices_hint')}</p>{messages.length ? <ul className="analysis-notices">{messages.map(m => <li key={m}>{m}</li>)}</ul> : <p>{t('notices_clear')}</p>}<details><summary>{t('notices_settings')}</summary><div className="review-fields"><label>{t('notices_age')}<input className="cx-input" type="number" min="1" max="720" value={age} onChange={e => setAge(Number(e.target.value))} /></label><label>{t('notices_deviation')}<input className="cx-input" type="number" min="1" max="100" value={deviation} onChange={e => setDeviation(Number(e.target.value))} /></label></div></details></div></section>;
}
