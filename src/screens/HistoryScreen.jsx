import { useLang } from '../context/LangCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import PerformanceChart from '../components/PerformanceChart';
import PortfolioJournal from '../components/PortfolioJournal';
import Transactions from '../components/Transactions';
import ChangeExplanation from '../components/ChangeExplanation';
import PortfolioReport from '../components/PortfolioReport';
import FullBackup from '../components/FullBackup';
import CashAccount from '../components/CashAccount';
import DataQuality from '../components/DataQuality';
import FeeAnalysis from '../components/FeeAnalysis';
import SavingsCalendar from '../components/SavingsCalendar';
import CustomBenchmarkEditor from '../components/CustomBenchmarkEditor';
import SavingsGoals from '../components/SavingsGoals';
import { useEffect, useState } from 'react';
import { useWorkspaceState } from '../hooks/useWorkspaceState';
import { dateEnd } from '../lib/journal';
import { Tabs as WorkspaceTabs } from 'radix-ui';
import SlideMark from '../ui/SlideMark';

/**
 * Portfolio and benchmark are plotted as percentage change from the start
 * of the range — one shared axis, never two scales.
 */
export default function HistoryScreen() {
  const t = useLang();
  const { holdings, isDemo, journal } = usePortfolio();
  const [chosen, setSource] = useWorkspaceState('history.source', null, value => value === null || ['recorded', 'estimated'].includes(value));
  // Recorded states need time to become a line. For the first four weeks past prices show more.
  const states = journal.snapshots;
  const source = chosen || (!isDemo && states.length > 1 && dateEnd(states.at(-1).date) - dateEnd(states[0].date) >= 28 * 86400000 ? 'recorded' : 'estimated');
  const [view, setView] = useWorkspaceState('history.view', 'journal', value => ['journal', 'transactions', 'analysis', 'planning', 'backup'].includes(value));
  const [visited, setVisited] = useState(() => new Set([view]));
  useEffect(() => { setVisited(old => old.has(view) ? old : new Set([...old, view])); }, [view]);
  const mounted = key => view === key || visited.has(key);
  const selectView = key => { setVisited(old => new Set([...old, key])); setView(key); };

  return (
    <WorkspaceTabs.Root value={view} onValueChange={selectView}>
    <WorkspaceTabs.List className="workspace-tabs" aria-label={t('workspace_views')}>{['journal', 'transactions', 'analysis', 'planning', 'backup'].map(key => <WorkspaceTabs.Trigger key={key} value={key} className={`cx-btn${view === key ? ' cx-btn--primary' : ''}`}>{t('workspace_' + key)}</WorkspaceTabs.Trigger>)}</WorkspaceTabs.List>
    <WorkspaceTabs.Content forceMount value="journal" hidden={view !== 'journal'} className="workspace-view">
    {mounted('journal') && <>
    <div className="workspace-toolbar"><div className="cx-seg workspace-source" aria-label={t('history_source')}>
      {['recorded', 'estimated'].map(value => <button type="button" key={value} className={`cx-seg__btn${source === value ? ' cx-seg__btn--on' : ''}`} aria-pressed={source === value} onClick={() => setSource(value)}>{source === value && <SlideMark id="history-source" />}{t('history_' + value)}</button>)}
    </div></div>
    <PortfolioJournal />
    <section className="cx-panel s-history">
      <header className="cx-panel__head">
        <h2 className="cx-panel__title">{t('perf_title')}</h2>
      </header>
      <div className="cx-panel__body">
        <PerformanceChart holdings={holdings} source={source} sourcePicked={!!chosen} />
      </div>
    </section>
    <CustomBenchmarkEditor />
    </>}
    </WorkspaceTabs.Content>
    <WorkspaceTabs.Content forceMount value="transactions" hidden={view !== 'transactions'} className="workspace-view">
    {mounted('transactions') && <Transactions />}
    </WorkspaceTabs.Content>
    <WorkspaceTabs.Content forceMount value="analysis" hidden={view !== 'analysis'} className="workspace-view">
    {mounted('analysis') && <><ChangeExplanation />
    <FeeAnalysis />
    <DataQuality /></>}
    </WorkspaceTabs.Content>
    <WorkspaceTabs.Content forceMount value="planning" hidden={view !== 'planning'} className="workspace-view">
    {mounted('planning') && <><CashAccount />
    <SavingsCalendar /><SavingsGoals /></>}
    </WorkspaceTabs.Content>
    <WorkspaceTabs.Content forceMount value="backup" hidden={view !== 'backup'} className="workspace-view">
    {mounted('backup') && <><PortfolioReport />
    <FullBackup /></>}
    </WorkspaceTabs.Content>
    </WorkspaceTabs.Root>
  );
}
