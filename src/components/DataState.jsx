import { useLang } from '../context/LangCtx';
export default function DataState({ loading, failed, empty, label }) {
  const t = useLang(), key = loading ? 'data_loading' : failed ? 'data_failed' : empty ? 'data_empty' : null;
  return key ? <p className="data-state workspace-note" role={failed && !loading ? 'alert' : 'status'} aria-busy={loading || undefined}>{loading && <span className="cx-progress" aria-hidden="true" />}{label ? label + ': ' : ''}{t(key)}</p> : null;
}
