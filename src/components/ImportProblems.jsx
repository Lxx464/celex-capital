import { useLang } from '../context/LangCtx';
export default function ImportProblems({ issues }) {
  const t = useLang();
  return issues.length ? <aside role="alert" className="workspace-error"><p>{t('transactions_format')}</p><ul>{issues.slice(0, 25).map((issue, index) => <li key={index}>{t('import_line', { line: issue.line, field: t(issue.field === 'mapping' ? 'mapping_title' : 'mapping_' + issue.field), hint: t('csv_problem_' + issue.reason) })}</li>)}</ul></aside> : null;
}
