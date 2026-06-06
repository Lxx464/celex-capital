import { useState, useEffect } from 'react';
import { useLang } from '../context/LangCtx';
import PerformanceChart from './PerformanceChart';
import InsightSection from './InsightSection';
import { PieChart, LayoutGrid, Globe, RefreshCw } from 'lucide-react';
import { ensureCrumb, fetchWithTimeout, countryFromISIN, getRegionalBreakdown, ETF_DOMICILE, sectorFromName, isinToSymbol, parallelMap } from '../lib/market';
import { safe, fmtLabel } from '../lib/utils';

const BLUE_PALETTE = ['#0A2540', '#0033aa', '#0052CC', '#0066FF', '#4CB3FF', '#99DDFF', '#E5F5FF'];

export default function AnalyseTab({ holdings }) {
  const t = useLang();
  const [sectors, setSectors] = useState({});
  const [countries, setCountries] = useState({});
  const [loadingInsights, setLoadingInsights] = useState(false);
  const [reloadInsights, setReloadInsights] = useState(0);
  const [activeView, setActiveView] = useState('verlauf');

  const assetMap = (holdings || []).reduce((acc, h) => {
    const k = h.name || 'Unknown';
    acc[k] = (acc[k] || 0) + safe(h.value);
    return acc;
  }, {});

  useEffect(() => {
    if (!holdings || !holdings.length) return;
    let alive = true;
    setLoadingInsights(true);
    const cacheKey = 'sector_data_v3';
    try { const c = localStorage.getItem(cacheKey); if (c) { const p = JSON.parse(c); setSectors(p.sectors||{}); setCountries(p.countries||{}); setLoadingInsights(false); } } catch {}
    (async () => {
      const symList = [], symValueMap = {};
      
      // Resolve all missing symbols first
      await parallelMap(holdings, 5, async (h) => {
        let sym = localStorage.getItem('isin_' + (h.isin || h.name));
        if (!sym || sym === '__NONE__') {
          sym = await isinToSymbol(h.isin || h.wkn || h.name);
        }
        if (sym && sym !== '__NONE__') {
          symList.push({ sym, isin: h.isin || '' });
          symValueMap[sym] = (symValueMap[sym] || 0) + safe(h.value);
        }
      });

      if (!symList.length) { if (alive) setLoadingInsights(false); return; }
      // Batch query
      await ensureCrumb();
      const symsStr = symList.map(x => encodeURIComponent(x.sym)).join(',');
      let batchData = {};
      try {
        const r = await fetchWithTimeout(`https://query1.finance.yahoo.com/v7/finance/quote?symbols=${symsStr}&lang=en&region=US`, { credentials:'include' });
        if (r.ok) { const j = await r.json(); (j?.quoteResponse?.result||[]).forEach(q => { batchData[q.symbol] = { sector:q.sectorDisp||q.sector||'', industry:q.industryDisp||q.industry||'', quoteType:q.quoteType||'' }; }); }
      } catch {}
      if (!alive) return;
      const sec = {}, cnt = {};
      symList.forEach(({ sym, isin }) => {
        const v = symValueMap[sym] || 0;
        const d = batchData[sym] || {};
        const h = holdings.find(hh => localStorage.getItem('isin_'+(hh.isin||hh.name)) === sym);
        const nameSector = h ? sectorFromName(h.name) : '';
        const isEtfDomicile = isin.length>=2 && ETF_DOMICILE.has(isin.slice(0,2).toUpperCase());
        const sectorKey = (d.sector && d.sector!=='N/A' ? d.sector : '') || nameSector || (d.quoteType==='ETF'||isEtfDomicile ? 'ETF' : '');
        if (sectorKey) sec[sectorKey] = (sec[sectorKey]||0)+v;
        const country = countryFromISIN(isin);
        if (country && !isEtfDomicile) cnt[country] = (cnt[country]||0)+v;
        else if (isEtfDomicile) cnt['r_etf'] = (cnt['r_etf']||0)+v;
      });
      holdings.forEach(h => {
        const sym = localStorage.getItem('isin_'+(h.isin||h.name));
        if (!sym) {
          const v = safe(h.value);
          const ns = sectorFromName(h.name)||(h.type==='ETF'?'ETF':'');
          if (ns) sec[ns] = (sec[ns]||0)+v;
          const country = countryFromISIN(h.isin||'');
          const isEtfDomicile = h.isin && ETF_DOMICILE.has(h.isin.slice(0,2).toUpperCase());
          if (country && !isEtfDomicile) cnt[country] = (cnt[country]||0)+v;
          else if (isEtfDomicile) cnt['r_etf'] = (cnt['r_etf']||0)+v;
        }
      });
      setSectors(sec); setCountries(cnt); setLoadingInsights(false);
      try { localStorage.setItem(cacheKey, JSON.stringify({sectors:sec,countries:cnt})); } catch {}
    })();
    return () => { alive = false; };
  }, [holdings, reloadInsights]);

  const mkSegs = (obj) => {
    const tot = Object.values(obj).reduce((s,v) => s+v, 0)||1;
    return Object.entries(obj).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([k,v],i) => ({
      label: fmtLabel(k, t), val:v, pct:v/tot*100, color:BLUE_PALETTE[Math.min(i, BLUE_PALETTE.length-1)]
    }));
  };

  const regionMap = {};
  (holdings || []).forEach(h => {
    const v = safe(h.value);
    const country = countryFromISIN(h.isin || '');
    const breakdown = getRegionalBreakdown(h.name, country);
    Object.entries(breakdown).forEach(([reg, pct]) => {
      regionMap[reg] = (regionMap[reg] || 0) + (v * pct);
    });
  });
  const assetSegs = mkSegs(assetMap);
  const sectorSegs = mkSegs(sectors);
  const regionSegs = mkSegs(regionMap);

  return (
    <div className="shell tab-content">
      <div className="sub-tabs">
        <button className={`sub-tab${activeView==='verlauf'?' sub-tab--on':''}`} onClick={() => setActiveView('verlauf')}>{t('tab_history')}</button>
        <button className={`sub-tab${activeView==='einblicke'?' sub-tab--on':''}`} onClick={() => setActiveView('einblicke')}>{t('tab_insights')}</button>
      </div>
      {activeView === 'verlauf' && <PerformanceChart holdings={holdings} />}
      {activeView === 'einblicke' && (
        <>
          <div className="insights-grid">
            <InsightSection icon={<PieChart size={14} />} title={t('asset_alloc')} donutLabel={t('alloc_lbl')} segments={assetSegs} showBars loading={false} />
            <InsightSection icon={<LayoutGrid size={14} />} title={t('sectors')} donutLabel={t('sector_lbl')} segments={sectorSegs} showBars loading={loadingInsights} />
            <InsightSection icon={<Globe size={14} />} title={t('regions')} donutLabel={t('region_lbl')} segments={regionSegs} showBars loading={loadingInsights} />
          </div>
          {!loadingInsights && (sectorSegs.length > 0 || regionSegs.length > 0) && <div className="ins-note">{t('sec_note')}</div>}
          <button className="ins-refresh-btn" onClick={() => { try { localStorage.removeItem('sector_data_v3'); } catch {} setSectors({}); setCountries({}); setReloadInsights(n => n+1); }}><RefreshCw size={12} style={{marginRight:5}} />{t('reload_sec')}</button>
        </>
      )}
    </div>
  );
}
