import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useLang } from '../context/LangCtx';
import { FileUp, Play, ArrowRight, Check, UploadCloud, ShieldCheck } from 'lucide-react';
import { parsePortfolioCSV } from '../lib/csv';
import { parallelMap, isinToSymbol, fetchBulkQuotes, setLatestEurUsd, setLatestGbpUsd, convertToEur } from '../lib/market';
import { eur, safe, maskStyle } from '../lib/utils';
import { useFmt } from '../context/CurrencyCtx';
import HoldingCard from './HoldingCard';
import PerformanceChart from './PerformanceChart';
import PortfolioManagerPanel from './PortfolioManagerPanel';
import Copyright from './Copyright';
import { usePrivacy } from '../context/PrivacyCtx';

import AssetAllocationCard from './AssetAllocationCard';
import FAQSection from './FAQSection';

function usePlatform() {
  const [plat, setPlat] = useState(() => { const w=window.innerWidth; return w>=1024?'desktop':w>=600?'tablet':'mobile'; });
  useEffect(() => {
    const fn = () => { const w=window.innerWidth; setPlat(w>=1024?'desktop':w>=600?'tablet':'mobile'); };
    window.addEventListener('resize',fn); return () => window.removeEventListener('resize',fn);
  }, []);
  return plat;
}

