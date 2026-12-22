import { useId, useMemo, useState } from 'react';
import { Button } from '@heroui/react';
import { Dialog } from '../../ui/Overlay';
import { useLang } from '../../context/LangCtx';
import { readWithProfile } from '../../lib/importFile';
import { COLUMN_FIELDS, enoughColumns, suggestProfile } from '../../lib/importProfiles';
import { fmtNum, fmtQty } from '../../lib/numfmt';

const LABEL = { bookings: { kind: 'ipm_kindof', isin: 'ipm_isin_any' }, positions: {} };

/**
 * Lets the user say what the columns of a file mean when Celex does not know
 * them, or read one wrongly. Every column comes with an example from the file,
 * and the result shows at once; nothing is saved before the import review.
 */
export default function ColumnMapper({ open = true, request, hideValues, onApply, onCancel, onManual }) {
  const t = useLang(), id = useId();
  const { table, text } = request;
  const [start] = useState(() => request.profile || suggestProfile(table.headers, request.kind));
  // Each kind keeps its own choice, so trying the other one loses nothing.
  const [kind, setKind] = useState(start.kind);
  const [columns, setColumns] = useState(() => ({ positions: suggestProfile(table.headers, 'positions').columns, bookings: suggestProfile(table.headers, 'bookings').columns, [start.kind]: start.columns }));
  const [numberFormat, setNumberFormat] = useState(start.numberFormat);
  const chosen = columns[kind];
  const profile = useMemo(() => ({ kind, columns: chosen, numberFormat }), [kind, chosen, numberFormat]);
  const enough = enoughColumns(kind, chosen);
  const read = useMemo(() => (enough ? readWithProfile(text, table, profile) : null), [enough, text, table, profile]);

  // A column has one meaning: choosing it here takes it away from another field.
  const assign = (field, value) => setColumns(old => {
    const next = Object.fromEntries(Object.entries(old[kind]).filter(([key, index]) => key !== field && index !== value));
    return { ...old, [kind]: value === undefined ? next : { ...next, [field]: value } };
  });
  const options = useMemo(() => table.headers.map((header, i) => {
    const name = header.trim() || t('ipm_column', { n: i + 1 });
    const example = hideValues ? '' : table.rows.slice(0, 50).map(cells => (cells[i] || '').trim()).find(Boolean);
    return example ? `${name}: ${example.slice(0, 40)}` : name;
  }), [table, hideValues, t]);
  const label = field => t(LABEL[kind][field] || 'ipm_' + field);

  const has = (...fields) => fields.some(field => chosen[field] !== undefined);
  const missing = [
    kind === 'bookings' && !has('date') && t('ipm_date'),
    !has('name', 'isin', 'wkn') && t('ipm_need_who'),
    !has('qty') && t('ipm_qty'),
    !(kind === 'bookings' ? has('price', 'amount') : has('price', 'value', 'buyPrice', 'buyCost')) && t('ipm_need_amount'),
  ].filter(Boolean);
  const failed = read?.bookings?.issues.length || 0;

  return <Dialog open={open} onClose={onCancel} title={t('ipm_title')}><div className="u-stack colmap">
    <p>{t(request.unknown ? 'ipm_intro' : 'ipm_intro_change')}</p><span className="u-ink-3">{request.name}</span>
    <fieldset className="colmap__kinds"><legend>{t('ipm_kind')}</legend>
      {Object.keys(COLUMN_FIELDS).map(option => <label key={option} className="colmap__kind">
        <input type="radio" name={id} checked={kind === option} onChange={() => setKind(option)} />
        <span><strong>{t('ipm_kind_' + option)}</strong> {t(`ipm_kind_${option}_hint`)}</span>
      </label>)}
    </fieldset>
    <div className="review-fields colmap__fields">
      {COLUMN_FIELDS[kind].map(field => <label key={field}>{label(field)}
        <select className="cx-input" value={chosen[field] ?? ''} onChange={e => assign(field, e.target.value === '' ? undefined : Number(e.target.value))}>
          <option value="">{t('ipm_none')}</option>
          {options.map((option, i) => <option key={i} value={i}>{option}</option>)}
        </select>
      </label>)}
      <label>{t('ipm_numbers')}
        <select className="cx-input" value={numberFormat} onChange={e => setNumberFormat(e.target.value)}>
          <option value="">{t('ipm_numbers_auto')}</option><option value="de">1.234,56</option><option value="en">1,234.56</option>
        </select>
      </label>
    </div>
    <section className="icheck" aria-labelledby={id + '-result'}>
      <h3 className="icheck__title" id={id + '-result'}>{t('ipm_result')}</h3>
      <div role="status" className="u-stack">
        {missing.length > 0 ? <p>{t('ipm_missing', { list: missing.join(', ') })}</p>
          : read.rows.length || failed ? <p>{t('ipm_found', { n: read.rows.length })}{failed > 0 && <><br />{t('ipm_failed', { n: failed })}</>}</p>
            : <p className="icheck__warn">{t('ipm_nothing')}</p>}
      </div>
      {read?.rows.length > 0 && <dl className="icheck__facts">{read.rows.slice(0, 3).map((h, i) => <div key={i}>
        <dt>{h.name}</dt>
        <dd data-private>{fmtQty(h.qty)} × {fmtNum(h.price)} = {fmtNum(h.value)}</dd>
      </div>)}</dl>}
    </section>
    <div className="review-other"><Button variant="secondary" onPress={onManual}>{t('import_err_manual')}</Button></div>
    <div className="workspace-toolbar review-actions">
      <Button variant="primary" isDisabled={!read || (!read.rows.length && !failed)} onPress={() => onApply(profile, read)}>{t('ipm_apply')}</Button>
      <Button variant="secondary" onPress={onCancel}>{t('cancel')}</Button>
    </div>
  </div></Dialog>;
}
