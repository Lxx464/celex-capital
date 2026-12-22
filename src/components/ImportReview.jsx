import { useEffect, useState } from 'react';
import { Button } from '@heroui/react';
import { Dialog } from '../ui/Overlay';
import { useLang } from '../context/LangCtx';
import { useFmt } from '../context/CurrencyCtx';
import { holdingKey } from '../lib/analysis';
import { fmtNum } from '../lib/numfmt';
import { combineHoldings, compareHoldings, correctedRows, validIdentifier, validQuoteSymbol, validCorrections } from '../lib/portfolioImport';
import { readWorkspace } from '../lib/workspace';
import { useFormDraft } from '../hooks/useFormDraft';
import { useIsMobile } from '../context/BreakpointCtx';
import ImportCheck from './import/ImportCheck';
import ImportCurrency from './import/ImportCurrency';
import { convertHolding } from '../lib/importCurrency';
import { loadRateToEur } from '../lib/market';
import { NumberField } from '../ui/NumberInput';

export default function ImportReview({ open = true, pending, previous, onCancel, onConfirm, onColumns, onTransactions, onManual }) {
  const t = useLang(), fmt = useFmt(), mobile = useIsMobile();
  const source = pending.source || 'manual';
  const [profiles] = useState(() => readWorkspace('personal', 'import.corrections', {}));
  const [rows, setRows] = useState(() => correctedRows(pending.rows, profiles, source).map((h, i) => ({ ...h, _importIndex: i })));
  const [mode, setMode] = useState(pending.mode || 'replace');
  const [remember, setRemember] = useState(true);
  // Amounts stay in the file's currency here and become euros for the comparison and the save.
  const [currency, setCurrency] = useState(() => pending.currency?.suggestion ?? 'EUR');
  const [rates, setRates] = useState({ EUR: 1 });
  const currencyOf = h => currency === 'file' ? pending.currency.rows[h._importIndex] : currency;
  const used = [...new Set(rows.map(currencyOf))].filter(Boolean);
  const missing = used.filter(code => rates[code] === undefined).join();
  const ready = currency !== '' && used.every(code => rates[code] > 0);
  useEffect(() => {
    if (!missing) return;
    let active = true;
    Promise.all(missing.split(',').map(async code => [code, await loadRateToEur(code)])).then(found => {
      if (active) setRates(old => ({ ...old, ...Object.fromEntries(found) }));
    });
    return () => { active = false; };
  }, [missing]);
  const retryRates = () => setRates(old => Object.fromEntries(Object.entries(old).filter(([, rate]) => rate !== null)));
  const [dirty] = useFormDraft({ rows, mode, remember, currency });
  const leave = next => { if (!dirty || window.confirm(t('unsaved_leave'))) next(); };
  const cancel = () => leave(onCancel);
  const incoming = rows.map(h => { const next = convertHolding(h, rates[currencyOf(h)] || 1); return Object.fromEntries(Object.entries(next).filter(([key]) => key !== '_importIndex')); });
  const result = combineHoldings(previous, incoming, mode);
  const diff = compareHoldings(previous, result);
  const valid = ready && rows.length > 0 && result.length <= 2000 && new Set(rows.map(holdingKey)).size === rows.length && rows.every(h => (h.isin === pending.rows[h._importIndex].isin || validIdentifier(h.isin)) && validQuoteSymbol(h.quoteSymbol || '')) && result.every(h => h.name && ['qty', 'price', 'buyCost', 'value'].every(k => Number.isFinite(h[k]) && h[k] >= 0 && h[k] <= 1e12));
  const confirm = () => {
    let corrections = null;
    if (remember) {
      let mappings = { ...(validCorrections(profiles) ? profiles[source] : {}) };
      rows.forEach(h => {
        const original = pending.rows[h._importIndex];
        if (h.isin === original.isin && (h.quoteSymbol || '') === (original.quoteSymbol || '')) delete mappings[holdingKey(original)];
        else mappings = { ...mappings, [holdingKey(original)]: { isin: h.isin || '', quoteSymbol: h.quoteSymbol || '' } };
      });
      corrections = { ...(validCorrections(profiles) ? profiles : {}), [source]: mappings };
      if (!validCorrections(corrections)) corrections = null;
    }
    onConfirm(result, corrections);
  };
  const change = (index, key, value) => setRows(old => old.map((h, i) => {
    if (i !== index) return h;
    const next = { ...h, [key]: ['isin', 'quoteSymbol'].includes(key) ? value.trim().toUpperCase() : Number(value) };
    next.value = next.qty * next.price;
    next.gainEur = next.buyCost > 0 ? next.value - next.buyCost : 0;
    next.buyPrice = next.qty > 0 ? next.buyCost / next.qty : 0;
    next.gainPct = next.buyCost > 0 ? next.gainEur / next.buyCost * 100 : 0;
    return next;
  }));
  const check = <ImportCheck pending={pending} previous={previous} mode={mode} resultCount={result.length} removedCount={diff.filter(h => h.change === 'removed').length} />;
  // The exports of Trade Republic and Scalable are known; other columns would only read them worse.
  const columns = pending.table && !pending.bookings?.broker;
  const otherWays = <>
    {columns && <Button variant="secondary" onPress={() => leave(onColumns)}>{t('ipm_open')}</Button>}
    {pending.bookings && onTransactions && <Button variant="secondary" onPress={() => leave(onTransactions)}>{t('import_err_open_transactions')}</Button>}
  </>;
  // Everything sold again, or nothing that adds up: there is nothing to confirm, only to explain.
  if (!pending.rows.length) return <Dialog open={open} onClose={onCancel} title={t('review_title')}><div className="u-stack">
    <span className="u-ink-3">{pending.name}</span>
    {check}
    <div className="review-other">{otherWays}</div>
    <div className="workspace-toolbar review-actions"><Button variant="primary" onPress={onManual}>{t('import_err_manual')}</Button><Button variant="secondary" onPress={onCancel}>{t('close')}</Button></div>
  </div></Dialog>;
  return <Dialog open={open} onClose={cancel} title={t('review_title')}><div className="u-stack">
    <p>{t('care_review_hint')}</p><span className="u-ink-3">{pending.name}</span>
    {check}
    {(columns || (pending.bookings && onTransactions)) && <div className="review-other">
      {pending.bookings && onTransactions && <p className="workspace-note">{t('ip_book_journal')}</p>}
      {otherWays}
    </div>}
    {pending.currency && <ImportCurrency detected={pending.currency} choice={currency} onChoose={setCurrency} used={used} rates={rates} onRetry={retryRates} />}
    <label className="u-stack">{t('care_mode')}<select className="cx-input" value={mode} onChange={e => setMode(e.target.value)}><option value="replace">{t('care_replace')}</option><option value="add">{t('care_add')}</option></select></label>
    {pending.numberFormat?.ambiguous && <p className="workspace-note" role="note">{t('care_numfmt_guess', { example: pending.numberFormat.example, reading: fmtNum(pending.numberFormat.reading, Number.isInteger(pending.numberFormat.reading) ? 0 : 3) })}</p>}
    <p className="workspace-note">{t(mode === 'add' ? 'care_add_hint' : 'care_replace_hint')}</p>
    {ready && <><p className="workspace-note">{t('care_summary', { added: diff.filter(h => h.change === 'new').length, changed: diff.filter(h => h.change === 'changed').length, removed: diff.filter(h => h.change === 'removed').length })}</p>
    {mobile ? <ul className="review-cards" aria-label={t('care_result_title')}>{diff.map(h => <li key={holdingKey(h)} className="review-card">
      <div className="review-card__head"><span className="review-card__name">{h.name}</span><span className="cx-tag">{t('review_' + h.change)}</span></div>
      <dl className="review-card__facts">
        <div className="review-card__after"><dt>{t('care_after_qty')}</dt><dd className="num" data-private>{h.afterQty}{h.deltaQty !== 0 && <span className="u-ink-3"> ({h.deltaQty > 0 ? '+' : ''}{h.deltaQty})</span>}</dd></div>
        <div className="review-card__after"><dt>{t('care_after_value')}</dt><dd className="num" data-private>{fmt(h.afterValue)}</dd></div>
        <div><dt>{t('care_before_qty')}</dt><dd className="num" data-private>{h.beforeQty}</dd></div>
        <div><dt>{t('care_before_value')}</dt><dd className="num" data-private>{fmt(h.beforeValue)}</dd></div>
      </dl>
    </li>)}</ul> : <div className="u-scroll-x"><table className="cx-table"><thead><tr><th scope="col">{t('col_pos')}</th><th scope="col">{t('review_change')}</th><th scope="col">{t('care_before_qty')}</th><th scope="col">{t('care_after_qty')}</th><th scope="col">{t('care_delta_qty')}</th><th scope="col">{t('care_before_value')}</th><th scope="col">{t('care_after_value')}</th></tr></thead><tbody>{diff.map(h => <tr key={holdingKey(h)}><td>{h.name}</td><td>{t('review_' + h.change)}</td><td className="num" data-private>{h.beforeQty}</td><td className="num" data-private>{h.afterQty}</td><td className="num" data-private>{h.deltaQty > 0 ? '+' : ''}{h.deltaQty}</td><td data-private>{fmt(h.beforeValue)}</td><td data-private>{fmt(h.afterValue)}</td></tr>)}</tbody></table></div>}</>}
    <details><summary>{t('review_edit')}</summary><div className="u-stack">{rows.map((h, i) => <fieldset key={h._importIndex} className="review-fields"><legend>{h.name}</legend>{['qty', 'price', 'buyCost'].map(key => <label key={key}>{t('review_' + key, { currency: currencyOf(h) || '?' })}<NumberField aria-describedby={currencyOf(h) === 'EUR' ? 'input-help' : undefined} className="cx-input" data-private min="0" step="any" value={h[key]} onValue={value => change(i, key, value)} /></label>)}{['isin', 'quoteSymbol'].map(key => <label key={key}>{t('care_' + key)}<input className="cx-input" maxLength={key === 'isin' ? 12 : 24} value={h[key] || ''} onChange={e => change(i, key, e.target.value)} /></label>)}<Button variant="ghost" onPress={() => setRows(old => old.filter((_, index) => index !== i))}>{t('delete')}</Button></fieldset>)}</div><label><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} /> {t('care_remember')}</label></details>
    {ready && !valid && <p role="alert">{t('review_invalid')}</p>}
    <div className="workspace-toolbar review-actions"><Button variant="primary" isDisabled={!valid} onPress={confirm}>{t('review_confirm')}</Button><Button variant="secondary" onPress={cancel}>{t('cancel')}</Button></div>
  </div></Dialog>;
}
