import { useCallback, useEffect, useId, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Dialog } from '../ui/Overlay';
import { useLang } from '../context/LangCtx';
import { searchTickers, fetchBulkQuotes, convertToEur } from '../lib/market';
import { manualHoldings } from '../lib/csv';
import { readManualDraft, writeManualDraft, onManualDraftCleared } from '../lib/manualDraft';
import { NumberField } from '../ui/NumberInput';

const ISIN_RE = /^[A-Z]{2}[A-Z0-9]{9}[0-9]$/;

// Enter positions by hand for brokers without a usable export: search a security,
// the current price is filled in (EUR), the investor adds quantity and buy price.
// What is entered survives a reload, the back button and a cancelled check (lib/manualDraft).
export default function ManualEntry({ account, open, onClose, onSubmit }) {
  const t = useLang();
  const searchId = useId();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [rows, setRows] = useState(() => readManualDraft(account));
  const [restored, setRestored] = useState(rows.length > 0);
  useEffect(() => { writeManualDraft(account, rows); if (!rows.length) setRestored(false); }, [account, rows]);
  useEffect(() => onManualDraftCleared(() => setRows([])), []);

  const loadPrice = useCallback(async symbol => {
    const [quote] = await fetchBulkQuotes([symbol]).catch(() => []);
    const eur = quote && quote.symbol === symbol ? convertToEur(quote.price, quote.currency) : null;
    setRows(old => old.map(r => r.key === symbol ? { ...r, price: eur ? String(eur < 1 ? Number(eur.toPrecision(4)) : Math.round(eur * 100) / 100) : r.price, loading: false } : r));
  }, []);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) { setResults([]); return; }
    let live = true;
    setSearching(true);
    const timer = setTimeout(() => {
      searchTickers(term).then(found => { if (live) { setResults(found.slice(0, 6)); setSearching(false); } });
    }, 300);
    return () => { live = false; clearTimeout(timer); };
  }, [query]);

  const pick = result => {
    const isin = ISIN_RE.test(query.trim().toUpperCase()) ? query.trim().toUpperCase() : '';
    const key = result.symbol;
    setQuery('');
    setResults([]);
    if (rows.some(r => r.key === key)) return;
    setRows(old => [...old, { key, name: result.name, symbol: result.symbol, isin, qty: '', buyPrice: '', price: '', loading: true }]);
    loadPrice(key);
  };

  const edit = (key, field, value) => setRows(old => old.map(r => r.key === key ? { ...r, [field]: value } : r));
  const ready = rows.length > 0 && rows.every(r => Number(r.qty) > 0 && Number(r.price) > 0 && !r.loading);

  const submit = () => {
    onSubmit(manualHoldings(rows.map(r => ({ ...r, qty: Number(r.qty), buyPrice: Number(r.buyPrice) || 0, price: Number(r.price) }))));
    setRestored(true);   // reopened, the entries are there again until the import is confirmed
  };

  return (
    <Dialog open={open} onClose={onClose} title={t('manual_entry')}>
      <div className="manual">
        <label className="manual__label" htmlFor={searchId}>{t('manual_search_lbl')}</label>
        <div className="manual__search">
          <Search size={14} strokeWidth={2} aria-hidden="true" />
          <input id={searchId} className="cx-input" type="search" autoComplete="off" value={query}
            placeholder={t('manual_search_ph')} onChange={e => setQuery(e.target.value)} />
        </div>
        <p className="manual__note">{t('manual_search_note')}</p>
        {query.trim().length >= 2 && (
          <ul className="manual__results" aria-busy={searching}>
            {results.map(r => (
              <li key={r.symbol}>
                <button type="button" onClick={() => pick(r)}>
                  <span>{r.name}</span>
                  <span className="manual__meta">{r.symbol} · {r.typeDisp}{r.exchange ? ` · ${r.exchange}` : ''}</span>
                </button>
              </li>
            ))}
            {!searching && !results.length && <li className="manual__meta">{t('manual_no_results')}</li>}
          </ul>
        )}

        {restored && rows.length > 0 && <div className="manual__restored"><p>{t('manual_restored')}</p><button type="button" className="cx-btn cx-btn--ghost" onClick={() => setRows([])}>{t('manual_discard')}</button></div>}
        {rows.length ? (
          <ul className="manual__rows">
            {rows.map(r => (
              <li key={r.key} className="manual__row">
                <div className="manual__row-head">
                  <span>{r.name} <span className="manual__meta">{r.symbol}</span></span>
                  <button type="button" className="cx-iconbtn" aria-label={`${t('manual_remove')}: ${r.name}`}
                    onClick={() => setRows(old => old.filter(x => x.key !== r.key))}><X size={14} /></button>
                </div>
                <div className="manual__fields">
                  <label>{t('manual_qty')}<NumberField className="cx-input" data-private min="0" step="any" value={r.qty} onValue={value => edit(r.key, 'qty', value)} /></label>
                  <label>{t('manual_buy')}<NumberField className="cx-input" data-private min="0" step="any" value={r.buyPrice} onValue={value => edit(r.key, 'buyPrice', value)} /></label>
                  <label>{t('manual_price')}<NumberField className="cx-input" data-private min="0" step="any" value={r.price} disabled={r.loading} onValue={value => edit(r.key, 'price', value)} /></label>
                </div>
                {!r.loading && !Number(r.price) && <p className="manual__warn">{t('manual_price_missing')}</p>}
              </li>
            ))}
          </ul>
        ) : <p className="manual__meta">{t('manual_empty')}</p>}

        <div className="manual__actions">
          <button type="button" className="cx-btn cx-btn--primary" disabled={!ready} onClick={submit}>{t('manual_submit', { n: rows.length })}</button>
        </div>
      </div>
    </Dialog>
  );
}
