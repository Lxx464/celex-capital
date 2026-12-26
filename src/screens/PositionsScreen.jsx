import { fmtQty, fmtPercent } from '../lib/numfmt';
import { memo, useState, useMemo, useEffect, useRef } from 'react';
import { Copy, Check, Download, TrendingUp, TrendingDown, Building2, Layers, Pencil, Trash2, Share2 } from 'lucide-react';
import { flashClass } from '../lib/motion';
import TweenNum from '../ui/TweenNum';
import { useLang } from '../context/LangCtx';
import { useFmt } from '../context/CurrencyCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { useIsMobile } from '../context/BreakpointCtx';
import { safe } from '../lib/utils';
import { sortHoldings, dirClass, hasCost, signed, signedPct, weightOf } from '../lib/portfolio';
import { exportPortfolioCSV } from '../lib/csv';
import { classifyAsset, TAG_KEY } from '../lib/assetClass';
import { copyText } from '../lib/clipboard';
import { isTyping, isControl, dialogOpen } from '../lib/keyboard';
import HoldingCard from '../components/HoldingCard';
import QuoteBadge from '../components/QuoteBadge';
import Pagination from '../components/Pagination';
import EmptyState from '../ui/EmptyState';
import FilterSummary from '../components/FilterSummary';
import { useWorkspaceState } from '../hooks/useWorkspaceState';
import SlideMark from '../ui/SlideMark';
import { motion } from 'motion/react';
import { SNAP } from '../lib/fm';
import { Dialog } from '../ui/Overlay';
import EditPositionModal from '../overlays/EditPositionModal';
import ShareCardModal from '../overlays/ShareCardModal';

const symbolText = h => { const s = h.liveSymbol || h.symbol || h.wkn || ''; return s === '—' ? '' : s.toUpperCase(); };

function CopySymbol({ text }) {
  const [copied, setCopied] = useState(false);
  if (!text || text === '—') return <span className="u-ink-3">—</span>;
  return (
    <button
      className="s-pos__copy"
      onClick={async e => {
        e.stopPropagation();
        if (!await copyText(text)) return;
        setCopied(true);
        setTimeout(() => setCopied(false), 1200);
      }}
      title={text}
    >
      <span className="cx-tag">{text}</span>
      {copied ? <Check size={11} strokeWidth={2.5} /> : <Copy size={11} strokeWidth={2} />}
    </button>
  );
}

function IsinCopy({ isin }) {
  const t = useLang();
  const [copied, setCopied] = useState(false);
  if (!isin) return null;
  return (
    <span
      role="button"
      tabIndex={-1}
      className="cx-table__sub s-pos__isin"
      onClick={async e => {
        e.stopPropagation();
        if (!await copyText(isin)) return;
        setCopied(true);
        setTimeout(() => setCopied(false), 1400);
      }}
      title={`${isin} (${t('copy')})`}
    >
      {isin}
      {copied ? <Check size={10} strokeWidth={2.5} className="up" aria-hidden="true" /> : <Copy size={10} strokeWidth={1.8} aria-hidden="true" />}
    </span>
  );
}

/**
 * One number per cell. The old table stacked value and P&L inside a single
 * cell, which made sorting by P&L impossible and broke column alignment.
 */
const COLUMNS = [
  { key: 'name',    labelKey: 'col_pos',        num: false },
  { key: 'symbol',  labelKey: 'col_symbol',     num: false },
  { key: 'qty',     labelKey: 'col_qty',        num: true },
  { key: 'price',   labelKey: 'price_col',      num: true },
  { key: 'value',   labelKey: 'col_value',      num: true },
  { key: 'weight',  labelKey: 'weight',         num: true },
  { key: 'gainEur', labelKey: 'gain_loss',      num: true },
  { key: 'gainPct', labelKey: 'total_return',   num: true },
  { key: 'day',     labelKey: 'col_day_change', num: true },
];

/**
 * One table row. Memoized, because the pointer moves the cursor through the
 * rows while the page scrolls: only the row it leaves and the one it reaches
 * render again, not the whole table. `order` changes when rows are sorted,
 * filtered or change rank, and only then are they measured to glide to their
 * new place.
 */
