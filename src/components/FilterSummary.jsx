import { Button } from '@heroui/react';
import { useLang } from '../context/LangCtx';
export default function FilterSummary({ shown, total, filters, onClear }) {
  const t = useLang();
  return <div className="filter-summary workspace-toolbar"><span className="workspace-note" role="status">{t('filter_summary', { shown, total, filters: filters.filter(Boolean).join(' · ') || t('filter_none') })}</span>{filters.some(Boolean) && <Button variant="ghost" onPress={onClear}>{t('clear_filters')}</Button>}</div>;
}