export default function PortfolioTab({ holdings: rawHoldings, setHoldings, syncedAt, setSyncedAt, settings, onOpenGuide, isDemo, onLoadDemo, onExitDemo }) {
  const t = useLang();
  const fmt = useFmt();
  const { isPrivacyMode } = usePrivacy();
  const platform = usePlatform();
  const isDesktop = platform !== 'mobile';
  const [dragging, setDragging] = useState(false);
  const [uploadState, setUploadState] = useState('idle'); // 'idle' | 'processing'
  const [currentStep, setCurrentStep] = useState(0);
  
  const uploadSteps = useMemo(() => [
    { key: 'upload_step_1' },
    { key: 'upload_step_2' },
    { key: 'upload_step_3' },
    { key: 'upload_step_4' }
  ], []);

  const [sortKey, setSortKey] = useState(settings?.defaultSort || 'value');
  const [livePrices, setLivePrices] = useState(() => { try { return JSON.parse(localStorage.getItem('live_prices_v1')||'{}'); } catch { return {}; } });
  const [liveStatus, setLiveStatus] = useState('idle');
  const [chartCollapsed, setChartCollapsed] = useState(() => {
    try { return localStorage.getItem('pref_chart_collapsed') === 'true'; } catch { return false; }
  });
  const toggleChartCollapse = () => {
    const next = !chartCollapsed;
    setChartCollapsed(next);
    try { localStorage.setItem('pref_chart_collapsed', String(next)); } catch {}
  };
  const [liveUpdatedAt, setLiveUpdatedAt] = useState(() => { try { return localStorage.getItem('live_updated_at_v1')||null; } catch { return null; } });
  
  // Track last prices for flash animation
  const lastPricesRef = useRef(livePrices);
  const [updatedKeys, setUpdatedKeys] = useState(new Set());

  const refreshLive = useCallback(async () => {
    if (!rawHoldings || !rawHoldings.length) return;
    console.log('[Sync] Starting high-performance bulk refresh...');
    setLiveStatus('loading');
    
    try {
      // 1. Resolve symbols for all holdings (from cache or individual lookups)
      const symbols = await parallelMap(rawHoldings, 10, async (h) => {
        let sym = await isinToSymbol(h.isin);
        if (!sym && h.wkn) sym = await isinToSymbol(h.wkn);
        if (!sym && h.name) sym = await isinToSymbol(h.name);
        return sym;
      });

      const validSymbols = [...new Set(symbols.filter(Boolean))];
      // Include FX rates in bulk fetch to ensure fresh conversion
      if (!validSymbols.includes('EURUSD=X')) validSymbols.push('EURUSD=X');
      if (!validSymbols.includes('GBPUSD=X')) validSymbols.push('GBPUSD=X');

      // 2. Fetch all quotes in one request
      const quotes = await fetchBulkQuotes(validSymbols);
      const quoteMap = {};
      quotes.forEach(q => { quoteMap[q.symbol] = q; });

      // 3. Update FX globals immediately
      if (quoteMap['EURUSD=X']?.price > 0) setLatestEurUsd(quoteMap['EURUSD=X'].price);
      if (quoteMap['GBPUSD=X']?.price > 0) setLatestGbpUsd(quoteMap['GBPUSD=X'].price);

      // 4. Map back to holdings
      const nextMap = {};
      const newUpdatedKeys = new Set();
      let successCount = 0;

      rawHoldings.forEach((h, i) => {
        const sym = symbols[i];
        const q = sym ? quoteMap[sym] : null;
        
        if (q && q.price) {
          successCount++;
          const key = h.isin || h.name;
          const eurPrice = convertToEur(q.price, q.currency);
          
          if (eurPrice) {
            nextMap[key] = { price: eurPrice, pct: q.pct, currency: q.currency, symbol: q.symbol };
            if (Math.abs((lastPricesRef.current[key]?.price || 0) - eurPrice) > 0.0001) {
              newUpdatedKeys.add(key);
            }
          }
        }
      });

      console.log(`[Sync] Bulk refresh complete. Success: ${successCount}/${rawHoldings.length}`);

      if (newUpdatedKeys.size > 0) {
        setUpdatedKeys(newUpdatedKeys);
        setTimeout(() => setUpdatedKeys(new Set()), 850);
      }

      lastPricesRef.current = nextMap;
      setLivePrices(nextMap);
      const now = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
      setLiveUpdatedAt(now);
      setLiveStatus('ok');
      
      try {
        localStorage.setItem('live_prices_v1', JSON.stringify(nextMap));
        localStorage.setItem('live_updated_at_v1', now);
      } catch {}
    } catch (err) {
      console.error('[Sync] Bulk refresh failed:', err);
      setLiveStatus(Object.keys(livePrices).length ? 'ok' : 'error');
    }
  }, [rawHoldings]);

  useEffect(() => {
    if (!rawHoldings || !rawHoldings.length) return;
    
    // Initial sync
    refreshLive();

    let intervalId;
    const startPolling = () => {
      const intervalSec = settings?.refreshInterval !== undefined ? settings.refreshInterval : 60;
      if (intervalSec > 0) {
        intervalId = setInterval(refreshLive, intervalSec * 1000);
      }
    };
    const stopPolling = () => {
      if (intervalId) clearInterval(intervalId);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) stopPolling();
      else {
        refreshLive(); // Sync immediately on return
        startPolling();
      }
    };

    startPolling();
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      stopPolling();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [rawHoldings, refreshLive, settings?.refreshInterval]);

  const holdings = useMemo(() => {
    if (!rawHoldings) return rawHoldings;
    return rawHoldings.map(h => {
      const live = livePrices[h.isin||h.name];
      if (!live||!live.price) return h;
      const price=live.price, value=h.qty*price, gainEur=value-h.buyCost;
      return { ...h, price, value, gainEur, gainPct:h.buyCost>0?gainEur/h.buyCost*100:h.gainPct, liveSymbol:live.symbol, liveCurrency:live.currency, livePct:live.pct, isLive:true };
    });
  }, [rawHoldings, livePrices]);

  const fileInputRef = useRef(null);
  const [pullY, setPullY] = useState(0);
  const touchRef = useRef({ startY:0, active:false });
  const [expandedId, setExpandedId] = useState(null);

  const loadFile = file => {
    if (!file) return;
    setUploadState('processing');
    setCurrentStep(0);
    const reader = new FileReader();
    reader.onload = e => {
      let parsed = [];
      try {
        parsed = parsePortfolioCSV(e.target.result);
      } catch (err) {
        console.error(err);
      }
      const now = new Date().toLocaleString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
      
      const stepTimes = [350, 750, 1150, 1500];
      
      setTimeout(() => {
        setCurrentStep(1);
      }, stepTimes[0]);
      
      setTimeout(() => {
        setCurrentStep(2);
      }, stepTimes[1]);
      
      setTimeout(() => {
        setCurrentStep(3);
      }, stepTimes[2]);
      
      setTimeout(() => {
        setHoldings(parsed);
        setSyncedAt(now);
        setUploadState('idle');
        try { localStorage.setItem('port_v2',JSON.stringify(parsed)); localStorage.setItem('port_synced',now); } catch {}
      }, stepTimes[3]);
    };
    reader.readAsText(file,'utf-8');
  };
  const clear = () => {
    setHoldings(null); setSyncedAt(null); setLivePrices({}); setLiveStatus('idle'); setLiveUpdatedAt(null);
    try { ['port_v2','port_synced','live_prices_v1','live_updated_at_v1'].forEach(k=>localStorage.removeItem(k)); } catch {}
  };

  const onTouchStart = useCallback(e => { if (window.scrollY<=2) touchRef.current={startY:e.touches[0].clientY,active:true}; }, []);
  const onTouchMove = useCallback(e => { if (!touchRef.current.active) return; const dy=e.touches[0].clientY-touchRef.current.startY; if (dy>5&&window.scrollY<=2) setPullY(Math.min(dy*.45,70)); }, []);
  const onTouchEnd = useCallback(() => { if (pullY>55) refreshLive(); setPullY(0); touchRef.current.active=false; }, [pullY, refreshLive]);

  if (!holdings) {
    return (
      <div className="upload-page shell">
        <input ref={fileInputRef} type="file" accept="*/*" aria-label={t('import_csv')}
          style={{position:'absolute',left:'-9999px',width:'1px',height:'1px',opacity:0}}
          onChange={e => { const f=e.target.files&&e.target.files[0]; if(f) loadFile(f); e.target.value=''; }} />

        <div className="landing-hero">
          <svg className="landing-hero__mark" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
            <path d="M14 8L34 8L86 92L66 92Z" /><path d="M22 16L28 16L78 84L72 84Z" />
            <path d="M66 8L86 8L34 92L14 92Z" /><path d="M72 16L78 16L28 84L22 84Z" />
          </svg>
          <h1 className="landing-hero__headline">{t('hero_headline')}</h1>
          <p className="landing-hero__sub">{t('hero_sub')}</p>
        </div>

        <div className={`upload-zone${dragging?' upload-zone--drag':''}`}
          onDragOver={e=>{e.preventDefault();setDragging(true)}} onDragLeave={()=>setDragging(false)}
          onDrop={e=>{e.preventDefault();setDragging(false);loadFile(e.dataTransfer.files[0])}}
          onClick={()=>{
            if (uploadState === 'idle') {
              fileInputRef.current&&fileInputRef.current.click();
            }
          }}>
          
          {dragging && (
            <div className="upload-drag-overlay" style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(255, 255, 255, 0.05)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 10,
              border: '2px dashed var(--signal)',
              borderRadius: 'var(--radius-2xl)',
              backgroundColor: 'var(--surface-hover)'
            }}>
              <FileUp size={48} style={{ color: 'var(--signal)', marginBottom: 16, animation: 'pulse var(--ease-out-soft) 1s infinite' }} />
              <div style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)' }}>
                {t('drop_hint_long')}
              </div>
            </div>
          )}

          {uploadState === 'processing' && (
            <div className="upload-processing-overlay" style={{
              position: 'absolute',
              inset: 0,
              background: 'var(--surface-card)',
              backdropFilter: 'blur(24px)',
              WebkitBackdropFilter: 'blur(24px)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 15,
              borderRadius: 'var(--radius-2xl)',
              padding: '40px'
            }}>
              <div className="ins-spinner" style={{ width: 36, height: 36, borderWidth: 3, marginBottom: 24 }} />
              <div style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: 24 }}>
                {t('processing_title')}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'flex-start', maxWidth: '300px', width: '100%' }}>
                {uploadSteps.map((step, idx) => {
                  const isDone = currentStep > idx;
                  const isCurrent = currentStep === idx;
                  
                  return (
                    <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{
                        width: 20,
                        height: 20,
                        borderRadius: '50%',
                        border: isDone ? 'none' : isCurrent ? '1.5px solid var(--signal)' : '1.5px solid var(--border-strong)',
                        background: isDone ? 'var(--up)' : 'transparent',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.3s ease',
                        flexShrink: 0
                      }}>
                        {isDone ? (
                          <Check size={11} strokeWidth={4} style={{ color: 'var(--bg-base)' }} />
                        ) : isCurrent ? (
                          <div style={{
                            width: 6,
                            height: 6,
                            borderRadius: '50%',
                            background: 'var(--signal)',
                            boxShadow: '0 0 6px var(--signal)',
                            animation: 'pulse 1.5s infinite'
                          }} />
                        ) : null}
                      </div>
                      <span style={{
                        fontSize: '14px',
                        fontWeight: isCurrent ? 600 : 500,
                        color: isDone ? 'var(--text-primary)' : isCurrent ? 'var(--signal)' : 'var(--text-secondary)',
                        transition: 'all 0.3s ease'
                      }}>
                        {t(step.key)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="upload-zone__icon">
            <UploadCloud size={40} strokeWidth={1.5} />
          </div>
          <div className="upload-zone__title">{t('upload_drop_title')}</div>
          <div className="upload-zone__hint">
            <strong>{t('supported_brokers')}</strong> {t('broker_list')}
          </div>
        </div>

        <div className="landing-ctas">
          <div className="landing-ctas__row">
            <button className="cx-btn cx-btn--primary" onClick={e=>{e.stopPropagation();fileInputRef.current&&fileInputRef.current.click();}}>
              <UploadCloud size={15} strokeWidth={2} />
              {t('import_btn')}
            </button>
            <button className="cx-btn cx-btn--secondary" onClick={e=>{e.preventDefault();e.stopPropagation();onLoadDemo();}}>
              <Play size={14} strokeWidth={2} />
              {t('demo_load')}
            </button>
          </div>
          <button className="cx-btn cx-btn--ghost" onClick={e=>{e.stopPropagation();onOpenGuide();}}>{t('view_guide')}</button>
          <span className="landing-demo-hint">{t('demo_hint')}</span>
        </div>

        <div className="landing-features">
          {[1,2,3,4,5,6].map(n => (
            <div key={n} className="landing-features__item">
              <span className="landing-features__dot" />
              <span className="landing-features__label">{t('feature_' + n)}</span>
            </div>
          ))}
        </div>

        <div className="landing-privacy">
          <ShieldCheck size={13} strokeWidth={2.2} />
          {t('privacy_promise')}
        </div>

        <FAQSection />
      </div>
    );
  }

  const totalValue = holdings.reduce((s,h)=>s+h.value,0);
  const totalCost = holdings.reduce((s,h)=>s+h.buyCost,0);
  const totalGainEur = holdings.reduce((s,h)=>s+h.gainEur,0);
  const totalGainPct = totalCost>0?totalGainEur/totalCost*100:0;
  const dayChangeEur = holdings.reduce((s,h)=>s+(h.isLive&&h.livePct?safe(h.value)*safe(h.livePct)/100:0),0);
  const dayChangePct = totalValue>0?dayChangeEur/totalValue*100:0;
  const sorted = [...holdings].sort((a,b)=>sortKey==='value'?b.value-a.value:sortKey==='return'?b.gainPct-a.gainPct:b.gainEur-a.gainEur);

  const liveCount = Object.keys(livePrices).length;
  const liveDotClass = {ok:'live-dot--ok',loading:'live-dot--loading',error:'live-dot--error',idle:'live-dot--idle'}[liveStatus];
  
  const liveText = liveStatus === 'loading' 
    ? t('syncing_data') 
    : t('live_terminal', { time: liveUpdatedAt || t('establishing_conn') });

  return (
    <div className="dashboard" onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}>
      {isDemo && (
        <div className="demo-banner">
          <Play size={13} strokeWidth={2.5} />
          <span>{t('demo_banner')}</span>
          <span className="demo-banner__hint">{t('demo_exit_hint')}</span>
          <button className="demo-banner__exit" onClick={onExitDemo}>{t('demo_exit')}</button>
        </div>
      )}
      <div className="shell">
        <div className="dash-controls" style={{ marginTop: 32 }}>
          <div className="live-bar">
            <div className={`live-dot ${liveDotClass}`} />
            <span className="live-txt" style={{textTransform:'uppercase', letterSpacing:'0.05em', fontSize:11}}>
              {liveText}
            </span>
          </div>
          <button className="cx-btn cx-btn--ghost" onClick={e=>{e.stopPropagation();onOpenGuide();}}>{t('guide_btn').toUpperCase()} <ArrowRight size={12} /></button>
        </div>

        <div className="summary animate-stagger">
          <div className="summary__cell">
            <div className="summary__label">{t('net_value')}</div>
            <div className={`summary__num ${updatedKeys.size > 0 ? 'data-flash' : ''}`}>
              <span style={maskStyle(isPrivacyMode)}>{fmt(totalValue)}</span>
            </div>
          </div>
          <div className="summary__cell">
            <div className="summary__label">{t('unrealized_pnl')}</div>
            <div className={`summary__num ${totalGainEur >= 0 ? 'up' : 'dn'} ${updatedKeys.size > 0 ? 'data-flash' : ''}`}>
              <span style={maskStyle(isPrivacyMode)}>{totalGainEur >= 0 ? '+' : ''}{fmt(totalGainEur)}</span>
            </div>
          </div>
          <div className="summary__cell">
            <div className="summary__label">{t('total_return')}</div>
            <div className={`summary__num ${totalGainPct >= 0 ? 'up' : 'dn'} ${updatedKeys.size > 0 ? 'data-flash' : ''}`}>
              {totalGainPct >= 0 ? '+' : ''}{totalGainPct.toFixed(2)}%
            </div>
          </div>
          <div className="summary__cell">
            <div className="summary__label">{t('day_change')}</div>
            <div className={`summary__num ${dayChangePct >= 0 ? 'up' : 'dn'} ${updatedKeys.size > 0 ? 'data-flash' : ''}`}>
              {dayChangePct >= 0 ? '+' : ''}{dayChangePct.toFixed(2)}%
            </div>
          </div>
        </div>

        <div className="dashboard-grid">
          <div className="overview-left">
            <div className="card">
              <h2 className="card__header">{t('port_mgmt')}</h2>
              <PortfolioManagerPanel holdings={sorted} updatedKeys={updatedKeys} />
            </div>
          </div>

          <div className="overview-right">
            <div className="card">
              <h2 className="card__header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>{t('perf_velocity')}</span>
                <button 
                  onClick={toggleChartCollapse} 
                  className="cx-btn cx-btn--ghost" 
                  style={{ padding: '3px 8px', fontSize: 11, height: 'auto', textTransform: 'uppercase' }}
                >
                  {chartCollapsed ? (t('lang') === 'de' ? 'Anzeigen' : 'Show') : (t('lang') === 'de' ? 'Ausblenden' : 'Hide')}
                </button>
              </h2>
              <div className={`chart-card-wrapper ${chartCollapsed ? 'chart-card-wrapper--collapsed' : ''}`}>
                <div className="chart-card"><PerformanceChart holdings={holdings} /></div>
              </div>
            </div>

            {holdings?.length > 0 && (
              <AssetAllocationCard holdings={holdings} totalValue={totalValue} />
            )}
          </div>
        </div>

        <div className="pg-footer">
          <span>{t('app_name')} Terminal v3.1</span>
          <div className="pg-footer__right">
            {syncedAt && <span style={{marginRight:24}}>{t('sync_lbl')}: {syncedAt}</span>}
            <button onClick={clear} style={{color:'var(--red)', background:'none', border:'none', cursor:'pointer', fontWeight:800, fontSize:11, textTransform:'uppercase'}}>{t('flush_data')}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
