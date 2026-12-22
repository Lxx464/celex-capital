import { useMemo, useRef, useState } from 'react';
import { Button } from '@heroui/react';
import { FileUp } from 'lucide-react';
import { useWorkspaceState } from '../hooks/useWorkspaceState';
import { usePortfolio } from '../context/PortfolioCtx';
import { useLang } from '../context/LangCtx';
import { useFmt } from '../context/CurrencyCtx';
import { parseTransactions, transactionFlows, validTransactions } from '../lib/analysis';
import { validateImportFile } from '../lib/csv';
import { readBrokerCSV, TX_FIELDS } from '../lib/brokerMapping';
import BrokerMapper from './BrokerMapper';
import Pagination from './Pagination';
import EmptyState from '../ui/EmptyState';
import FilterSummary from './FilterSummary';
import ImportProblems from './ImportProblems';
import { readTextFile } from '../lib/fileText';

export default function Transactions() {
  const t = useLang(), fmt = useFmt(), input = useRef(null);
  const { updateJournal, journalStorageError, journalLimitReached, cashState } = usePortfolio();
  const [rows, setRows, storageError] = useWorkspaceState('transactions', [], validTransactions);
  const [search, setSearch] = useWorkspaceState('transactions.search', '', v => typeof v === 'string' && v.length <= 200);
  const filtered = useMemo(() => { const query = search.trim().toLowerCase(); return query ? rows.filter(r => [r.id, r.date, r.isin, t('tx_' + r.type)].some(value => String(value).toLowerCase().includes(query))) : rows; }, [rows, search, t]);
  const [pending, setPending] = useState(null), [message, setMessage] = useState('');
  const [mappingCSV, setMappingCSV] = useState(null);
  const [issues, setIssues] = useState([]);
  const load = async file => {
    if (!file) return;
    try {
      if (validateImportFile(file)) throw Error();
      const text = await readTextFile(file);
      setPending(null); setMappingCSV(null); setMessage(''); setIssues([]);
      try { setPending(parseTransactions(text)); }
      catch (error) { const csv = readBrokerCSV(text); if (TX_FIELDS.every(k => csv.headers.map(h => h.toLowerCase()).includes(k))) throw error; setMappingCSV(csv); }
    } catch (error) { setMessage('transactions_format'); setIssues(error.issues || [{ line: 1, field: 'mapping', reason: 'mapping' }]); }
  };
  const merge = useMemo(() => pending ? [...new Map([...rows, ...pending].map(r => [r.id, r])).values()].sort((a, b) => a.date.localeCompare(b.date)) : rows, [rows, pending]);
  const save = () => { if (merge.length > 5000) { setMessage('journal_limit'); return; } setRows(merge); setPending(null); setMessage('journal_saved'); };
  const fees = useMemo(() => rows.reduce((s, r) => s + r.fee + (r.type === 'fee' ? r.amount : 0), 0), [rows]);
  const { unchanged, added } = useMemo(() => { if (!pending) return { unchanged: 0, added: 0 }; const previous = new Map(rows.map(row => [row.id, row])); return { unchanged: pending.filter(row => { const old = previous.get(row.id); return old && ['date','type','isin','quantity','amount','fee','currency'].every(key => old[key] === row[key]); }).length, added: pending.filter(row => !previous.has(row.id)).length }; }, [rows, pending]);
  const replaced = (pending?.length || 0) - added - unchanged;
  const synchronize = () => {
    const flows = transactionFlows(rows, cashState.opening);
    updateJournal(old => {
      const events = [...old.events.filter(e => !e.id.startsWith('tx-')), ...flows];
      return { ...old, events, flowsConfirmed: false };
    });
    setMessage('transactions_synced');
  };
  return <section id="transactions-panel" className="cx-panel"><header className="cx-panel__head"><h2 className="cx-panel__title">{t('transactions_title')}</h2><span data-private>{t('transactions_fees')}: {fmt(fees)}</span></header><div className="cx-panel__body u-stack">
    <p className="u-ink-2">{t('transactions_hint')}</p><details><summary>{t('transactions_schema')}</summary><code className="analysis-code">id,date,type,isin,quantity,amount,fee,currency<br />example-1,2026-01-02,buy,US0378331005,2,400,1,EUR</code><p>{t('transactions_types')}</p></details>
    <input ref={input} tabIndex={-1} aria-hidden="true" type="file" className="sr-only" accept=".csv" aria-label={t('transactions_import')} onChange={e => { load(e.target.files[0]); e.target.value = ''; }} />
    <div className="workspace-toolbar"><Button id="transactions-upload" variant="secondary" onPress={() => input.current.click()}>{t('transactions_import')}</Button><Button variant="secondary" isDisabled={!rows.length} onPress={synchronize}>{t('transactions_sync')}</Button></div>
    {!rows.length && !pending && !mappingCSV && <EmptyState compact title={t('blank_transactions')} hint={t('blank_transactions_hint')} actionLabel={t('transactions_import')} actionIcon={FileUp} onAction={() => input.current.click()} />}
    {mappingCSV && <BrokerMapper key={mappingCSV.signature} csv={mappingCSV} onMapped={rows => { setPending(rows); setMappingCSV(null); }} onCancel={() => setMappingCSV(null)} />}
    <ImportProblems issues={issues} />
    {pending && <p className="workspace-note">{t('import_merge', { added, replaced, unchanged })}</p>}
    {pending && <div className="u-stack"><p>{t('transactions_preview', { count: pending.length, total: merge.length })}</p><TransactionTable rows={pending} t={t} fmt={fmt} /><div className="workspace-toolbar"><Button variant="primary" onPress={save}>{t('review_confirm')}</Button><Button variant="secondary" onPress={() => setPending(null)}>{t('cancel')}</Button></div></div>}
    {message && <p role="status">{t(message)}</p>}
    {storageError && <p role="alert">{t('journal_storage_error')}</p>}
    {journalStorageError && <p role="alert">{t('journal_storage_error')}</p>}
    {journalLimitReached && <p role="alert">{t('journal_limit')}</p>}
    {!!rows.length && <FilterSummary shown={filtered.length} total={rows.length} filters={[search]} onClear={() => setSearch('')} />}
    {!!rows.length && !filtered.length && <EmptyState compact title={t('workspace_no_results')} hint={t('no_matches_hint')} />}
    {!!rows.length && <details open={search ? true : undefined}><summary>{t('transactions_records')} ({rows.length})</summary><label>{t('records_search')}<input className="cx-input" type="search" maxLength={200} value={search} onChange={e => setSearch(e.target.value)} /></label><TransactionTable key={search} rows={filtered} t={t} fmt={fmt} onRemove={id => { setRows(old => old.filter(r => r.id !== id)); setMessage('transactions_resync'); }} /></details>}
  </div></section>;
}
function TransactionTable({ rows, t, fmt, onRemove }) {
  const [selectedPage, setPage] = useState(0), total = Math.max(1, Math.ceil(rows.length / 100)), page = Math.min(selectedPage, total - 1);
  return <><p className="table-scroll-hint workspace-note">{t('table_scroll')}</p><div className="u-scroll-x transaction-scroll" tabIndex={0} role="region" aria-label={t('table_region')}><table className="cx-table"><thead><tr><th>{t('journal_date')}</th><th>{t('journal_type')}</th><th>ISIN</th><th>{t('review_qty')}</th><th>{t('journal_amount')}</th><th>{t('transactions_fees')}</th>{onRemove && <th />}</tr></thead><tbody>{rows.slice(page * 100, (page + 1) * 100).map(r => <tr key={r.id}><td>{r.date}</td><td>{t('tx_' + r.type)}</td><td>{r.isin}</td><td data-private>{r.quantity}</td><td data-private>{fmt(r.amount)}</td><td data-private>{fmt(r.fee)}</td>{onRemove && <td><Button variant="ghost" aria-label={t('delete') + ' ' + r.id} onPress={() => onRemove(r.id)}>{t('delete')}</Button></td>}</tr>)}</tbody></table></div><Pagination page={page} total={total} onChange={setPage} /></>;
}
