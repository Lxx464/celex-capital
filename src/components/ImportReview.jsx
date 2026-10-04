import { useState } from 'react';
import { Button } from '@heroui/react';
import { Dialog } from '../ui/Overlay';
import { useLang } from '../context/LangCtx';
import { useFmt } from '../context/CurrencyCtx';
import { importDiff, holdingKey } from '../lib/analysis';
import { useFormDraft } from '../hooks/useFormDraft';

export default function ImportReview({ pending, previous, onCancel, onConfirm }) {
  const t = useLang(), fmt = useFmt();
  const [rows, setRows] = useState(pending.rows);
  const [dirty] = useFormDraft(rows);
  const cancel = () => { if (!dirty || window.confirm(t('unsaved_leave'))) onCancel(); };
  const diff = importDiff(previous, rows);
  const valid = rows.length > 0 && new Set(rows.map(holdingKey)).size === rows.length && rows.every(h => h.name && ['qty', 'price', 'buyCost', 'value'].every(k => Number.isFinite(h[k]) && h[k] >= 0 && h[k] <= 1e12));
  const change = (index, key, value) => setRows(old => old.map((h, i) => {
    if (i !== index) return h;
    const next = { ...h, [key]: Number(value) };
    next.value = next.qty * next.price;
    next.gainEur = next.value - next.buyCost;
    next.buyPrice = next.qty > 0 ? next.buyCost / next.qty : 0;
    next.gainPct = next.buyCost > 0 ? next.gainEur / next.buyCost * 100 : 0;
    return next;
  }));
  return <Dialog open onClose={cancel} title={t('review_title')}><div className="u-stack">
    <p>{t('review_hint')}</p><span className="u-ink-3">{pending.name}</span>
    <p className="workspace-note">{t('holdings_merge', { added: diff.filter(h => h.change === 'new').length, changed: diff.filter(h => h.change === 'changed').length, removed: diff.filter(h => h.change === 'removed').length })}</p>
    <div className="u-scroll-x"><table className="cx-table"><thead><tr><th>{t('col_pos')}</th><th>{t('review_change')}</th><th>{t('journal_value')}</th></tr></thead><tbody>{diff.map(h => <tr key={holdingKey(h)}><td>{h.name}</td><td>{t('review_' + h.change)}</td><td data-private>{fmt(h.value)}</td></tr>)}</tbody></table></div>
    <details><summary>{t('review_edit')}</summary><div className="u-stack">{rows.map((h, i) => <fieldset key={holdingKey(h)} className="review-fields"><legend>{h.name}</legend>{['qty', 'price', 'buyCost'].map(key => <label key={key}>{t('review_' + key)}<input aria-describedby="input-help" className="cx-input" data-private type="number" min="0" step="any" value={h[key]} onChange={e => change(i, key, e.target.value)} /></label>)}<Button variant="ghost" onPress={() => setRows(old => old.filter((_, index) => index !== i))}>{t('delete')}</Button></fieldset>)}</div></details>
    {!valid && <p role="alert">{t('review_invalid')}</p>}
    <div className="workspace-toolbar"><Button variant="primary" isDisabled={!valid} onPress={() => onConfirm(rows)}>{t('review_confirm')}</Button><Button variant="secondary" onPress={cancel}>{t('cancel')}</Button></div>
  </div></Dialog>;
}
