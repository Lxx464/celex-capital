import { useLang } from '../context/LangCtx';
export default function MetricLabel({ label, explanation }) {
  const t = useLang();
  return <details className="metric-help"><summary>{t(label)}</summary><p className="workspace-note">{t(explanation)}</p></details>;
}
