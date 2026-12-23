import { fmtPercent } from '../lib/numfmt';
import { useState, useEffect, useMemo, useContext, useId, useRef } from 'react';
import { useLang, LangCtx } from '../context/LangCtx';
import { usePrivacy } from '../context/PrivacyCtx';
import { fetchHistory, fetchCloses, parallelMap, symbolOf } from '../lib/market';
import { fxCode, fxSymbol, portfolioSeries, tradesByIsin, tradesInTodaysShares } from '../lib/historyValue';
import { validTransactions } from '../lib/analysis';
import { eur, safe } from '../lib/utils';
import { useFmt, useMoneyMarks } from '../context/CurrencyCtx';
import { percentMarks, spreadIndexes } from '../lib/chartAxis';
import { getDemoHistoryData } from '../data/demoData';
import { demoDepot } from '../data/demoDepots';
import { usePortfolio } from '../context/PortfolioCtx';
import { useWorkspaceState } from '../hooks/useWorkspaceState';
import { dateEnd } from '../lib/journal';
import { BENCHMARK_ASSETS, validBenchmark, combineBenchmark, EUR_BENCHMARK } from '../lib/customBenchmark';
import { SkeletonChart } from '../ui/Skeleton';
import SlideMark from '../ui/SlideMark';
import { ChartScale, ChartGrid, ChartDates } from '../ui/ChartAxis';

// The one-year label is the only one that differs by language.
const RANGES = [['5d','1W'],['1mo','1M'],['3mo','3M'],['1y','1Y'],['max','Max']];
const rangeLabel = (r, l, lang) => (r === '1y' && lang === 'de' ? '1J' : l);

async function fetchPortfolioHistory(holdings, range, transactions) {
  // Recorded buys and sells give each holding its quantity per day; a
  // position sold completely since still counts while it was held.
  const trades = tradesByIsin(transactions);
  const held = new Set(holdings.map(h => h.isin).filter(Boolean));
  const soldOut = [...trades.keys()].filter(isin => !held.has(isin)).map(isin => ({ isin, name: isin, qty: 0 }));
  const active = [...holdings.filter(h => h.qty > 0 && (h.isin || h.name)), ...soldOut];
  const symbols = await parallelMap(active, 3, symbolOf);
  const tradesOf = h => (h.isin && trades.get(h.isin)) || null;
  // Only traded quantities have to follow a split, so only those need the longer answer that names splits.
  const closes = await fetchCloses(symbols.filter((sym, i) => sym && !tradesOf(active[i])), range);
  const results = await parallelMap(active, 3, async (h, i) => {
    const own = tradesOf(h);
    const hist = !symbols[i] ? null : own ? await fetchHistory(symbols[i], range) : closes.get(symbols[i]);
    return hist && { qty: safe(h.qty), ts: hist.timestamps, cl: hist.closes, cur: hist.currency, trades: tradesInTodaysShares(own, hist.splits) };
  });
  // One rate series per foreign currency, same range, so each day is
  // converted at that day's rate.
  const codes = [...new Set(results.filter(Boolean).map(r => fxCode(r.cur).code))].filter(c => c !== 'EUR');
  const rates = await fetchCloses(codes.map(fxSymbol), range);
  const fxBy = Object.fromEntries(codes.map(c => [c, rates.get(fxSymbol(c))]).filter(([, r]) => r?.timestamps?.length).map(([c, r]) => [c, { ts: r.timestamps, cl: r.closes }]));
  // Current holdings that are part of the line: prices found and, for a
  // foreign currency, a rate as well.
  const covered = results.filter((r, i) => r?.ts?.length && active[i].qty > 0 && (fxCode(r.cur).code === 'EUR' || fxBy[fxCode(r.cur).code])).length;
  return { ...portfolioSeries(results, fxBy), covered };
}

const RANGE_DAYS = { '5d': 7, '1mo': 31, '3mo': 93, '1y': 366 };
/** Two states of this week say little about a quarter: recorded values are shown once they span half the range. */
const spansRange = (points, range) => points.length > 1 && points.at(-1).ts - points[0].ts >= (RANGE_DAYS[range] || 366) * 43200;

