import { useState, useMemo, useRef, useEffect } from 'react';
import DonutChart from './DonutChart';
import { eur, safe, fmtLabel, maskStyle } from '../lib/utils';
import { useFmt } from '../context/CurrencyCtx';
import { useLang } from '../context/LangCtx';
import { ChevronRight, X } from 'lucide-react';
import { getRegionalBreakdown, countryFromISIN, sectorFromName, ETF_DOMICILE } from '../lib/market';
import { usePlatformHook } from './NavTabs';
import { usePrivacy } from '../context/PrivacyCtx';

const BLUE_PALETTE = ['#0A2540', '#0033aa', '#0052CC', '#0066FF', '#4CB3FF', '#99DDFF', '#E5F5FF'];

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

function AssetLogo({ label, domain }) {
  const [err, setErr] = useState(false);
  const src = domain ? `https://www.google.com/s2/favicons?sz=64&domain=${domain}` : null;
  if (!src || err) return <div className="asset-logo-fallback">{label.charAt(0).toUpperCase()}</div>;
  return <img src={src} className="asset-logo-img" alt="" width="40" height="40" onError={() => setErr(true)} />;
}

export default function AssetAllocationCard({ holdings, totalValue }) {
  const T = useLang();
  const fmt = useFmt();
  const { isPrivacyMode } = usePrivacy();
  const plat = usePlatformHook();
  const isMobile = plat === 'mobile';
  
  const [activeTab, setActiveTab] = useState('type');
  const [isOpen, setIsOpen] = useState(false);
  
  const tabs = [
    { id: 'type', label: T('type') },
    { id: 'positions', label: T('positions') },
    { id: 'regions', label: T('regions') },
    { id: 'sectors', label: T('sectors') }
  ];

  const { chartSegments, allSegments } = useMemo(() => {
    if (!holdings || !holdings.length) return { chartSegments: [], allSegments: [] };
    let grouped = {};
    const getDomain = (name) => {
      const n = name.toLowerCase();
      const domains = { ishares:'ishares.com', vanguard:'vanguard.com', amundi:'amundi.com', apple:'apple.com', sap:'sap.com', microsoft:'microsoft.com', nvidia:'nvidia.com', xpeng:'xiaopeng.com', riot:'riotplatforms.com', google:'google.com', alphabet:'google.com', amazon:'amazon.com', tesla:'tesla.com', meta:'meta.com' };
      for (const [k, v] of Object.entries(domains)) { if (n.includes(k)) return v; }
      return null;
    };

    if (activeTab === 'type') {
      holdings.forEach(h => {
        const k = classifyType(h, T);
        if (!grouped[k]) grouped[k] = { val: 0, gain: 0, domain: null };
        grouped[k].val += safe(h.value); grouped[k].gain += safe(h.gainEur);
      });
    } else if (activeTab === 'positions') {
      holdings.forEach(h => { 
        const k = h.name;
        if (!grouped[k]) grouped[k] = { val: 0, gain: 0, domain: getDomain(h.name) };
        grouped[k].val += safe(h.value); grouped[k].gain += safe(h.gainEur);
      });
    } else if (activeTab === 'regions') {
      holdings.forEach(h => {
        const v = safe(h.value), g = safe(h.gainEur), country = countryFromISIN(h.isin || ''), breakdown = getRegionalBreakdown(h.name, country);
        Object.entries(breakdown).forEach(([reg, pct]) => {
          if (!grouped[reg]) grouped[reg] = { val: 0, gain: 0, domain: null };
          grouped[reg].val += (v * pct); grouped[reg].gain += (g * pct);
        });
      });
    } else if (activeTab === 'sectors') {
      holdings.forEach(h => {
        const sector = sectorFromName(h.name) || 'Other';
        if (!grouped[sector]) grouped[sector] = { val: 0, gain: 0, domain: null };
        grouped[sector].val += safe(h.value); grouped[sector].gain += safe(h.gainEur);
      });
    }

    const sorted = Object.entries(grouped).sort((a,b) => b[1].val - a[1].val);
    const all = sorted.map(([k, d], i) => ({
      label: fmtLabel(k, T), val: d.val, gain: d.gain, domain: d.domain, pct: totalValue > 0 ? (d.val / totalValue) * 100 : 0, color: BLUE_PALETTE[Math.min(i, BLUE_PALETTE.length - 1)]
    }));

    const limit = 6;
    const top = all.slice(0, limit);
    const otherVal = all.slice(limit).reduce((s, x) => s + x.val, 0);
    const otherGain = all.slice(limit).reduce((s, x) => s + x.gain, 0);
    const chart = [...top];
    if (otherVal > 0) chart.push({ label: T('r_others'), val: otherVal, gain: otherGain, domain: null, pct: (otherVal / totalValue) * 100, color: '#E5F5FF' });

    return { chartSegments: chart, allSegments: all };
  }, [holdings, activeTab, totalValue, T]);

  // Handle ESC key to close
  useEffect(() => {
    const fn = (e) => { if (e.key === 'Escape') setIsOpen(false); };
    if (isOpen) window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [isOpen]);

  // Lock scroll when open
  useEffect(() => {
    if (isOpen) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  return (
    <>
      <div className="card donut-card" style={{ display: 'flex', flexDirection: 'column' }}>
        <div className="card-header-row" style={{ padding: isMobile ? '16px 20px 0' : '24px 24px 0' }}>
          <span className="dash-title" style={{ fontSize: isMobile ? 15 : 16 }}>{T('alloc_lbl')}</span>
          <button
            className="card-header-link"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setIsOpen(true); }}
          >
            {T('view_details')}
            <ChevronRight size={12} strokeWidth={2.5} />
          </button>
        </div>

        <div style={{ padding: isMobile ? '0 16px 24px' : '0 24px 32px', flex: 1, display: 'flex', flexDirection: 'column' }}>
          <div style={{ marginTop: isMobile ? 10 : 20, marginBottom: isMobile ? 30 : 40, display: 'flex', justifyContent: 'center' }}>
            <DonutChart segments={chartSegments} totalValue={totalValue} size={isMobile ? 220 : 280} />
          </div>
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

      {/* NEW IMMERSIVE VIEW DETAILS MODAL */}
      <div className={`details-overlay ${isOpen ? 'details-overlay--open' : ''}`} onClick={() => setIsOpen(false)}>
        <div className="details-sheet" onClick={e => e.stopPropagation()}>
          <div className="details-header">
            <span className="details-title">{T('alloc_lbl')}</span>
            <button className="details-close" onClick={() => setIsOpen(false)}>
              <X size={20} strokeWidth={2.5} />
            </button>
          </div>

          <div className="details-tabs">
            {tabs.map(t => (
              <button 
                key={t.id} 
                className={`details-tab ${activeTab === t.id ? 'details-tab--active' : ''}`}
                onClick={() => setActiveTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="details-content">
            <div className="details-visual">
              <DonutChart segments={allSegments.slice(0, 10)} totalValue={totalValue} size={isMobile ? 260 : 400} strokeWidth={isMobile ? 28 : 40} />
            </div>
            
            <div className="details-list-wrap">
              <div className="alloc-detail-list">
                {allSegments.map((seg) => {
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
                          <div className="adr-fill" style={{ width: `${seg.pct}%` }} />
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
          </div>
        </div>
      </div>
    </>
  );
}
