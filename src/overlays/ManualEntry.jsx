import { useEffect, useId, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Dialog } from '../ui/Overlay';
import { useLang } from '../context/LangCtx';
import { searchTickers, fetchBulkQuotes, convertToEur } from '../lib/market';
import { manualHoldings } from '../lib/csv';

const ISIN_RE = /^[A-Z]{2}[A-Z0-9]{9}[0-9]$/;

// Enter positions by hand for brokers without a usable export: search a security,
// the current price is filled in (EUR), the investor adds quantity and buy price.
export default function ManualEntry({ open, onClose, onSubmit }) {
  const t = useLang();
  const searchId = useId();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [rows, setRows] = useState([]);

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

  const pick = async result => {
    const isin = ISIN_RE.test(query.trim().toUpperCase()) ? query.trim().toUpperCase() : '';
    const key = result.symbol;
    setQuery('');
    setResults([]);
    if (rows.some(r => r.key === key)) return;
    setRows(old => [...old, { key, name: result.name, symbol: result.symbol, isin, qty: '', buyPrice: '', price: '', loading: true }]);
    const [quote] = await fetchBulkQuotes([result.symbol]).catch(() => []);
    const eur = quote && quote.symbol === result.symbol ? convertToEur(quote.price, quote.currency) : null;
    setRows(old => old.map(r => r.key === key ? { ...r, price: eur ? String(eur < 1 ? Number(eur.toPrecision(4)) : Math.round(eur * 100) / 100) : '', loading: false } : r));
  };

  const edit = (key, field, value) => setRows(old => old.map(r => r.key === key ? { ...r, [field]: value } : r));
  const ready = rows.length > 0 && rows.every(r => Number(r.qty) > 0 && Number(r.price) > 0 && !r.loading);

  const submit = () => {
    onSubmit(manualHoldings(rows.map(r => ({ ...r, qty: Number(r.qty), buyPrice: Number(r.buyPrice) || 0, price: Number(r.price) }))));
    setRows([]);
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
                  <label>{t('manual_qty')}<input className="cx-input" data-private type="number" min="0" step="any" inputMode="decimal" value={r.qty} onChange={e => edit(r.key, 'qty', e.target.value)} /></label>
                  <label>{t('manual_buy')}<input className="cx-input" data-private type="number" min="0" step="any" inputMode="decimal" value={r.buyPrice} onChange={e => edit(r.key, 'buyPrice', e.target.value)} /></label>
                  <label>{t('manual_price')}<input className="cx-input" data-private type="number" min="0" step="any" inputMode="decimal" value={r.price} disabled={r.loading} onChange={e => edit(r.key, 'price', e.target.value)} /></label>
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