/**
 * `source` is 'recorded' (values saved day by day) or 'estimated' (past prices
 * of the positions). Without it the chart picks: recorded once there is enough
 * of it, estimated from the first day until then.
 */
export default function PerformanceChart({ holdings, embedded = false, source = null, sourcePicked = true }) {
  const t = useLang();
  const lang = useContext(LangCtx);
  const fmt = useFmt();
  const moneyMarks = useMoneyMarks();
  const markId = useId();
  const benchNoteId = useId();   // keeps each chart's sliding pill marks separate
  const { isPrivacyMode } = usePrivacy();
  const { isDemo, depotId, journal } = usePortfolio();
  const [range, setRange] = useWorkspaceState('history.range', '3mo', value => RANGES.some(([r]) => r === value));
  const [estimate, setEstimate] = useState(() => {
    if (isDemo && holdings && holdings.length) {
      const totalVal = holdings.reduce((s, h) => s + safe(h.value), 0) || 28193;
      return { points: getDemoHistoryData('3mo', totalVal, demoDepot(depotId).swing), coverage: 100 };
    }
    return { points: [], coverage: 0 };
  });
  const [pending, setLoading] = useState(() => !isDemo && !!holdings?.length);
  const own = useMemo(() => {
    const cutoff = RANGE_DAYS[range] ? Date.now() - RANGE_DAYS[range] * 86400000 : 0;
    return (journal?.snapshots || []).filter(s => dateEnd(s.date) >= cutoff).map(s => ({ ts: dateEnd(s.date) / 1000, val: s.value }));
  }, [journal?.snapshots, range]);
  const auto = !source && !isDemo;
  const estimating = source ? source === 'estimated' : isDemo || !spansRange(own, range);
  const loading = estimating && pending;
  // Without any price (offline) two recorded values are still better than an empty chart.
  const recorded = !estimating || (auto && !loading && !estimate.points.length && own.length > 1);
  const allData = recorded ? own : estimate.points;
  const coverage = recorded ? 100 : estimate.coverage;

  const [selectedBenchmark, setSelectedBenchmark] = useWorkspaceState('history.benchmark', 'none', value => ['none', '^GSPC', 'URTH', 'custom'].includes(value));
  const [transactions] = useWorkspaceState('transactions', [], validTransactions);
  const [customWeights] = useWorkspaceState('history.customBenchmark', null, value => value === null || validBenchmark(value));
  const [benchmarkData, setBenchmarkData] = useState([]);
  const [benchmarkError, setBenchmarkError] = useState(false);
  const [loadingBenchmark, setLoadingBenchmark] = useState(false);
  const [hoverState, setHoveredIdx] = useState(null);
  const loaded = useRef(null);   // what the line on screen shows: positions, range, trades

  const BENCHMARKS = useMemo(() => [
    { id: 'none', label: t('comp_none') || 'None' },
    { id: '^GSPC', label: 'S&P 500', title: 'S&P 500 · CSPX.AS (EUR)' },
    { id: 'URTH', label: 'MSCI World', title: 'MSCI World · EUNL.DE (EUR)' },
    { id: 'custom', label: t('benchmark_custom') }
  ], [t]);

  useEffect(() => {
    if (!holdings || !holdings.length) return;
    if (!estimating || isDemo) loaded.current = null;
    if (!estimating) return;
    if (isDemo) {
      const totalVal = holdings.reduce((s, h) => s + safe(h.value), 0) || 28193;
      setEstimate({ points: getDemoHistoryData(range, totalVal, demoDepot(depotId).swing), coverage: 100 });
      setLoading(false);
      return;
    }
    let alive = true;
    // Every price update calls this again. The line stays up meanwhile; only
    // another range, set of positions or list of trades starts from a skeleton.
    const key = [range, transactions, holdings.map(h => `${h.isin || h.name}:${h.qty}`).join('|')];
    if (!loaded.current || key.some((part, i) => part !== loaded.current[i])) setLoading(true);
    fetchPortfolioHistory(holdings, range, transactions).then(({ points, traded, covered }) => {
      if (!alive) return;
      loaded.current = key;
      setEstimate({ points, traded, coverage: Math.round(100 * covered / holdings.length) });
      setLoading(false);
    });
    return () => { alive = false; };
  }, [holdings, range, isDemo, depotId, estimating, transactions]);
  useEffect(() => { setHoveredIdx(null); }, [range, isDemo, recorded]);

  useEffect(() => {
    if (selectedBenchmark === 'none' || isDemo || recorded) {
      setBenchmarkData([]);
      setLoadingBenchmark(false); setBenchmarkError(false);
      return;
    }
    let alive = true;
    setLoadingBenchmark(true);
    setBenchmarkData([]); setBenchmarkError(false);
    const load = async () => {
      if (selectedBenchmark !== 'custom') return fetchHistory(EUR_BENCHMARK[selectedBenchmark], range);
      if (!validBenchmark(customWeights)) throw Error();
      const assets = BENCHMARK_ASSETS.filter(a => customWeights[a.symbol] > 0);
      const entries = await Promise.all(assets.map(async a => [a.symbol, await fetchHistory(a.symbol, range)]));
      const histories = Object.fromEntries(entries);
      const fx = entries.some(([, h]) => h?.currency === 'USD') ? await fetchHistory('EURUSD=X', range) : null;
      return combineBenchmark(customWeights, histories, fx);
    };
    load().then(hist => {
      if (!alive) return;
      if (hist && hist.timestamps && hist.timestamps.length) {
        setBenchmarkData(hist);
      } else {
        setBenchmarkData([]);
        setBenchmarkError(true);
      }
      setLoadingBenchmark(false);
    }).catch(() => {
      if (alive) { setLoadingBenchmark(false); setBenchmarkError(true); }
    });
    return () => { alive = false; };
  }, [selectedBenchmark, range, isDemo, recorded, customWeights]);

  const data = useMemo(() => {
    if (selectedBenchmark !== 'custom' || isDemo || recorded || !benchmarkData.timestamps?.length) return allData;
    const days = new Set(benchmarkData.timestamps.map(ts => new Date(ts * 1000).toISOString().slice(0, 10)));
    return allData.filter(p => days.has(new Date(p.ts * 1000).toISOString().slice(0, 10)));
  }, [allData, benchmarkData, selectedBenchmark, isDemo, recorded]);

  // A shorter line may no longer have the point under the pointer.
  const hoveredIdx = hoverState !== null && hoverState < data.length ? hoverState : null;

  const alignedBenchmark = useMemo(() => {
    if (selectedBenchmark === 'none' || !data.length || !benchmarkData || !benchmarkData.timestamps || !benchmarkData.timestamps.length) {
      return [];
    }
    const bTs = benchmarkData.timestamps;
    const bCl = benchmarkData.closes;
    if (!bTs.length || !bCl.length) return [];

    const result = [];
    data.forEach((d, i) => {
      let idx = bTs.lastIndexOf(d.ts);
      if (idx < 0) {
        for (let j = bTs.length - 1; j >= 0; j--) {
          if (bTs[j] <= d.ts) {
            idx = j;
            break;
          }
        }
      }
      if (idx >= 0 && bCl[idx] != null) {
        result.push({ index: i, rawVal: bCl[idx] });
      }
    });

    return result;
  }, [data, benchmarkData, selectedBenchmark]);

  if (loading) return <div className="chart-loading" role="status" aria-busy="true"><span className="sr-only">{t('chart_loading')}</span><SkeletonChart /></div>;
  if (!data.length || (recorded && data.length < 2)) return <div className="chart-empty"><p>{t(recorded ? 'journal_need_two' : 'chart_empty')}</p><div className="chart-pills">{RANGES.map(([r, l]) => <button key={r} className={`chart-pill${range === r ? ' chart-pill--on' : ''}`} aria-pressed={range === r} onClick={() => setRange(r)}>{rangeLabel(r, l, lang)}</button>)}</div></div>;

  // A purchase raises the value, not the return: the reconstruction carries both.
  const change = d => (d.growth ? d.growth / data[0].growth - 1 : data[0].val > 0 ? d.val / data[0].val - 1 : 0) * 100;
  const isCompareActive = selectedBenchmark !== 'none' && alignedBenchmark.length > 0;
  
  let firstBenchVal = 1;
  if (isCompareActive) {
    firstBenchVal = alignedBenchmark[0].rawVal || 1;
  }

  const chartPoints = data.map((d, i) => ({
    ts: d.ts,
    plotVal: isCompareActive ? change(d) : d.val,
    originalVal: d.val
  }));

  const benchPoints = isCompareActive 
    ? alignedBenchmark.map(pt => ({
        index: pt.index,
        plotVal: ((pt.rawVal - firstBenchVal) / firstBenchVal) * 100,
        originalVal: pt.rawVal
      }))
    : [];

  const vals = data.map(d => d.val);
  const plotVals = chartPoints.map(p => p.plotVal);
  const allPlotVals = [...plotVals];
  if (benchPoints.length) {
    benchPoints.forEach(p => allPlotVals.push(p.plotVal));
  }

  const minV = Math.min(...allPlotVals), maxV = Math.max(...allPlotVals);
  const span = maxV - minV || 1;
  const W = 400, H = 180;
  const x = i => (data.length > 1 ? (i / (data.length - 1)) * W : W / 2);
  const y = v => H - (v - minV) / span * (H - 8) - 4;

  const pts = chartPoints.map((p, i) => `${x(i).toFixed(1)},${y(p.plotVal).toFixed(1)}`).join(' ');
  const areaPts = `0,${H} ${pts} ${W},${H}`;
  
  const last = data[data.length-1]?.val || 0;
  const canCalculateChange = data[0].val > 0;
  const pct = change(data[data.length-1]);
  const up = pct >= 0;
  // DS §7: a single series is drawn in ink; direction lives in the delta.
  const color = 'var(--ink-1)';
  const clipId = `${markId}-clip`, fillId = `${markId}-fill`;
  const marks = (isCompareActive ? percentMarks(minV, maxV) : moneyMarks(minV, maxV)).map(m => ({ label: m.label, at: y(m.value) / H * 100 }));
  
  // Format dates appropriately based on chart scope & locale
  const fmtDate = (ts, onAxis = false) => {
    const d = new Date(ts * 1000);
    const locale = lang === 'de' ? 'de-DE' : lang === 'zh' ? 'zh-CN' : 'en-US';
    // A recorded day is stored as its end in UTC; read in local time it
    // would already be the next day east of Greenwich.
    const timeZone = recorded ? 'UTC' : undefined;

    if (range === '5d') {
      return d.toLocaleDateString(locale, { weekday: onAxis ? undefined : 'short', day: '2-digit', month: '2-digit', timeZone });
    }
    if (range === '1y') {
      return d.toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: '2-digit', timeZone });
    }
    if (range === 'max') {
      return d.toLocaleDateString(locale, { month: '2-digit', year: 'numeric', timeZone });
    }
    return d.toLocaleDateString(locale, { day: 'numeric', month: 'short', timeZone });
  };

  const benchPts = benchPoints.map(pt => `${x(pt.index).toFixed(1)},${y(pt.plotVal).toFixed(1)}`).join(' ');
  
  let benchPct = 0;
  if (benchPoints.length) {
    benchPct = benchPoints[benchPoints.length - 1].plotVal;
  }

  return (
    <div className="chart-wrap">
      <div className="chart-header">
        <div className="chart-header__left">
          {/* Embedded under the hero the figure would repeat the net worth
              one panel above — and differ from it, because history ends
              at the last close. The history screen keeps it. */}
          {!embedded && <div className="chart-val" data-private>{fmt(last)}</div>}
          <div className={`chart-pct ${up?'up':'dn'}`}>
            <span data-private>{recorded ? t('history_value_change') + ': ' : estimate.traded ? t('history_return') + ': ' : ''}{canCalculateChange ? `${up ? '+' : ''}${fmtPercent(pct, 2)}` : '—'} ({rangeLabel(range, RANGES.find(x => x[0] === range)?.[1] || range, lang)})</span>
            {isCompareActive && (
              <span className="chart-pct__bench">
                <span className="chart-pct__sep">•</span> vs. {BENCHMARKS.find(b => b.id === selectedBenchmark)?.label}: {benchPct >= 0 ? '+' : ''}{fmtPercent(benchPct, 2)}
              </span>
            )}
          </div>
        </div>
        <div className="chart-header__right">
          <div className="chart-pills">
            {RANGES.map(([r,l]) => (
              <button key={r} className={`chart-pill${range===r?' chart-pill--on':''}`} onClick={() => setRange(r)}>{range === r && <SlideMark id={`${markId}-range`} />}{rangeLabel(r, l, lang)}</button>
            ))}
          </div>
          <div className="chart-compare">
            <span className="chart-compare__lbl">{t('comp_lbl') || 'Compare:'}</span>
            {loadingBenchmark && <span className="cx-spinner" />}
            {benchmarkError && <span className="u-ink-3">{t('benchmark_unavailable')}</span>}
            <div className="chart-pills">
              {BENCHMARKS.map(b => (
                <button
                  key={b.id}
                  aria-describedby={(isDemo || recorded) && b.id !== 'none' ? benchNoteId : undefined}
                  disabled={((isDemo || recorded) && b.id !== 'none') || (b.id === 'custom' && !validBenchmark(customWeights))}
                  title={isDemo ? t('sample_data') : b.title || b.label}
                  aria-pressed={((isDemo || recorded) ? 'none' : selectedBenchmark) === b.id}
                  className={`chart-pill chart-pill--sm${((isDemo || recorded) ? 'none' : selectedBenchmark) === b.id ? ' chart-pill--on' : ''}`}
                  onClick={() => setSelectedBenchmark(b.id)}
                >
                  {((isDemo || recorded) ? 'none' : selectedBenchmark) === b.id && <SlideMark id={`${markId}-bench`} />}
                  {b.label}
                </button>
              ))}
            </div>
            {(isDemo || recorded) && <p className="chart-compare__note" id={benchNoteId}>{t(isDemo ? 'bench_demo_off' : 'bench_recorded_off')}</p>}
          </div>
        </div>
      </div>
      
      <div className="chart-frame">
      <ChartScale marks={marks} />
      <div className="chart-plot">
      <ChartGrid marks={marks} />
      <svg 
        key={range} 
        viewBox={`0 0 ${W} ${H}`} 
        preserveAspectRatio="none" 
        shapeRendering="geometricPrecision" 
        textRendering="optimizeLegibility" 
        className="chart-svg" 
        tabIndex={0}
        role="slider"
        aria-label={t('perf_title')}
        aria-valuemin={0}
        aria-valuemax={data.length - 1}
        aria-valuenow={hoveredIdx ?? data.length - 1}
        aria-valuetext={isPrivacyMode ? '••••' : `${fmtDate(data[hoveredIdx ?? data.length - 1].ts)}: ${fmt(data[hoveredIdx ?? data.length - 1].val)}`}
        onFocus={() => setHoveredIdx(data.length - 1)}
        onKeyDown={e => {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
          e.preventDefault();
          setHoveredIdx(i => e.key === 'Home' ? 0 : e.key === 'End' ? data.length - 1 : Math.max(0, Math.min(data.length - 1, (i ?? data.length - 1) + (e.key === 'ArrowLeft' ? -1 : 1))));
        }}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const xRel = ((e.clientX - rect.left) / rect.width) * W;
          const idx = Math.max(0, Math.min(data.length - 1, Math.round((xRel / W) * (data.length - 1))));
          setHoveredIdx(idx);
        }}
        onMouseLeave={() => setHoveredIdx(null)}
        onTouchMove={(e) => {
          if (e.touches && e.touches[0]) {
            const rect = e.currentTarget.getBoundingClientRect();
            const xRel = ((e.touches[0].clientX - rect.left) / rect.width) * W;
            const idx = Math.max(0, Math.min(data.length - 1, Math.round((xRel / W) * (data.length - 1))));
            setHoveredIdx(idx);
          }
        }}
        onTouchEnd={() => setHoveredIdx(null)}
      >
        <defs>
          {/* The series draws in left to right when a range first
              renders: the clip rect scales open. A clip survives
              preserveAspectRatio="none", which a stroke-dashoffset
              trick would not. */}
          <clipPath id={clipId}>
            <rect className="chart-wipe" x="0" y="0" width={W} height={H} />
          </clipPath>
          <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.16" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {isCompareActive && (
          <line className="chart-zero-line" x1="0" y1={y(0).toFixed(1)} x2={W} y2={y(0).toFixed(1)} />
        )}
        <g clipPath={`url(#${clipId})`}>
          <polygon points={areaPts} fill={`url(#${fillId})`} />
          {benchPts && (
            <polyline points={benchPts} fill="none" stroke="var(--ink-3)" strokeOpacity="0.7" strokeWidth="1.5" strokeDasharray="4,4" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          )}
          <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </g>
        
      </svg>
        {hoveredIdx !== null && chartPoints[hoveredIdx] && (() => {
          const px = `${(x(hoveredIdx) / W * 100).toFixed(3)}%`;
          const py = `${(y(chartPoints[hoveredIdx].plotVal) / H * 100).toFixed(3)}%`;
          const bench = isCompareActive ? benchPoints.find(pt => pt.index === hoveredIdx) : null;
          return (
            <>
              <div className="chart-crosshair" style={{ left: px }} />
              {bench && (
                <div className="chart-marker chart-marker--bench" style={{ left: px, top: `${(y(bench.plotVal) / H * 100).toFixed(3)}%` }} />
              )}
              <div className="chart-marker" style={{ left: px, top: py, '--marker': color }} />
            </>
          );
        })()}
        {/* The latest value, marked until a pointer or key asks for another day. */}
        {hoveredIdx === null && <div className="chart-marker chart-marker--last" style={{ left: '100%', top: `${(y(chartPoints[chartPoints.length - 1].plotVal) / H * 100).toFixed(3)}%` }} />}
      {/* Floating Tooltip Box */}
        {hoveredIdx !== null && chartPoints[hoveredIdx] && (
          <div
            className={`chart-tooltip${x(hoveredIdx) > W / 2 ? ' chart-tooltip--left' : ''}`}
            style={{ left: `${(x(hoveredIdx) / W * 100).toFixed(3)}%` }}
          >
            <span className="chart-tooltip__date">
              {fmtDate(chartPoints[hoveredIdx].ts)}
            </span>
            <div className="chart-tooltip__row">
              <span className="chart-tooltip__dot" style={{ background: color }} />
              <span className="chart-tooltip__label">Portfolio</span>
              <span className="chart-tooltip__val">
                {isCompareActive ? (
                  `${chartPoints[hoveredIdx].plotVal >= 0 ? '+' : ''}${fmtPercent(chartPoints[hoveredIdx].plotVal, 2)}`
                ) : (
                  <span data-private>{fmt(chartPoints[hoveredIdx].originalVal)}</span>
                )}
              </span>
            </div>
            {isCompareActive && benchPoints.find(pt => pt.index === hoveredIdx) && (
              <div className="chart-tooltip__row">
                <span className="chart-tooltip__dot chart-tooltip__dot--neutral" />
                <span className="chart-tooltip__label">
                  {BENCHMARKS.find(b => b.id === selectedBenchmark)?.label}
                </span>
                <span className="chart-tooltip__val">
                  {`${benchPoints.find(pt => pt.index === hoveredIdx).plotVal >= 0 ? '+' : ''}${fmtPercent(benchPoints.find(pt => pt.index === hoveredIdx).plotVal, 2)}`}
                </span>
              </div>
            )}
          </div>
        )}
      </div>
      <ChartDates points={spreadIndexes(data.length).map(i => ({ at: x(i) / W * 100, label: fmtDate(data[i].ts, true) }))} />
      </div>
      {coverage < 100 && (
        <div className="chart-coverage">
          {t('coverage')}: {coverage}% ({Math.round(holdings.length * coverage / 100)}/{holdings.length})
        </div>
      )}
      {/* The overview names the estimate in one line; the history screen explains it. */}
      <p className="workspace-note">{t(recorded ? 'history_recorded_note' : isDemo ? 'sample_data' : embedded ? 'history_estimated_short' : 'history_estimated_note')}{!sourcePicked && !recorded && !isDemo && ' ' + t('history_auto_note')}</p>
    </div>
  );
}
