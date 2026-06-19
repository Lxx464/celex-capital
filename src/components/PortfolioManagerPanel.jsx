import { useState, useEffect, useMemo } from 'react';
import { parallelMap, isinToSymbol, fetchHistory } from '../lib/market';
import { useLang } from '../context/LangCtx';
import { Copy, ArrowUp, ArrowDown } from 'lucide-react';
import { eur, safe, maskStyle } from '../lib/utils';
import { useFmt } from '../context/CurrencyCtx';
import { usePrivacy } from '../context/PrivacyCtx';
import HoldingCard from './HoldingCard';
import { usePlatformHook } from './NavTabs';

function ClickToCopy({ text, t }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = (e) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <button className="pm-copy-wrapper" onClick={handleCopy} title="Copy to clipboard">
      <span className={`pm-ticker-badge ${copied ? 'pm-ticker-badge--copied' : ''}`} style={{ minWidth: 60, display: 'inline-block' }}>
        {copied ? (t('lang') === 'de' ? 'Kopiert!' : 'Copied!') : text}
      </span>
      {!copied && (
        <Copy className="pm-copy-icon" size={12} strokeWidth={2.5} />
      )}
    </button>
  );
}

export default function PortfolioManagerPanel({ holdings, updatedKeys = new Set() }) {
  const t = useLang();
  const fmt = useFmt();
  const { isPrivacyMode } = usePrivacy();
  const [pmTab, setPmTab] = useState('bestaende');
  const [divData, setDivData] = useState({});
  const [loadingDiv, setLoadingDiv] = useState(false);

  useEffect(() => {
    if (pmTab !== 'dividenden' || !holdings || !holdings.length) return;
    let alive = true;
    setLoadingDiv(true);
    (async () => {
      const dataMap = {};
      await parallelMap(holdings, 4, async h => {
        let sym = localStorage.getItem('isin_' + (h.isin || h.name));
        if (!sym || sym === '__NONE__') {
          sym = await isinToSymbol(h.isin || h.wkn || h.name);
        }
        if (!sym || sym === '__NONE__') return;
        
        const hist = await fetchHistory(sym, '1y').catch(() => null);
        if (!hist) return;
        
        const lastDivs = hist.dividends || [];
        const hasDiv = lastDivs.length > 0 || (hist.annualDiv && hist.annualDiv > 0);
        if (!hasDiv) return;

        let freqKey = 'freq_annual';
        let freqLabel = 'Annual';
        if (lastDivs.length >= 12) { freqKey = 'freq_monthly'; freqLabel = 'Monthly'; }
        else if (lastDivs.length >= 4) { freqKey = 'freq_quarterly'; freqLabel = 'Quarterly'; }
        else if (lastDivs.length >= 2) { freqKey = 'freq_semi'; freqLabel = 'Semi-Annual'; }

        dataMap[h.isin || h.name] = {
          yield: hist.divYield * 100,
          annualRate: hist.annualDiv,
          annualTotal: safe(h.qty) * hist.annualDiv,
          freqKey,
          freq: freqLabel
        };
      });
      if (alive) {
        setDivData(dataMap);
        setLoadingDiv(false);
      }
    })();
    return () => { alive = false; };
  }, [pmTab, holdings]);
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const platform = usePlatformHook();
  const isMobile = platform === 'mobile';

  const totalValue = useMemo(() => {
    return holdings ? holdings.reduce((s, h) => s + safe(h.value), 0) : 0;
  }, [holdings]);

  const filtered = useMemo(() => {
    if (!holdings) return [];
    const q = search.toLowerCase();
    const base = !q ? holdings : holdings.filter(h =>
      (h.name||'').toLowerCase().includes(q) || (h.isin||'').toLowerCase().includes(q) || (h.wkn||'').toLowerCase().includes(q)
    );
    return [...base].sort((a,b) => b.value - a.value);
  }, [holdings, search]);

  return (
    <div className="portfolio-manager">
      <div className="dash-controls">
        <div className="cx-seg">
          <button className={`cx-seg__btn${pmTab==='bestaende'?' cx-seg__btn--active':''}`} onClick={() => setPmTab('bestaende')}>{t('bestaende')}</button>
          <button className={`cx-seg__btn${pmTab==='dividenden'?' cx-seg__btn--active':''}`} onClick={() => setPmTab('dividenden')}>{t('tab_div')}</button>
        </div>
        <div className="pm-search-wrap">
          <input
            className="cx-input"
            style={{ height: 38 }}
            type="text" 
            placeholder={t('search_hint')} 
            value={search} 
            onChange={e => setSearch(e.target.value)} 
          />
        </div>
      </div>

      {pmTab === 'bestaende' && (
        isMobile ? (
          <div className="pm-cards-wrap animate-stagger" style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
            {filtered.map(h => (
              <HoldingCard
                key={h.isin || h.name}
                h={h}
                totalValue={totalValue}
                isExpanded={expandedId === (h.isin || h.name)}
                onToggle={() => setExpandedId(expandedId === (h.isin || h.name) ? null : (h.isin || h.name))}
              />
            ))}
          </div>
        ) : (
          <div className="pm-table-wrap">
            <table className="pm-table">
              <thead>
                <tr>
                  <th className="pm-th" style={{ width: '40%' }}>{t('col_pos')}</th>
                  <th className="pm-th" style={{ width: '12%' }}>{t('col_symbol')}</th>
                  <th className="pm-th pm-th--r" style={{ width: '12%' }}>{t('col_qty')}</th>
                  <th className="pm-th pm-th--r" style={{ width: '18%' }}>{t('col_value')}</th>
                  <th className="pm-th pm-th--r" style={{ width: '18%' }}>{t('col_day_change')}</th>
                </tr>
              </thead>
              <tbody className="animate-stagger">
                {filtered.map(h => {
                  const livePct = safe(h.livePct);
                  const gainEur = safe(h.gainEur);
                  const gainPct = safe(h.gainPct);
                  const key = h.isin || h.name;
                  const isUpdated = updatedKeys.has(key);
                  const pnlUp = gainEur >= 0;

                  return (
                    <tr key={key} className="pm-row animate-fade">
                      <td className="pm-td pm-td--name">
                        {h.name}
                        <span className="pm-ticker-isin">{h.isin}</span>
                      </td>
                      <td className="pm-td pm-td--mono">
                        <ClickToCopy text={(h.liveSymbol || h.symbol || h.wkn || '—').toUpperCase()} t={t} />
                      </td>
                      <td className="pm-td pm-td--mono pm-td--r">
                        <span style={maskStyle(isPrivacyMode)}>{safe(h.qty).toFixed(2)}</span>
                      </td>
                      <td className={`pm-td pm-td--r ${isUpdated ? 'data-flash' : ''}`}>
                        <div className="pm-pnl">
                          <div className="pm-pnl__top">
                            <span style={maskStyle(isPrivacyMode)}>{fmt(h.value)}</span>
                          </div>
                          <div className={`pm-pnl__sub pm-pnl__sub--${pnlUp ? 'up' : 'dn'}`}>
                            {pnlUp ? <ArrowUp size={11} /> : <ArrowDown size={11} />}{' '}
                            <span style={maskStyle(isPrivacyMode)}>
                              {pnlUp ? '+' : ''}{fmt(gainEur)}
                            </span>{' '}
                            <span>
                              ({pnlUp ? '+' : ''}{gainPct.toFixed(1)}%)
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className={`pm-td pm-td--r ${isUpdated ? 'data-flash' : ''}`}>
                        {h.isLive ? (() => {
                          const dayChangeEur = safe(h.value) * livePct / 100;
                          const up = livePct >= 0;
                          const cls = up ? 'pm-pnl__sub--up' : 'pm-pnl__sub--dn';
                          return (
                            <div className="pm-pnl">
                              <div className={`pm-pnl__top ${cls}`}>
                                {up ? '+' : ''}{livePct.toFixed(2)}%
                              </div>
                              <div className={`pm-pnl__sub ${cls}`}>
                                <span style={maskStyle(isPrivacyMode)}>
                                  {up ? '+' : ''}{fmt(dayChangeEur)}
                                </span>
                              </div>
                            </div>
                          );
                        })() : <span style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', fontSize: 13 }}>—</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      )}
      
      {pmTab === 'dividenden' && (
        loadingDiv ? (
          <div className="tab-loading" style={{ padding: '40px 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
            <div className="ins-spinner" style={{ margin: '0 auto 12px', width: 24, height: 24, borderWidth: 2 }} />
            <span>{t('syncing_data')}</span>
          </div>
        ) : (
          <div className="pm-table-wrap animate-slide">
            <table className="pm-table">
              <thead>
                <tr>
                  <th className="pm-th" style={{ width: '40%' }}>{t('col_pos')}</th>
                  <th className="pm-th pm-th--r" style={{ width: '20%' }}>{t('col_freq')}</th>
                  <th className="pm-th pm-th--r" style={{ width: '20%' }}>{t('yield_lbl')}</th>
                  <th className="pm-th pm-th--r" style={{ width: '20%' }}>{t('col_amount')}</th>
                </tr>
              </thead>
              <tbody className="animate-stagger">
                {filtered.map(h => {
                  const key = h.isin || h.name;
                  const div = divData[key];
                  
                  return (
                    <tr key={key} className="pm-row">
                      <td className="pm-td pm-td--name">
                        {h.name}
                        <span className="pm-ticker-isin">{h.isin || h.sym || ''}</span>
                      </td>
                      <td className="pm-td pm-td--r" style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>
                        {div ? t(div.freqKey) || div.freq : '—'}
                      </td>
                      <td className="pm-td pm-td--mono pm-td--r">
                        {div && div.yield > 0 ? `${div.yield.toFixed(2)}%` : '—'}
                      </td>
                      <td className="pm-td pm-td--mono pm-td--r" style={{ fontWeight: 700 }}>
                        {div && div.annualTotal > 0 ? (
                          <span style={maskStyle(isPrivacyMode)}>{fmt(div.annualTotal)}</span>
                        ) : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      )}
    </div>
  );
}
