import { useState, useEffect, useMemo } from 'react';
import { useLang } from '../context/LangCtx';
import PerformanceChart from './PerformanceChart';
import InsightSection from './InsightSection';
import SimulationTab from './SimulationTab';
import { PieChart, LayoutGrid, Globe, RefreshCw } from 'lucide-react';
import { fetchWithTimeout, countryFromISIN, getRegionalBreakdown, ETF_DOMICILE, sectorFromName, isinToSymbol, parallelMap } from '../lib/market';
import { safe, fmtLabel, maskStyle } from '../lib/utils';
import { usePrivacy } from '../context/PrivacyCtx';
import { useFmt } from '../context/CurrencyCtx';

const CHART_PALETTE = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)', 'var(--chart-6)', 'var(--chart-7)'];

export default function AnalyseTab({ holdings }) {
  const t = useLang();
  const fmt = useFmt();
  const { isPrivacyMode } = usePrivacy();
  const [sectors, setSectors] = useState({});
  const [countries, setCountries] = useState({});
  const [loadingInsights, setLoadingInsights] = useState(false);
  const [reloadInsights, setReloadInsights] = useState(0);
  const [activeView, setActiveView] = useState('verlauf');
  const [selectedDrilldown, setSelectedDrilldown] = useState(null); // { type: 'asset' | 'sector' | 'region', key: string }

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

      if (!symList.length) {
        // No symbols resolved — classify by name so Sectors is never blank
        const fallbackSec = {};
        holdings.forEach(h => {
          const v = safe(h.value);
          const isEtfDomicile = h.isin && ETF_DOMICILE.has(h.isin.slice(0,2).toUpperCase());
          const ns = sectorFromName(h.name) || (h.type === 'ETF' || isEtfDomicile ? 'ETF' : '');
          if (ns) fallbackSec[ns] = (fallbackSec[ns] || 0) + v;
        });
        if (alive) { if (Object.keys(fallbackSec).length) setSectors(fallbackSec); setLoadingInsights(false); }
        return;
      }
      const symsStr = symList.map(x => encodeURIComponent(x.sym)).join(',');
      let batchData = {};
      try {
        const r = await fetchWithTimeout(`https://query1.finance.yahoo.com/v7/finance/quote?symbols=${symsStr}&lang=en&region=US`, { credentials:'include' });
        if (r.ok) { 
          const j = await r.json(); 
          (j?.quoteResponse?.result||[]).forEach(q => { 
            const secVal = q.sectorDisp||q.sector||'';
            batchData[q.symbol] = { sector:secVal, industry:q.industryDisp||q.industry||'', quoteType:q.quoteType||'' }; 
            try { localStorage.setItem('sec_cache_' + q.symbol, secVal); } catch {}
          }); 
        }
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
          const isEtfDomicile2 = h.isin && ETF_DOMICILE.has(h.isin.slice(0,2).toUpperCase());
          const ns = sectorFromName(h.name)||(h.type==='ETF'||isEtfDomicile2?'ETF':'');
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

  // Processed holdings with cached sector metadata for drilldown purposes
  const processedHoldings = useMemo(() => {
    return (holdings || []).map(h => {
      const sym = localStorage.getItem('isin_' + (h.isin || h.name)) || '';
      const cachedSec = sym ? localStorage.getItem('sec_cache_' + sym) : '';
      const nameSector = sectorFromName(h.name);
      const isEtfDomicile = h.isin && ETF_DOMICILE.has(h.isin.slice(0,2).toUpperCase());
      const resolvedSector = cachedSec || nameSector || (h.type === 'ETF' || isEtfDomicile ? 'ETF' : '') || 'Other';
      const country = countryFromISIN(h.isin || '');
      const regionBreakdown = getRegionalBreakdown(h.name, isEtfDomicile ? 'r_etf' : country);
      return {
        ...h,
        sym,
        sector: resolvedSector,
        country,
        regionBreakdown
      };
    });
  }, [holdings, sectors]);

  const mkSegs = (obj) => {
    const tot = Object.values(obj).reduce((s,v) => s+v, 0)||1;
    return Object.entries(obj).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([k,v],i) => ({
      key: k,
      label: fmtLabel(k, t), val:v, pct:v/tot*100, color:CHART_PALETTE[Math.min(i, CHART_PALETTE.length-1)]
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

  // Drilldown Filter Logic
  const { filteredHoldings, drilldownTotalValue } = useMemo(() => {
    if (!selectedDrilldown) return { filteredHoldings: [], drilldownTotalValue: 0 };
    const { type, key } = selectedDrilldown;
    
    let list = [];
    if (type === 'asset') {
      list = processedHoldings.filter(h => (h.name || 'Unknown') === key);
    } else if (type === 'sector') {
      list = processedHoldings.filter(h => h.sector === key);
    } else if (type === 'region') {
      list = processedHoldings.filter(h => h.regionBreakdown && h.regionBreakdown[key] > 0);
    }

    const totalVal = list.reduce((acc, h) => {
      const v = type === 'region' ? safe(h.value) * (h.regionBreakdown[key] || 0) : safe(h.value);
      return acc + v;
    }, 0);

    return { filteredHoldings: list, drilldownTotalValue: totalVal || 1 };
  }, [selectedDrilldown, processedHoldings]);

  return (
    <div className="shell tab-content">
      <div className="sub-tabs">
        <button className={`sub-tab${activeView==='verlauf'?' sub-tab--on':''}`} onClick={() => { setActiveView('verlauf'); setSelectedDrilldown(null); }}>{t('tab_history')}</button>
        <button className={`sub-tab${activeView==='einblicke'?' sub-tab--on':''}`} onClick={() => { setActiveView('einblicke'); setSelectedDrilldown(null); }}>{t('tab_insights')}</button>
        <button className={`sub-tab${activeView==='simulation'?' sub-tab--on':''}`} onClick={() => { setActiveView('simulation'); setSelectedDrilldown(null); }}>{t('tab_simulation')}</button>
      </div>
      {activeView === 'verlauf' && <PerformanceChart holdings={holdings} />}
      {activeView === 'simulation' && <SimulationTab holdings={holdings} />}
      {activeView === 'einblicke' && (
        <>
          <InsightSection
            hero
            icon={<PieChart size={14} />}
            title={t('asset_alloc')}
            donutLabel={t('alloc_lbl')}
            segments={assetSegs}
            showBars
            loading={false}
            selectedKey={selectedDrilldown?.type === 'asset' ? selectedDrilldown.key : null}
            onSelectSegment={(key) => setSelectedDrilldown(key ? { type: 'asset', key } : null)}
          />
          <div className="ins-secondary-grid">
            <InsightSection
              icon={<LayoutGrid size={14} />}
              title={t('sectors')}
              donutLabel={t('sector_lbl')}
              segments={sectorSegs}
              showBars
              loading={loadingInsights}
              selectedKey={selectedDrilldown?.type === 'sector' ? selectedDrilldown.key : null}
              onSelectSegment={(key) => setSelectedDrilldown(key ? { type: 'sector', key } : null)}
            />
            <InsightSection
              icon={<Globe size={14} />}
              title={t('regions')}
              donutLabel={t('region_lbl')}
              segments={regionSegs}
              showBars
              loading={loadingInsights}
              selectedKey={selectedDrilldown?.type === 'region' ? selectedDrilldown.key : null}
              onSelectSegment={(key) => setSelectedDrilldown(key ? { type: 'region', key } : null)}
            />
          </div>

          {/* Drilldown Table */}
          {selectedDrilldown && (
            <div className="card animate-slide ins-drilldown">
              <div className="ins-drilldown__head">
                <div className="ins-drilldown__breadcrumb">
                  <span className="ins-drilldown__crumb-parent">
                    {t(selectedDrilldown.type === 'sector' ? 'sectors' : selectedDrilldown.type === 'region' ? 'regions' : 'tab_portfolio')}
                  </span>
                  <span className="ins-drilldown__sep">/</span>
                  <span className="ins-drilldown__crumb-active">
                    {fmtLabel(selectedDrilldown.key, t)}
                  </span>
                </div>
                <button className="cx-btn cx-btn--ghost cx-btn--sm" onClick={() => setSelectedDrilldown(null)}>
                  ✕ {t('clear_btn').split(' ')[0]}
                </button>
              </div>
              <div className="pm-table-wrap">
                <table className="pm-table">
                  <thead>
                    <tr>
                      <th className="pm-th" style={{ width: '50%' }}>{t('col_pos')}</th>
                      <th className="pm-th pm-th--r">{t('col_value')}</th>
                      <th className="pm-th pm-th--r">{t('alloc_lbl')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredHoldings.map((fh, idx) => {
                      const valueInDrilldown = selectedDrilldown.type === 'region'
                        ? safe(fh.value) * (fh.regionBreakdown[selectedDrilldown.key] || 0)
                        : safe(fh.value);
                      const pctOfDrilldown = (valueInDrilldown / drilldownTotalValue) * 100;
                      return (
                        <tr key={idx} className="pm-row">
                          <td className="pm-td pm-td--name">
                            {fh.name}
                            <span className="pm-ticker-isin">{fh.isin || fh.sym || ''}</span>
                          </td>
                          <td className="pm-td pm-td--mono pm-td--r">
                            <span style={maskStyle(isPrivacyMode)}>{fmt(valueInDrilldown)}</span>
                          </td>
                          <td className="pm-td pm-td--mono pm-td--r" style={{ fontWeight: 700 }}>
                            {pctOfDrilldown.toFixed(1)}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {!loadingInsights && !selectedDrilldown && (sectorSegs.length > 0 || regionSegs.length > 0) && (
            <div className="ins-note">{t('sec_note')}</div>
          )}
          {!selectedDrilldown && (
            <button
              className="cx-btn cx-btn--ghost cx-btn--sm"
              style={{ display: 'flex', margin: '20px auto 0' }}
              onClick={() => {
                try { localStorage.removeItem('sector_data_v3'); } catch {}
                setSectors({});
                setCountries({});
                setReloadInsights(n => n + 1);
              }}
            >
              <RefreshCw size={12} style={{ marginRight: 5 }} />{t('reload_sec')}
            </button>
          )}
        </>
      )}
    </div>
  );
}
