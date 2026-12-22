import { useLang } from '../../context/LangCtx';
import { LOCALES } from '../../lib/displayData';
import { hasCost } from '../../lib/portfolio';

const SUM_ROW = /^\s*(summe|gesamt|gesamtsumme|total|sum|subtotal|zwischensumme|合计|总计)\b/i;

/**
 * "What Celex read": what was recognised, what was not, and what confirming
 * will do to the saved portfolio. Display only: every number comes from the
 * already parsed rows and the merge preview in ImportReview.
 */
export default function ImportCheck({ pending, previous, mode, resultCount, removedCount }) {
  const t = useLang();
  const source = pending.source || 'manual';
  const booked = pending.bookings;
  const kind = source === 'pdf-statements' ? 'pdf' : source === 'manual' ? 'manual' : booked ? 'bookings' : 'csv';
  const found = pending.rows.length;
  const total = pending.stats?.lines;
  const skipped = typeof total === 'number' ? Math.max(0, total - found) : null;
  const sums = kind === 'csv' ? pending.rows.filter(h => SUM_ROW.test(h.name || '')) : [];
  const before = previous.length;
  return (
    <section className="icheck" aria-labelledby="icheck-title">
      <h3 className="icheck__title" id="icheck-title">{t('ip_check_title')}</h3>
      <dl className="icheck__facts">
        <div><dt>{t('ip_check_kind')}</dt><dd>{booked?.broker && booked.broker + ', '}{t('ip_kind_' + kind)}</dd></div>
        <div><dt>{t(booked ? 'ip_book_open' : 'ip_check_found')}</dt><dd>{found}</dd></div>
        {booked && <BookingFacts booked={booked} t={t} />}
        {kind === 'csv' && skipped !== null && skipped > 0 && <div><dt>{t('ip_check_lines')}</dt><dd>{t('ip_check_lines_val', { n: skipped, total })}</dd></div>}
      </dl>
      {kind === 'csv' && skipped !== null && skipped > 0 && <p>{t('ip_check_lines_hint')}</p>}
      {kind === 'csv' && skipped === 0 && <p>{t('ip_check_all_read', { total })}</p>}
      {kind === 'pdf' && <p>{t('ip_check_pdf')}</p>}
      {sums.map(h => <p key={h.name} className="icheck__warn" role="note">{t('ip_check_sum', { name: h.name })}</p>)}
      {booked && <BookingNotes booked={booked} rows={pending.rows} t={t} />}
      {found > 0 && <p className="icheck__effect">
        {before === 0 ? t('ip_effect_first')
          : mode === 'add' ? t('ip_effect_add', { after: resultCount })
          : t('ip_effect_replace', { before, after: resultCount, removed: removedCount })}
      </p>}
      {found > 0 && <p>{t('ip_effect_saved')}</p>}
    </section>
  );
}

function BookingFacts({ booked, t }) {
  const day = iso => new Intl.DateTimeFormat(LOCALES[t('lang')] || LOCALES.en, { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso));
  return <>
    {booked.from && <div><dt>{t('ip_book_period')}</dt><dd>{t('ip_book_period_val', { from: day(booked.from), to: day(booked.to) })}</dd></div>}
    {[['buys', true], ['sells', true], ['closed'], ['skipped'], ['unassigned']].map(([key, always]) => (always || booked[key] > 0)
      && <div key={key}><dt>{t('ip_book_' + key)}</dt><dd>{booked[key]}</dd></div>)}
  </>;
}

const SHOWN = 12;
/** What the user has to know before trusting holdings that were worked out, and which positions are missing. */
function BookingNotes({ booked, rows, t }) {
  const { issues } = booked;
  const free = rows.filter(h => !hasCost(h)).map(h => h.name);
  if (!rows.length && !issues.length) return <p>{t('ip_book_all_sold')}</p>;
  return <>
    {rows.length > 0 && <p>{t('ip_book_how')}</p>}
    {rows.length > 0 && <p>{t('ip_book_cost')}</p>}
    {free.length > 0 && <p className="icheck__warn" role="note">{t('ip_book_nocost', { list: free.slice(0, SHOWN).join(', ') + (free.length > SHOWN ? ` ${t('ip_book_more', { n: free.length - SHOWN })}` : '') })}</p>}
    {issues.length > 0 && <div role="note">
      <p className="icheck__warn">{t('ip_book_issues', { n: issues.length })}{rows.length > 0 && ` ${t('ip_book_issues_next')}`}</p>
      <ul className="icheck__issues">
        {issues.slice(0, SHOWN).map(i => <li key={i.isin + i.name}><strong>{i.name}</strong>: {t('ip_issue_' + i.reason)}{i.reason === 'kind' && i.word && ` (${i.word})`}</li>)}
        {issues.length > SHOWN && <li>{t('ip_book_more', { n: issues.length - SHOWN })}</li>}
      </ul>
    </div>}
    {!rows.length && <p>{t('ip_book_none')}</p>}
  </>;
}
