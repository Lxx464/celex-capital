import { useLang } from '../context/LangCtx';
import { Button } from '@heroui/react';
import { usePortfolio } from '../context/PortfolioCtx';
import { cashBalance, dataIssues } from '../lib/accounts';

export default function DataQuality() {
  const t = useLang();
  const { holdings, journal, cashState, isDemo, refresh, status, openWorkspace, navigate } = usePortfolio();
  const issues = dataIssues(isDemo ? holdings.map(h => ({ ...h, quoteFetchedAt: Date.now() })) : holdings, cashState.rows, journal, cashBalance(cashState.opening, cashState.rows));
  const actions = {
    missing_quote: { label: 'empty_action_refresh', run: refresh, disabled: status === 'loading' },
    duplicate_position: { label: 'action_holdings', run: () => navigate('positions') },
    value_mismatch: { label: 'action_holdings', run: () => navigate('positions') },
    possible_duplicate: { label: 'action_transactions', run: () => openWorkspace('transactions', 'transactions-panel') },
    quantity_mismatch: { label: 'action_transactions', run: () => openWorkspace('transactions', 'transactions-panel') },
    negative_cash: { label: 'action_cash', run: () => openWorkspace('planning', 'cash-panel') },
    flow_duplicate: { label: 'action_flows', run: () => openWorkspace('journal', 'journal-panel') },
    unconfirmed_flows: { label: 'action_flows', run: () => openWorkspace('journal', 'journal-panel') },
  };
  const relevant = [...new Set(issues.map(issue => actions[issue.type]?.label).filter(Boolean))].map(label => Object.values(actions).find(action => action.label === label));
  return <section id="quality-panel" tabIndex={-1} className="cx-panel"><header className="cx-panel__head"><h2 className="cx-panel__title">{t('quality_title')}</h2><span>{issues.length}</span></header><div className="cx-panel__body u-stack"><p className="u-ink-2">{t('quality_hint')}</p>{issues.length ? <ul className="analysis-notices">{issues.map((issue, i) => <li key={i}>{t('issue_' + issue.type)} {issue.detail}</li>)}</ul> : <p>{t('quality_clear')}</p>}{relevant.length > 0 && <div className="workspace-toolbar">{relevant.map(action => <Button key={action.label} variant="ghost" isDisabled={action.disabled} onPress={action.run}>{t(action.label)}</Button>)}</div>}</div></section>;
}
