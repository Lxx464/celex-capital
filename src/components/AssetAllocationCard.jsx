/**
 * AssetAllocationCard — Celex Strategy v2
 * Drop-in replacement for the existing AssetAllocationCard.jsx
 *
 * What's new vs. v1:
 *  • DS semantic color palette instead of the blue ramp
 *  • Stacked weight bar in the compact card view
 *  • Class summary tiles (ETF / Stock / Crypto) in the detail modal
 *  • Fully sortable positions table when the Positions tab is active
 *  • maskStyle applied correctly (merged, never doubled)
 */

import { useState, useMemo, useEffect } from 'react';
import DonutChart from './DonutChart';
import { safe, fmtLabel, maskStyle, fmtPct } from '../lib/utils';
import { useFmt } from '../context/CurrencyCtx';
import { useLang } from '../context/LangCtx';
import { ChevronRight, X } from 'lucide-react';
import { getRegionalBreakdown, countryFromISIN, sectorFromName, ETF_DOMICILE } from '../lib/market';
import { usePlatformHook } from './NavTabs';
import { usePrivacy } from '../context/PrivacyCtx';

// ─────────────────────────────────────────────
// DS semantic palette  (replaces BLUE_PALETTE)
// ─────────────────────────────────────────────
const CLASS_COLOR = {
  etf:    '#6E8BFF',   // signal blue
  stock:  '#34D88E',   // up green
  crypto: '#FFCB57',   // warning amber
};
// General palette for Regions / Sectors (7 steps, DS-harmonised)
const DS_PALETTE = [
  '#34D88E', '#6E8BFF', '#FFCB57', '#FF5C61',
  '#C9BFA8', '#57F0A8', '#8BA0FF',
];

// ─────────────────────────────────────────────
// Classification helpers (unchanged logic)
// ─────────────────────────────────────────────
const CRYPTO_NAMES = ['bitcoin','ethereum','crypto','solana','cardano','ripple','dogecoin','litecoin','polkadot','chainlink'];
const CRYPTO_SYMS  = ['btc-usd','eth-usd','sol-usd','ada-usd','xrp-usd','doge-usd','ltc-usd'];
const ETF_NAMES    = ['etf','etp','ucits','ishares','vanguard','xtrackers','amundi','lyxor','invesco','wisdomtree','spdr','msci','stoxx'];

function classifyType(h, T) {
  const name = (h.name || '').toLowerCase();
  const type = (h.type || '').toLowerCase();
  const isin = (h.isin || '').toUpperCase();
  const sym  = (h.liveSymbol || h.wkn || '').toLowerCase();
  if (CRYPTO_NAMES.some(k => name.includes(k)) || CRYPTO_SYMS.some(k => sym.includes(k))) return T('asset_crypto');
  if (ETF_NAMES.some(k => name.includes(k)) || type === 'etf' || ETF_DOMICILE.has(isin.slice(0, 2))) return T('asset_etf');
  return T('asset_stock');
}

function classKey(label, T) {
  if (label === T('asset_etf'))    return 'etf';
  if (label === T('asset_crypto')) return 'crypto';
  return 'stock';
}

// ─────────────────────────────────────────────
// AssetLogo (unchanged)
// ─────────────────────────────────────────────
function AssetLogo({ label, domain }) {
  const [err, setErr] = useState(false);
  const src = domain ? `https://www.google.com/s2/favicons?sz=64&domain=${domain}` : null;
  if (!src || err) return <div className="asset-logo-fallback">{label.charAt(0).toUpperCase()}</div>;
  return <img src={src} className="asset-logo-img" alt="" width="40" height="40" onError={() => setErr(true)} />;
}

