import { X } from 'lucide-react';
import { useState, useRef, useMemo } from 'react';
import { Button, Switch } from '@heroui/react';
import { useLang } from '../context/LangCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { useFmt } from '../context/CurrencyCtx';
import { reconcileJournal, EVENT_TYPES, MAX_RECORDS, todayISO, validDate, sanitizeJournal } from '../lib/journal';
import { newId } from '../lib/id';
import { signed, signedPct, dirClass } from '../lib/portfolio';
import { cashBalance } from '../lib/accounts';
import MetricLabel from './MetricLabel';
import { useFormDraft } from '../hooks/useFormDraft';
import { useWorkspaceState } from '../hooks/useWorkspaceState';
import { validTransactions } from '../lib/analysis';
import { NumberField } from '../ui/NumberInput';

export default function PortfolioJournal() {
  const t = useLang(), fmt = useFmt();
  const { journal, updateJournal, journalStorageError, journalLimitReached, metrics, isDemo, cashState, openWorkspace } = usePortfolio();
  const [transactions] = useWorkspaceState('transactions', [], validTransactions);
  const result = useMemo(() => reconcileJournal(journal, transactions), [journal, transactions]);
  const [snapshotDate, setSnapshotDate] = useState(todayISO);
  const [snapshotValue, setSnapshotValue] = useState('');
  const [snapshotIncludesCash, setSnapshotIncludesCash] = useState(false);
  const [eventDate, setEventDate] = useState(todayISO);
  const [eventType, setEventType] = useState('deposit');
  const [eventValue, setEventValue] = useState('');
  const [, resetSnapshot] = useFormDraft([snapshotDate, snapshotValue, snapshotIncludesCash]);
  const [, resetEvent] = useFormDraft([eventDate, eventType, eventValue]);
  const [message, setMessage] = useState(null);
  const fileRef = useRef(null);
  const validAmount = (value, zero = false) => value !== '' && Number.isFinite(Number(value)) && Number(value) <= 1e12 && (zero ? Number(value) >= 0 : Number(value) > 0);

  const addSnapshot = e => {
    e.preventDefault();
    if (!validDate(snapshotDate) || !validAmount(snapshotValue, true)) return;
    if (journal.snapshots.length >= MAX_RECORDS && !journal.snapshots.some(s => s.date === snapshotDate)) { setMessage('journal_limit'); return; }
    const id = newId();
    updateJournal(j => ({ ...j, snapshots: [...j.snapshots.filter(s => s.date !== snapshotDate), { id, date: snapshotDate, value: Number(snapshotValue), source: 'manual', holdings: [], ...(snapshotIncludesCash ? { cashIncluded: true } : {}) }], flowsConfirmed: false }));
    setSnapshotValue(''); resetSnapshot([snapshotDate, '', snapshotIncludesCash]); setMessage('journal_saved');
  };
  const addEvent = e => {
    e.preventDefault();
    if (!validDate(eventDate) || !validAmount(eventValue)) return;
    if (journal.events.length >= MAX_RECORDS) { setMessage('journal_limit'); return; }
    const id = newId();
    updateJournal(j => ({ ...j, events: [...j.events, { id, date: eventDate, type: eventType, amount: Number(eventValue) }], flowsConfirmed: false }));
    setEventValue(''); resetEvent([eventDate, eventType, '']); setMessage('journal_saved');
  };
  const exportJournal = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ version: 1, currency: 'EUR', demo: isDemo, ...journal }, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a'); link.href = url; link.download = `celex-journal-${todayISO()}.json`; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const importJournal = async e => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    try {
      if (file.size > 2 * 1024 * 1024) throw new Error('size');
      const input = JSON.parse(await file.text());
      if (input.version !== 1 || input.currency !== 'EUR' || (!isDemo && input.demo) || !Array.isArray(input.snapshots) || !Array.isArray(input.events)) throw new Error('schema');
      const valid = sanitizeJournal(input);
      if (valid.snapshots.length !== input.snapshots.length || valid.events.length !== input.events.length) throw new Error('records');
      if (new Set([...journal.snapshots, ...valid.snapshots].map(s => s.date)).size > MAX_RECORDS || new Set([...journal.events, ...valid.events].map(e => e.id)).size > MAX_RECORDS) { setMessage('journal_limit'); return; }
      updateJournal(j => ({ snapshots: [...j.snapshots, ...valid.snapshots], events: [...j.events, ...valid.events], flowsConfirmed: false }));
      setMessage('journal_imported');
    } catch { setMessage('journal_import_error'); }
  };

  return <section id="journal-panel" className="cx-panel s-journal" aria-labelledby="journal-title">
    <header className="cx-panel__head"><h2 className="cx-panel__title" id="journal-title">{t('journal_title')}</h2>
      <div className="u-row"><Button className="cx-btn cx-btn--ghost" onPress={exportJournal}>{t('journal_export')}</Button><Button className="cx-btn cx-btn--ghost" onPress={() => fileRef.current?.click()}>{t('journal_import')}</Button></div>
      <input ref={fileRef} type="file" accept="application/json,.json" hidden aria-label={t('journal_import')} onChange={importJournal} />
    </header>
    <div className="cx-panel__body u-stack">
      <p className="workspace-note">{t('journal_basis')}</p>
      {isDemo && <p className="workspace-note">{t('journal_demo')}</p>}
      {journalStorageError && <p className="workspace-error" role="alert">{t('journal_storage_error')}</p>}
      {journalLimitReached && <p className="workspace-error" role="alert">{t('journal_limit')}</p>}
      {message && <p className="workspace-note" role="status">{t(message)}</p>}
      {result ? <>
        <p className="workspace-note">{result.first.date} → {result.last.date}{!journal.flowsConfirmed && <> · <span className="cx-tag">{t('journal_provisional')}</span></>}</p>
        <div className="journal-metrics">
          {[[result.byPositions ? 'journal_net_trades' : 'journal_net_flows', result.netFlows], ['journal_market_gain', result.marketGain], ['journal_dividends', result.dividends], ['journal_total_gain', result.totalGain]].map(([label, value]) => <div className="journal-metrics__item" key={label}><span className="kpibar__label">{t(label)}</span><span className={`num ${dirClass(value)}`} data-private>{signed(value, fmt)}</span></div>)}
          <div className="journal-metrics__item"><MetricLabel label="journal_return" explanation="return_explain" /><span className="num" data-private>{result.returnPct == null ? '—' : signedPct(result.returnPct)}</span></div>
        </div>
        {result.byPositions && <p className="workspace-note">{t('journal_positions_note')}</p>}
        <p className="workspace-note">{t('journal_method')}</p>
        {!result.matchingBasis && <p role="alert">{t('cash_basis_mismatch')}</p>}
      </> : <><p className="workspace-note">{t('journal_need_two')}</p><Button variant="secondary" onPress={() => openWorkspace('journal', 'journal-entry-tools')}>{t('action_add_data')}</Button></>}
      <div className="workspace-toggle"><span>{t('journal_confirm')}</span><Switch aria-label={t('journal_confirm')} isSelected={journal.flowsConfirmed} onChange={flowsConfirmed => updateJournal(j => ({ ...j, flowsConfirmed }))}><Switch.Content><Switch.Control><Switch.Thumb /></Switch.Control></Switch.Content></Switch></div>
      {!journal.flowsConfirmed && <p className="workspace-note">{t('journal_unconfirmed')}</p>}
      <details id="journal-entry-tools" className="workspace-details"><summary>{t('advanced_journal')}</summary><div className="u-grid-2">
        <form className="journal-form" onSubmit={addSnapshot}>
          <h3>{t('journal_add_snapshot')}</h3>
          <label>{t('journal_date')}<input aria-describedby="input-help" className="cx-input" type="date" max={todayISO()} value={snapshotDate} onChange={e => setSnapshotDate(e.target.value)} required /></label>
          <label>{t('journal_value_eur')}<NumberField aria-describedby="input-help" className="cx-input" min="0" max="1000000000000" step="0.01" value={snapshotValue} onValue={setSnapshotValue} required data-private /></label>
          <div className="workspace-toggle"><span>{t('cash_snapshot_included')}</span><Switch aria-label={t('cash_snapshot_included')} isSelected={snapshotIncludesCash} onChange={setSnapshotIncludesCash}><Switch.Content><Switch.Control><Switch.Thumb /></Switch.Control></Switch.Content></Switch></div>
          <div className="u-row"><Button type="submit" className="cx-btn" isDisabled={!validDate(snapshotDate) || !validAmount(snapshotValue, true)}>{t('journal_save_snapshot')}</Button><Button className="cx-btn cx-btn--ghost" onPress={() => { const cash = cashBalance(cashState?.opening, cashState?.rows || []); setSnapshotValue((metrics.totalValue + (cash ?? 0)).toFixed(2)); setSnapshotIncludesCash(cash !== null); setSnapshotDate(todayISO()); }}>{t('journal_use_current')}</Button></div>
          <p className="workspace-note">{t('journal_replace_day')}</p>
          <p className="workspace-note">{t('journal_current_warning')}</p>
        </form>
        <form className="journal-form" onSubmit={addEvent}>
          <h3>{t('journal_add_flow')}</h3>
          <label>{t('journal_date')}<input aria-describedby="input-help" className="cx-input" type="date" max={todayISO()} value={eventDate} onChange={e => setEventDate(e.target.value)} required /></label>
          <label>{t('journal_type')}<select className="cx-input" aria-label={t('journal_type')} value={eventType} onChange={e => setEventType(e.target.value)}>{EVENT_TYPES.map(type => <option key={type} value={type}>{t('journal_' + type)}</option>)}</select></label>
          <label>{t('journal_amount_eur')}<NumberField aria-describedby="input-help" className="cx-input" min="0.01" max="1000000000000" step="0.01" value={eventValue} onValue={setEventValue} required data-private /></label>
          <Button type="submit" className="cx-btn" isDisabled={!validDate(eventDate) || !validAmount(eventValue)}>{t('journal_save_flow')}</Button>
        </form>
      </div></details>
      <details className="workspace-details"><summary>{t('journal_records')} · {journal.snapshots.length + journal.events.length}</summary>
        <div className="u-scroll-x"><table className="cx-table"><thead><tr><th>{t('journal_date')}</th><th>{t('journal_type')}</th><th className="is-num">{t('journal_amount_eur')}</th><th>{t('journal_remove')}</th></tr></thead><tbody>
          {journal.snapshots.map(s => <tr key={s.id}><td>{s.date}</td><td>{t('journal_snapshot')} · {t('journal_source_' + s.source)}{s.holdings.length > 0 && <details className="journal-holdings"><summary>{s.holdings.length} {t('positions_count')}</summary><ul>{s.holdings.map((h, i) => <li key={i}>{h.name} · <span data-private>{h.qty} · {fmt(h.value)}</span></li>)}</ul></details>}</td><td className="is-num num" data-private>{fmt(s.value)}</td><td><Button className="cx-btn cx-btn--ghost" aria-label={t('journal_remove') + ' ' + s.date} onPress={() => updateJournal(j => ({ ...j, snapshots: j.snapshots.filter(row => row.id !== s.id), flowsConfirmed: false }))}><X size={14} strokeWidth={2} aria-hidden="true" /></Button></td></tr>)}
          {journal.events.map(e => <tr key={e.id}><td>{e.date}</td><td>{t('journal_' + e.type)}</td><td className="is-num num" data-private>{fmt(e.amount)}</td><td><Button className="cx-btn cx-btn--ghost" aria-label={t('journal_remove') + ' ' + e.date} onPress={() => updateJournal(j => ({ ...j, events: j.events.filter(row => row.id !== e.id), flowsConfirmed: false }))}><X size={14} strokeWidth={2} aria-hidden="true" /></Button></td></tr>)}
        </tbody></table></div>
        <p className="workspace-note">{t('journal_import_hint')}</p>
      </details>
    </div>
  </section>;
}
