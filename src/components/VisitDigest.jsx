import { useContext } from 'react';
import { useLang, LangCtx } from '../context/LangCtx';
import { usePortfolio } from '../context/PortfolioCtx';

const LOCALE = { de: 'de-DE', en: 'en-GB', zh: 'zh-CN' };

export default function VisitDigest() {
  const t = useLang(), lang = useContext(LangCtx);
  const { visitDigest } = usePortfolio();
  const { previous, changes, unresolved } = visitDigest;
  return <section className="cx-panel"><header className="cx-panel__head"><h2 className="cx-panel__title">{t('visit_title')}</h2></header><div className="cx-panel__body u-stack">{changes ? <><p className="u-ink-2">{t('visit_since', { date: new Date(previous.at).toLocaleString(LOCALE[lang] || 'de-DE', { dateStyle: 'medium', timeStyle: 'short' }) })}</p><dl className="analysis-stats">{[['visit_positions', changes.positions.length + changes.removed.length], ['visit_transactions', changes.transactions.length], ['visit_new_issues', changes.issues.length], ['visit_open_issues', unresolved]].map(([label, count]) => <div key={label}><dt>{t(label)}</dt><dd>{count}</dd></div>)}</dl>{!!(changes.positions.length + changes.removed.length) && <details><summary>{t('visit_details')}</summary><ul>{changes.positions.map(h => <li key={h.key}>{h.name}</li>)}{changes.removed.map(h => <li key={h.key}>{h.name} · {t('review_removed')}</li>)}</ul></details>}<p className="u-ink-3">{t('visit_note')}</p></> : <p>{t('visit_first')}</p>}</div></section>;
}