// ─────────────────────────────────────────────
// Stacked weight bar (compact card, new)
// ─────────────────────────────────────────────
function WeightBar({ holdings, totalValue, T }) {
  const byType = useMemo(() => {
    const m = {};
    holdings.forEach(h => {
      const type = classifyType(h, T);
      m[type] = (m[type] || 0) + safe(h.value);
    });
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [holdings, T]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
      {/* bar */}
      <div style={{ display: 'flex', height: 5, borderRadius: 999, overflow: 'hidden', gap: 2 }}>
        {byType.map(([type, val]) => {
          const ck    = classKey(type, T);
          const color = CLASS_COLOR[ck] || DS_PALETTE[0];
          const flex  = totalValue > 0 ? val / totalValue : 0;
          return (
            <div key={type}
              style={{ flex, background: color, borderRadius: 999, minWidth: 4, transition: 'flex 600ms cubic-bezier(0.16,1,0.3,1)' }}
              title={`${type}: ${(flex * 100).toFixed(1)}%`}
            />
          );
        })}
      </div>
      {/* labels */}
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
        {byType.map(([type, val]) => {
          const ck  = classKey(type, T);
          const pct = totalValue > 0 ? (val / totalValue) * 100 : 0;
          return (
            <div key={type} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 6, height: 6, borderRadius: 2, background: CLASS_COLOR[ck] || DS_PALETTE[0], display: 'inline-block', flexShrink: 0 }} />
              <span style={{ fontSize: 11, color: 'var(--text-tertiary)', fontFamily: 'var(--font-sans)' }}>{type}</span>
              <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>{pct.toFixed(0)}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Class summary tiles (detail modal header, new)
// ─────────────────────────────────────────────
function ClassTiles({ holdings, totalValue, T, fmt, isPrivacyMode }) {
  const types = useMemo(() => {
    const m = {};
    holdings.forEach(h => {
      const type = classifyType(h, T);
      if (!m[type]) m[type] = { value: 0, gain: 0, count: 0 };
      m[type].value += safe(h.value);
      m[type].gain  += safe(h.gainEur);
      m[type].count++;
    });
    return Object.entries(m).sort((a, b) => b[1].value - a[1].value);
  }, [holdings, T]);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(types.length, 4)}, 1fr)`, gap: 10, marginBottom: 4 }}>
      {types.map(([type, d]) => {
        const ck    = classKey(type, T);
        const color = CLASS_COLOR[ck] || DS_PALETTE[0];
        const pct   = totalValue > 0 ? (d.value / totalValue) * 100 : 0;
        const up    = d.gain >= 0;
        return (
          <div key={type} style={{
            background: 'var(--surface-card)',
            border: '1px solid var(--border)',
            borderRadius: 16, padding: '14px 16px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.10em', color, fontFamily: 'var(--font-sans)', textTransform: 'uppercase' }}>{type}</span>
              <span style={{ fontSize: 10, color: 'var(--text-tertiary)', fontFamily: 'var(--font-sans)' }}>{d.count} pos.</span>
            </div>
            <div style={{ ...maskStyle(isPrivacyMode), fontSize: 18, fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums', marginBottom: 2 }}>
              {fmt(d.value)}
            </div>
            <div style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-tertiary)', marginBottom: 10 }}>
              {pct.toFixed(1)}%
            </div>
            {/* mini weight bar */}
            <div style={{ height: 2, background: 'var(--border-subtle)', borderRadius: 999, marginBottom: 8 }}>
              <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 999 }} />
            </div>
            <div style={{ ...maskStyle(isPrivacyMode), fontSize: 11, fontFamily: 'var(--font-mono)', fontWeight: 600, color: up ? 'var(--up)' : 'var(--down)' }}>
              {up ? '+' : ''}{fmt(d.gain)}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────
// Sortable positions table (new)
// ─────────────────────────────────────────────
function PositionsTable({ holdings, totalValue, T, fmt, isPrivacyMode }) {
  const [sort, setSort] = useState({ key: 'value', dir: -1 });
  const toggle = key => setSort(s => s.key === key ? { key, dir: -s.dir } : { key, dir: -1 });

  const rows = useMemo(() => {
    const FMAP = {
      value:   h => safe(h.value),
      gain:    h => safe(h.gainEur),
      gainPct: h => safe(h.gainPct),
      qty:     h => safe(h.qty),
    };
    return [...holdings].sort((a, b) => {
      const fn = FMAP[sort.key];
      return fn ? (fn(b) - fn(a)) * sort.dir : 0;
    });
  }, [holdings, sort]);

  const maxVal = Math.max(...holdings.map(h => safe(h.value)), 1);

  const thBase = {
    padding: '10px 12px', fontSize: 10, fontWeight: 500, letterSpacing: '0.10em',
    textTransform: 'uppercase', fontFamily: 'var(--font-sans)',
    borderBottom: '1px solid var(--border)',
    background: 'var(--glass-1)', whiteSpace: 'nowrap',
  };
  const SortTH = ({ k, label, right }) => (
    <th onClick={() => toggle(k)} style={{ ...thBase, textAlign: right ? 'right' : 'left', cursor: 'pointer', userSelect: 'none', color: sort.key === k ? 'var(--text-secondary)' : 'var(--text-tertiary)' }}>
      {label}{sort.key === k ? (sort.dir === -1 ? ' ↓' : ' ↑') : ''}
    </th>
  );
  const StaticTH = ({ label, right }) => (
    <th style={{ ...thBase, textAlign: right ? 'right' : 'left', color: 'var(--text-tertiary)' }}>{label}</th>
  );

  const totalGain  = holdings.reduce((s, h) => s + safe(h.gainEur), 0);
  const totalCost  = holdings.reduce((s, h) => s + safe(h.buyCost), 0);
  const totalGainPct = totalCost > 0 ? (totalGain / totalCost) * 100 : 0;

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 680 }}>
        <thead>
          <tr>
            <StaticTH label="Position" />
            <StaticTH label="Type" />
            <SortTH k="qty" label="Qty" right />
            <StaticTH label="Avg buy" right />
            <StaticTH label="Price" right />
            <SortTH k="value" label="Value" right />
            <StaticTH label="Weight" right />
            <SortTH k="gain" label="Unreal. P&L" right />
            <SortTH k="gainPct" label="%" right />
          </tr>
        </thead>
        <tbody>
          {rows.map((h, idx) => {
            const type  = classifyType(h, T);
            const ck    = classKey(type, T);
            const color = CLASS_COLOR[ck] || DS_PALETTE[0];
            const pct   = totalValue > 0 ? (safe(h.value) / totalValue) * 100 : 0;
            const barW  = (safe(h.value) / maxVal) * 100;
            const up    = safe(h.gainEur) >= 0;
            const isLast = idx === rows.length - 1;

            return (
              <tr key={`${h.name}-${idx}`} className="alloc-pos-row" style={{
                borderBottom: !isLast ? '1px solid var(--border-subtle)' : 'none',
              }}>
                {/* Name */}
                <td style={{ padding: '12px 12px', minWidth: 160 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)', lineHeight: 1.3 }}>{h.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-tertiary)', fontFamily: 'var(--font-sans)', marginTop: 1 }}>{h.isin || h.wkn || '—'}</div>
                </td>

                {/* Type badge */}
                <td style={{ padding: '12px 12px' }}>
                  <span style={{ display: 'inline-block', padding: '3px 10px', borderRadius: 999, background: 'var(--glass-2)', fontSize: 11, fontWeight: 500, color, fontFamily: 'var(--font-sans)' }}>{type}</span>
                </td>

                {/* Qty */}
                <td style={{ padding: '12px 12px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--text-secondary)' }}>{h.qty}</td>

                {/* Avg buy */}
                <td style={{ padding: '12px 12px', textAlign: 'right' }}>
                  <span style={{ ...maskStyle(isPrivacyMode), fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--text-secondary)' }}>{fmt(h.buyPrice)}</span>
                </td>

                {/* Current price */}
                <td style={{ padding: '12px 12px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--text-primary)' }}>{fmt(h.price)}</td>

                {/* Market value */}
                <td style={{ padding: '12px 12px', textAlign: 'right' }}>
                  <span style={{ ...maskStyle(isPrivacyMode), fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{fmt(h.value)}</span>
                </td>

                {/* Weight + relative bar */}
                <td style={{ padding: '12px 12px', textAlign: 'right', minWidth: 110 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 5 }}>
                    <span style={{ ...maskStyle(isPrivacyMode), fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>{pct.toFixed(1)}%</span>
                    <div style={{ position: 'relative', height: 3, width: 80, background: 'var(--border)', borderRadius: 999 }}>
                      <div style={{ position: 'absolute', left: 0, top: 0, height: '100%', width: `${barW}%`, background: color, borderRadius: 999 }} />
                    </div>
                  </div>
                </td>

                {/* Unrealized P&L */}
                <td style={{ padding: '12px 12px', textAlign: 'right' }}>
                  <span style={{ ...maskStyle(isPrivacyMode), fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 700, color: up ? 'var(--up)' : 'var(--down)' }}>
                    {up ? '+' : ''}{fmt(safe(h.gainEur))}
                  </span>
                </td>

                {/* P&L % */}
                <td style={{ padding: '12px 12px', textAlign: 'right' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600, color: up ? 'var(--up)' : 'var(--down)' }}>{fmtPct(safe(h.gainPct))}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr style={{ borderTop: '1px solid var(--border)' }}>
            <td colSpan={5} style={{ padding: '11px 12px', fontSize: 10, fontWeight: 600, color: 'var(--text-tertiary)', letterSpacing: '0.10em', textTransform: 'uppercase', fontFamily: 'var(--font-sans)' }}>Total</td>
            <td style={{ padding: '11px 12px', textAlign: 'right' }}>
              <span style={{ ...maskStyle(isPrivacyMode), fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{fmt(totalValue)}</span>
            </td>
            <td style={{ padding: '11px 12px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>100.0%</td>
            <td style={{ padding: '11px 12px', textAlign: 'right' }}>
              <span style={{ ...maskStyle(isPrivacyMode), fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 700, color: totalGain >= 0 ? 'var(--up)' : 'var(--down)' }}>
                {totalGain >= 0 ? '+' : ''}{fmt(totalGain)}
              </span>
            </td>
            <td style={{ padding: '11px 12px', textAlign: 'right' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600, color: totalGainPct >= 0 ? 'var(--up)' : 'var(--down)' }}>{fmtPct(totalGainPct)}</span>
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

// ─────────────────────────────────────────────
// Main export
// ─────────────────────────────────────────────
export default function AssetAllocationCard({ holdings, totalValue }) {
  const T            = useLang();
  const fmt          = useFmt();
  const { isPrivacyMode } = usePrivacy();
  const plat         = usePlatformHook();
  const isMobile     = plat === 'mobile';

  const [activeTab, setActiveTab] = useState('type');
  const [isOpen,    setIsOpen]    = useState(false);

  const tabs = [
    { id: 'type',      label: T('type')      },
    { id: 'positions', label: T('positions') },
    { id: 'regions',   label: T('regions')   },
    { id: 'sectors',   label: T('sectors')   },
  ];

  // Compute segments for all tabs (DS-colored)
  const { chartSegments, allSegments } = useMemo(() => {
    if (!holdings || !holdings.length) return { chartSegments: [], allSegments: [] };

    const getDomain = name => {
      const n = name.toLowerCase();
      const map = { ishares:'ishares.com', vanguard:'vanguard.com', amundi:'amundi.com', apple:'apple.com', sap:'sap.com', microsoft:'microsoft.com', nvidia:'nvidia.com', google:'google.com', alphabet:'google.com', amazon:'amazon.com', tesla:'tesla.com', meta:'meta.com' };
      for (const [k, v] of Object.entries(map)) if (n.includes(k)) return v;
      return null;
    };

    let grouped = {};

    if (activeTab === 'type') {
      holdings.forEach(h => {
        const k = classifyType(h, T);
        if (!grouped[k]) grouped[k] = { val: 0, gain: 0, domain: null };
        grouped[k].val  += safe(h.value);
        grouped[k].gain += safe(h.gainEur);
      });
    } else if (activeTab === 'positions') {
      holdings.forEach(h => {
        const k = h.name;
        if (!grouped[k]) grouped[k] = { val: 0, gain: 0, domain: getDomain(h.name) };
        grouped[k].val  += safe(h.value);
        grouped[k].gain += safe(h.gainEur);
      });
    } else if (activeTab === 'regions') {
      holdings.forEach(h => {
        const v = safe(h.value), g = safe(h.gainEur);
        const country   = countryFromISIN(h.isin || '');
        const breakdown = getRegionalBreakdown(h.name, country);
        Object.entries(breakdown).forEach(([reg, pct]) => {
          if (!grouped[reg]) grouped[reg] = { val: 0, gain: 0, domain: null };
          grouped[reg].val  += v * pct;
          grouped[reg].gain += g * pct;
        });
      });
    } else if (activeTab === 'sectors') {
      holdings.forEach(h => {
        const sector = sectorFromName(h.name) || 'Other';
        if (!grouped[sector]) grouped[sector] = { val: 0, gain: 0, domain: null };
        grouped[sector].val  += safe(h.value);
        grouped[sector].gain += safe(h.gainEur);
      });
    }

    const sorted = Object.entries(grouped).sort((a, b) => b[1].val - a[1].val);
    const all = sorted.map(([k, d], i) => ({
      label:  fmtLabel(k, T),
      val:    d.val,
      gain:   d.gain,
      domain: d.domain,
      pct:    totalValue > 0 ? (d.val / totalValue) * 100 : 0,
      // Type tab gets semantic color; others get the DS palette
      color:  activeTab === 'type'
        ? (CLASS_COLOR[classKey(k, T)] || DS_PALETTE[i % DS_PALETTE.length])
        : DS_PALETTE[i % DS_PALETTE.length],
    }));

    const limit   = 6;
    const top     = all.slice(0, limit);
    const restVal = all.slice(limit).reduce((s, x) => s + x.val,  0);
    const restGn  = all.slice(limit).reduce((s, x) => s + x.gain, 0);
    const chart   = [...top];
    if (restVal > 0) chart.push({ label: T('r_others'), val: restVal, gain: restGn, domain: null, pct: (restVal / totalValue) * 100, color: '#4A4540' });

    return { chartSegments: chart, allSegments: all };
  }, [holdings, activeTab, totalValue, T]);

  // ESC to close
  useEffect(() => {
    const fn = e => { if (e.key === 'Escape') setIsOpen(false); };
    if (isOpen) window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [isOpen]);

  // Scroll lock
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  // ── Compact card ────────────────────────────
  return (
    <>
      <div className="card donut-card" style={{ display: 'flex', flexDirection: 'column' }}>
        <div className="card-header-row" style={{ padding: isMobile ? '16px 20px 0' : '24px 24px 0' }}>
          <span className="dash-title" style={{ fontSize: isMobile ? 15 : 16 }}>{T('alloc_lbl')}</span>
          <button
            className="card-header-link"
            onClick={e => { e.preventDefault(); e.stopPropagation(); setIsOpen(true); }}
          >
            {T('view_details')}
            <ChevronRight size={12} strokeWidth={2.5} />
          </button>
        </div>

        <div style={{ padding: isMobile ? '12px 16px 20px' : '12px 24px 28px', flex: 1, display: 'flex', flexDirection: 'column', gap: isMobile ? 16 : 20 }}>
          {/* Weight bar — new */}
          <WeightBar holdings={holdings} totalValue={totalValue} T={T} />

          {/* Donut */}
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <DonutChart segments={chartSegments} totalValue={totalValue} size={isMobile ? 200 : 260} />
          </div>

          {/* Legend */}
          <div className="donut-legend">
            {chartSegments.map(seg => (
              <div className="donut-leg-item" key={seg.label}>
                <div className="donut-leg-dot" style={{ background: seg.color }} />
                <span className="donut-leg-label">{seg.label} • {seg.pct.toFixed(1)}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Detail modal ───────────────────────── */}
      <div
        className={`details-overlay ${isOpen ? 'details-overlay--open' : ''}`}
        onClick={() => setIsOpen(false)}
      >
        <div className="details-sheet" onClick={e => e.stopPropagation()}>

          {/* Header */}
          <div className="details-header">
            <span className="details-title">{T('alloc_lbl')}</span>
            <button className="details-close" onClick={() => setIsOpen(false)} aria-label="Schließen">
              <X size={20} strokeWidth={2.5} />
            </button>
          </div>

          {/* Class summary tiles — new */}
          <div style={{ padding: isMobile ? '0 16px 4px' : '0 28px 4px' }}>
            <ClassTiles holdings={holdings} totalValue={totalValue} T={T} fmt={fmt} isPrivacyMode={isPrivacyMode} />
          </div>

          {/* Tabs */}
          <div className="details-tabs">
            {tabs.map(tab => (
              <button
                key={tab.id}
                className={`details-tab ${activeTab === tab.id ? 'details-tab--active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Content */}
          <div className="details-content">
            {activeTab === 'positions' ? (
              /* Sortable positions table */
              <div style={{ padding: isMobile ? '0 4px' : '0 4px', width: '100%' }}>
                <PositionsTable
                  holdings={holdings}
                  totalValue={totalValue}
                  T={T}
                  fmt={fmt}
                  isPrivacyMode={isPrivacyMode}
                />
              </div>
            ) : (
              /* Donut + list for Type / Regions / Sectors */
              <>
                <div className="details-visual">
                  <DonutChart
                    segments={allSegments.slice(0, 10)}
                    totalValue={totalValue}
                    size={isMobile ? 260 : 400}
                    strokeWidth={isMobile ? 28 : 40}
                  />
                </div>
                <div className="details-list-wrap">
                  <div className="alloc-detail-list">
                    {allSegments.map(seg => {
                      const up = seg.gain >= 0;
                      return (
                        <div className="alloc-detail-row" key={seg.label}>
                          <div className="adr-dot" style={{ background: seg.color }} />
                          <div className="adr-logo-wrap">
                            <AssetLogo label={seg.label} domain={seg.domain} />
                          </div>
                          <div className="adr-center">
                            <div className="adr-name">{seg.label}</div>
                            <div className="adr-track">
                              <div className="adr-fill" style={{ width: `${seg.pct}%`, background: seg.color }} />
                            </div>
                          </div>
                          <div className="adr-right">
                            <div className="adr-pct">{seg.pct.toFixed(2)} %</div>
                            <div className={`adr-gain ${up ? 'up' : 'dn'}`} style={maskStyle(isPrivacyMode)}>
                              {up ? '↗' : '↘'} {up ? '+' : ''}{fmt(seg.gain)}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
