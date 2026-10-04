import { useLang } from '../context/LangCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { cashBalance, dataIssues } from '../lib/accounts';

export default function DataQuality() {
  const t = useLang();
  const { holdings, journal, cashState, isDemo } = usePortfolio();
  const issues = dataIssues(isDemo ? holdings.map(h => ({ ...h, quoteFetchedAt: Date.now() })) : holdings, cashState.rows, journal, cashBalance(cashState.opening, cashState.rows));
  return <section className="cx-panel"><header className="cx-panel__head"><h2 className="cx-panel__title">{t('quality_title')}</h2><span>{issues.length}</span></header><div className="cx-panel__body u-stack"><p className="u-ink-2">{t('quality_hint')}</p>{issues.length ? <ul className="analysis-notices">{issues.map((issue, i) => <li key={i}>{t('issue_' + issue.type)} {issue.detail}</li>)}</ul> : <p>{t('quality_clear')}</p>}</div></section>;
}
