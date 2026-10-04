import { Button } from '@heroui/react';
import { useLang } from '../context/LangCtx';
export default function Pagination({ page, total, onChange }) {
  const t = useLang();
  if (total <= 1) return null;
  return <nav className="workspace-toolbar" aria-label={t('page_status', { page: page + 1, total })}><Button variant="secondary" isDisabled={!page} onPress={() => onChange(page - 1)}>{t('page_previous')}</Button><span role="status">{t('page_status', { page: page + 1, total })}</span><Button variant="secondary" isDisabled={page >= total - 1} onPress={() => onChange(page + 1)}>{t('page_next')}</Button></nav>;
}
