import { useLang } from '../../context/LangCtx';

const SUM_ROW = /^\s*(summe|gesamt|gesamtsumme|total|sum|subtotal|zwischensumme|合计|总计)\b/i;

/**
 * "What Celex read": what was recognised, what was not, and what confirming
 * will do to the saved portfolio. Display only: every number comes from the
 * already parsed rows and the merge preview in ImportReview.
 */
export default function ImportCheck({ pending, previous, mode, resultCount, removedCount }) {
  const t = useLang();
  const source = pending.source || 'manual';
  const kind = source === 'pdf-statements' ? 'pdf' : source === 'manual' ? 'manual' : 'csv';
  const found = pending.rows.length;
  const total = pending.stats?.lines;
  const skipped = typeof total === 'number' ? Math.max(0, total - found) : null;
  const sums = kind === 'csv' ? pending.rows.filter(h => SUM_ROW.test(h.name || '')) : [];
  const before = previous.length;
  return (
    <section className="icheck" aria-labelledby="icheck-title">
      <h3 className="icheck__title" id="icheck-title">{t('ip_check_title')}</h3>
      <dl className="icheck__facts">
        <div><dt>{t('ip_check_kind')}</dt><dd>{t('ip_kind_' + kind)}</dd></div>
        <div><dt>{t('ip_check_found')}</dt><dd>{found}</dd></div>
        {kind === 'csv' && skipped !== null && skipped > 0 && <div><dt>{t('ip_check_lines')}</dt><dd>{t('ip_check_lines_val', { n: skipped, total })}</dd></div>}
      </dl>
      {kind === 'csv' && skipped !== null && skipped > 0 && <p>{t('ip_check_lines_hint')}</p>}
      {kind === 'csv' && skipped === 0 && <p>{t('ip_check_all_read', { total })}</p>}
      {kind === 'pdf' && <p>{t('ip_check_pdf')}</p>}
      {sums.map(h => <p key={h.name} className="icheck__warn" role="note">{t('ip_check_sum', { name: h.name })}</p>)}
      <p className="icheck__effect">
        {before === 0 ? t('ip_effect_first')
          : mode === 'add' ? t('ip_effect_add', { after: resultCount })
          : t('ip_effect_replace', { before, after: resultCount, removed: removedCount })}
      </p>
      <p>{t('ip_effect_saved')}</p>
    </section>
  );
}