const PositionRow = memo(function PositionRow({ h, index, order, isSelected, isCursor, flash, totalValue, fmt, onSelect, onCursor, onEdit, onDelete }) {
  const t = useLang();
  const id = h.isin || h.name;
  return (
    <motion.tr
      layout="position"
      layoutDependency={order}
      transition={SNAP}
      className={`${isSelected ? 'is-selected' : ''}${isCursor ? ' is-selected is-cursor' : ''}`}
      onClick={() => onSelect(current => (current === id ? null : id))}
      onMouseEnter={() => onCursor(index)}
    >
      <td>
        <div className="u-row" style={{ gap: '8px', alignItems: 'center' }}>
          <span className="cx-table__primary">{h.name}</span>
          <span className="cx-tag" style={{ fontSize: '10px', opacity: 0.8 }}>{t(TAG_KEY[classifyAsset(h)])}</span>
        </div>
        <div className="s-pos__ids">
          <IsinCopy isin={h.isin} />
          {/* Stands in for the symbol column where that one does not fit. */}
          {symbolText(h) && <span className="s-pos__symbol-inline"><CopySymbol text={symbolText(h)} /></span>}
        </div>
        <QuoteBadge holding={h} />
      </td>
      <td className="s-pos__symbol"><CopySymbol text={symbolText(h) || '—'} /></td>
      <td className={`is-num num${flash}`} data-private>{fmtQty(h.qty)}</td>
      <td className={`is-num num${flash}`} data-private><TweenNum value={safe(h.price)} render={fmt} /></td>
      <td className={`is-num num cx-table__primary${flash}`} data-private><TweenNum value={safe(h.value)} render={fmt} /></td>
      <td className="is-num num u-ink-3">{fmtPercent(weightOf(h, totalValue), 1)}</td>
      {hasCost(h) ? <>
        <td className={`is-num num ${dirClass(h.gainEur)}${flash}`} data-private><TweenNum value={h.gainEur} render={v => signed(v, fmt)} /></td>
        <td className={`is-num num ${dirClass(h.gainPct)}${flash}`}>{signedPct(h.gainPct)}</td>
      </> : <td className="is-num u-ink-3" colSpan={2}>{t('cost_missing')}</td>}
      <td className={`is-num num ${h.isLive ? dirClass(h.livePct) : 'u-ink-3'}${flash}`}>
        {h.isLive ? signedPct(h.livePct) : '—'}
      </td>
      <td className="s-pos__actions-cell" onClick={e => e.stopPropagation()}>
        <div className="u-row" style={{ gap: '2px', justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="cx-iconbtn"
            title={t('edit_position')}
            aria-label={`${t('edit_position')}: ${h.name}`}
            onClick={() => onEdit(h)}
          >
            <Pencil size={12} strokeWidth={2} />
          </button>
          <button
            type="button"
            className="cx-iconbtn s-pos__del-btn"
            title={t('delete_position')}
            aria-label={`${t('delete_position')}: ${h.name}`}
            onClick={() => onDelete(h)}
          >
            <Trash2 size={12} strokeWidth={2} />
          </button>
        </div>
      </td>
    </motion.tr>
  );
});

export default function PositionsScreen({ pendingSearch, onConsumeSearch }) {
  const t = useLang();
  const fmt = useFmt();
  const isMobile = useIsMobile();
  const { holdings, metrics, updatedKeys, defaultSort, updateHolding, deleteHolding } = usePortfolio();

  const [search, setSearch] = useWorkspaceState('positions.search', '', v => typeof v === 'string' && v.length <= 200);
  const [filterChip, setFilterChip] = useWorkspaceState('positions.filter', 'all', v => ['all', 'gain_day', 'loss_day', 'gain', 'loss', 'stock', 'etf'].includes(v));
  const [sort, setSort] = useWorkspaceState('positions.sort', { key: ({ return: 'gainPct', gain: 'gainEur' })[defaultSort] || 'value', dir: 'desc' }, v => v && COLUMNS.some(c => c.key === v.key) && ['asc', 'desc'].includes(v.dir));
  const [selected, setSelected] = useState(null);
  const [expanded, setExpanded] = useState(null);
  const [cursor, setCursor] = useState(-1);
  const [editingHolding, setEditingHolding] = useState(null);
  const [deletingHolding, setDeletingHolding] = useState(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [pageState, setPage] = useWorkspaceState('positions.page', { filter: '', page: 0 }, v => v && typeof v.filter === 'string' && Number.isInteger(v.page) && v.page >= 0);
  const searchRef = useRef(null);
  const previousDefaultSort = useRef(defaultSort);
  useEffect(() => {
    if (previousDefaultSort.current === defaultSort) return;
    previousDefaultSort.current = defaultSort;
    setSort({ key: ({ return: 'gainPct', gain: 'gainEur' })[defaultSort] || 'value', dir: 'desc' });
  }, [defaultSort]);

  useEffect(() => {
    if (pendingSearch) {
      setSearch(pendingSearch);
      onConsumeSearch?.();
    }
  }, [pendingSearch, onConsumeSearch]);

  // Press "/" to focus search input instantly
  useEffect(() => {
    const onKey = e => {
      if (e.key === '/' && !isTyping(document.activeElement) && !dialogOpen()) {
        e.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const allRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    let base = (holdings || []);
    if (q) {
      base = base.filter(h =>
        (h.name || '').toLowerCase().includes(q) ||
        (h.isin || '').toLowerCase().includes(q) ||
        (h.wkn || '').toLowerCase().includes(q) ||
        (h.liveSymbol || h.symbol || '').toLowerCase().includes(q)
      );
    }

    if (filterChip === 'gain_day') {
      base = base.filter(h => safe(h.livePct) > 0);
    } else if (filterChip === 'loss_day') {
      base = base.filter(h => safe(h.livePct) < 0);
    } else if (filterChip === 'gain') {
      base = base.filter(h => safe(h.gainEur) > 0);
    } else if (filterChip === 'loss') {
      base = base.filter(h => safe(h.gainEur) < 0);
    } else if (filterChip === 'stock') {
      base = base.filter(h => classifyAsset(h) === 'asset_stock');
    } else if (filterChip === 'etf') {
      base = base.filter(h => classifyAsset(h) === 'asset_etf');
    }

    const key = sort.key === 'weight' ? 'value' : sort.key;
    return sortHoldings(base, key, sort.dir);
  }, [holdings, search, filterChip, sort]);
  const pageFilter = JSON.stringify([search, filterChip, sort]), totalPages = Math.max(1, Math.ceil(allRows.length / 100));
  const page = pageState.filter === pageFilter ? Math.min(pageState.page, totalPages - 1) : 0;
  const rows = useMemo(() => allRows.slice(page * 100, (page + 1) * 100), [allRows, page]);
  const order = rows.map(h => h.isin || h.name).join('|');
  const tableRef = useRef(null);
  // A price refresh lets every changed figure flash. Rows out of view skip it
  // (positions.css): repainting hundreds of unseen cells made scrolling stutter.
  useEffect(() => {
    const table = tableRef.current;
    if (!table || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(entries => entries.forEach(e => e.target.toggleAttribute('data-offscreen', !e.isIntersecting)));
    table.querySelectorAll('tbody tr').forEach(row => observer.observe(row));
    return () => observer.disconnect();
  }, [order, isMobile]);
  const pagination = <Pagination page={page} total={totalPages} onChange={next => { setPage({ filter: pageFilter, page: next }); setCursor(-1); }} />;

  // j / k keyboard navigation, Enter opens Yahoo Finance, c copies ISIN
  useEffect(() => {
    const onKey = e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isTyping(document.activeElement) || dialogOpen()) return;
      if (!rows.length) return;
      if (e.key === 'j') {
        e.preventDefault();
        setCursor(c => Math.min(rows.length - 1, c + 1));
      } else if (e.key === 'k') {
        e.preventDefault();
        setCursor(c => Math.max(0, c - 1));
      } else if (e.key === 'Enter' && cursor >= 0 && rows[cursor] && !isControl(document.activeElement)) {
        e.preventDefault();
        const sym = rows[cursor].liveSymbol || rows[cursor].symbol || rows[cursor].isin;
        if (sym) window.open(`https://finance.yahoo.com/quote/${encodeURIComponent(sym)}`, '_blank', 'noopener,noreferrer');
      } else if (e.key === 'c' && cursor >= 0 && rows[cursor]) {
        e.preventDefault();
        const isin = rows[cursor].isin;
        if (isin) copyText(isin);
      } else if (e.key === 'Escape') {
        setCursor(-1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [rows, cursor]);

  const toggleSort = key => setSort(s =>
    s.key === key ? { key, dir: s.dir === 'desc' ? 'asc' : 'desc' } : { key, dir: 'desc' }
  );

  const searchField = (
    <input
      ref={searchRef}
      className="cx-input s-pos__search"
      type="search"
      placeholder={isMobile ? t('search_hint') : `${t('search_hint')} ( / )`}
      aria-label={t('search_hint')}
      value={search}
      onChange={e => setSearch(e.target.value)}
    />
  );
  const exportBtn = (
    <button
      className="cx-btn s-pos__export"
      onClick={() => exportPortfolioCSV(holdings)}
      title={t('export_backup')}
      aria-label={isMobile ? t('export_csv_btn') : undefined}
    >
      <Download size={13} strokeWidth={2} aria-hidden="true" />
      {!isMobile && t('export_csv_btn')}
    </button>
  );
  const shareBtn = (
    <button
      type="button"
      className="cx-btn s-pos__share"
      onClick={() => setShareOpen(true)}
      title={t('share_card')}
      aria-label={isMobile ? t('share_card') : undefined}
    >
      <Share2 size={13} strokeWidth={2} aria-hidden="true" />
      {!isMobile && t('share_card')}
    </button>
  );

  const chips_ = (
    <div className="s-pos__chips-wrap"><div className="cx-seg s-pos__chips">
      {[
        ['all', t('filter_all'), null],
        ['gain_day', t('filter_gain_day'), TrendingUp],
        ['loss_day', t('filter_loss_day'), TrendingDown],
        ['gain', t('filter_gain'), TrendingUp],
        ['loss', t('filter_loss'), TrendingDown],
        ['stock', t('filter_stocks'), Building2],
        ['etf', t('filter_etfs'), Layers],
      ].map(([v, l, Icon]) => (
        <button
          key={v}
          aria-pressed={filterChip === v}
          className={`cx-seg__btn${filterChip === v ? ' cx-seg__btn--on' : ''}`}
          onClick={() => { setFilterChip(v); setCursor(-1); }}
        >
          {filterChip === v && <SlideMark id="positions-filter" />}
          {Icon && <Icon size={12} strokeWidth={1.9} aria-hidden="true" />}
          {l}
        </button>
      ))}
    </div></div>
  );

  const summary = <FilterSummary shown={allRows.length} total={holdings.length} filters={[search, filterChip === 'all' ? '' : t(({ gain_day: 'filter_gain_day', loss_day: 'filter_loss_day', gain: 'filter_gain', loss: 'filter_loss', stock: 'filter_stocks', etf: 'filter_etfs' })[filterChip])]} onClear={() => { setSearch(''); setFilterChip('all'); }} />;
  if (isMobile) {
    return (
      <section className="cx-panel">
        <header className="cx-panel__head">
          <h2 className="cx-panel__title">{t('nav_positions')} · {allRows.length}</h2>
          <div className="u-row" style={{ gap: 'var(--s-2)' }}>
            {shareBtn}
            {exportBtn}
          </div>
        </header>
        <div className="cx-panel__body u-stack">
          {searchField}
          {chips_}
          {(search || filterChip !== 'all') && summary}
          {rows.length === 0 && <EmptyState compact title={t('workspace_no_results')} hint={t('no_matches_hint')} />}
          <div className="s-pos__mobile-sort">
            <select className="cx-input" aria-label={t('default_sort')} value={sort.key} onChange={e => setSort(s => ({ ...s, key: e.target.value }))}>
              {COLUMNS.map(c => <option key={c.key} value={c.key}>{t(c.labelKey)}</option>)}
            </select>
            <button type="button" className="cx-btn" aria-label={t('sort_direction')} onClick={() => setSort(s => ({ ...s, dir: s.dir === 'asc' ? 'desc' : 'asc' }))}>{sort.dir === 'asc' ? '↑' : '↓'}</button>
          </div>
          {pagination}
          <div className="h-list">
          {rows.map(h => {
            const id = h.isin || h.name;
            return (
              // Cards glide to their new place when sorting or filtering.
              <motion.div key={id} layout="position" layoutDependency={`${order}#${expanded}`} transition={SNAP}>
                <HoldingCard
                  h={h}
                  totalValue={metrics.totalValue}
                  isExpanded={expanded === id}
                  onToggle={() => setExpanded(expanded === id ? null : id)}
                  onEdit={setEditingHolding}
                  onDelete={setDeletingHolding}
                />
              </motion.div>
            );
          })}
          </div>
        </div>

        <EditPositionModal
          open={!!editingHolding}
          holding={editingHolding}
          onClose={() => setEditingHolding(null)}
          onSave={fields => {
            if (editingHolding) {
              const id = editingHolding.isin || editingHolding.wkn || editingHolding.name;
              return updateHolding?.(id, fields);
            }
          }}
        />

        <Dialog
          open={!!deletingHolding}
          onClose={() => setDeletingHolding(null)}
          title={t('delete_position')}
        >
          <div className="u-stack" style={{ gap: 'var(--s-4)' }}>
            <p style={{ color: 'var(--ink-2)', fontSize: 'var(--text-sm)', margin: 0 }}>
              {t('delete_position_msg')}: <strong>{deletingHolding?.name}</strong>?
            </p>
            <div className="u-row" style={{ justifyContent: 'flex-end', gap: 'var(--s-2)' }}>
              <button type="button" className="cx-btn" onClick={() => setDeletingHolding(null)}>
                {t('cancel')}
              </button>
              <button
                type="button"
                className="cx-btn cx-btn--danger"
                onClick={() => {
                  if (deletingHolding) {
                    const id = deletingHolding.isin || deletingHolding.wkn || deletingHolding.name;
                    deleteHolding?.(id);
                    setDeletingHolding(null);
                  }
                }}
              >
                {t('delete')}
              </button>
            </div>
          </div>
        </Dialog>

        <ShareCardModal open={shareOpen} onClose={() => setShareOpen(false)} />
      </section>
    );
  }

  return (
    <section className="cx-panel s-pos">
      <header className="cx-panel__head">
        <h2 className="cx-panel__title">{t('nav_positions')} · {allRows.length}</h2>
        <div className="s-pos__actions">
          {searchField}
          {shareBtn}
          {exportBtn}
        </div>
      </header>
      <div className="s-pos__toolbar">{chips_}</div>

      {rows.length === 0 && <EmptyState compact title={t('workspace_no_results')} hint={t('no_matches_hint')} />}
      {summary}
      <div className="cx-panel__body cx-panel__body--flush u-scroll-x" role="region" aria-label={t('nav_positions')} tabIndex={0}>
        <table ref={tableRef} className="cx-table s-pos__table">
          <thead>
            <tr>
              {COLUMNS.map(c => (
                <th
                  key={c.key}
                  className={`is-sortable${c.num ? ' is-num' : ''}${c.key === 'symbol' ? ' s-pos__symbol' : ''}`}
                  aria-sort={sort.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
                >
                  <button type="button" className="s-pos__sort" onClick={() => toggleSort(c.key)}>
                    {t(c.labelKey)}
                    <span className="cx-sort" aria-hidden="true">{sort.key === c.key ? (sort.dir === 'asc' ? '↑' : '↓') : ''}</span>
                  </button>
                </th>
              ))}
              <th className="s-pos__col-actions" style={{ width: '64px' }}><span className="sr-only">{t('actions')}</span></th>
            </tr>
          </thead>

          <tbody>
            {rows.map((h, i) => {
              const id = h.isin || h.name;
              return (
                <PositionRow
                  key={id}
                  h={h}
                  index={i}
                  order={order}
                  isSelected={selected === id}
                  isCursor={cursor === i}
                  flash={flashClass(updatedKeys.get(id))}
                  totalValue={metrics.totalValue}
                  fmt={fmt}
                  onSelect={setSelected}
                  onCursor={setCursor}
                  onEdit={setEditingHolding}
                  onDelete={setDeletingHolding}
                />
              );
            })}
          </tbody>

          <tfoot>
            <tr>
              <td>{t('total_row')}</td><td className="s-pos__symbol" /><td colSpan={2} />
              <td className="is-num num" data-private>{fmt(metrics.totalValue)}</td>
              <td className="is-num num">{fmtPercent(100, 1)}</td>
              <td className={`is-num num ${dirClass(metrics.totalGainEur)}`} data-private>{signed(metrics.totalGainEur, fmt)}</td>
              <td className={`is-num num ${dirClass(metrics.totalGainPct)}`}>{signedPct(metrics.totalGainPct)}</td>
              <td className={`is-num num ${dirClass(metrics.dayChangePct)}`}>{signedPct(metrics.dayChangePct)}</td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
      {pagination}

      <EditPositionModal
        open={!!editingHolding}
        holding={editingHolding}
        onClose={() => setEditingHolding(null)}
        onSave={fields => {
          if (editingHolding) {
            const id = editingHolding.isin || editingHolding.wkn || editingHolding.name;
            return updateHolding?.(id, fields);
          }
        }}
      />

      <Dialog
        open={!!deletingHolding}
        onClose={() => setDeletingHolding(null)}
        title={t('delete_position')}
      >
        <div className="u-stack" style={{ gap: 'var(--s-4)' }}>
          <p style={{ color: 'var(--ink-2)', fontSize: 'var(--text-sm)', margin: 0 }}>
            {t('delete_position_msg')}: <strong>{deletingHolding?.name}</strong>?
          </p>
          <div className="u-row" style={{ justifyContent: 'flex-end', gap: 'var(--s-2)' }}>
            <button type="button" className="cx-btn" onClick={() => setDeletingHolding(null)}>
              {t('cancel')}
            </button>
            <button
              type="button"
              className="cx-btn cx-btn--danger"
              onClick={() => {
                if (deletingHolding) {
                  const id = deletingHolding.isin || deletingHolding.wkn || deletingHolding.name;
                  deleteHolding?.(id);
                  setDeletingHolding(null);
                }
              }}
            >
              {t('delete')}
            </button>
          </div>
        </div>
      </Dialog>

      <ShareCardModal open={shareOpen} onClose={() => setShareOpen(false)} />
    </section>
  );
}
