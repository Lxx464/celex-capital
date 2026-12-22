export const BENCHMARK_ASSETS = [{ symbol: 'EUNL.DE', label: 'MSCI World · EUNL.DE' }, { symbol: 'CSPX.AS', label: 'S&P 500 · CSPX.AS' }, { symbol: 'EUNK.DE', label: 'MSCI Europe · EUNK.DE' }];
// The comparison buttons keep their stored ids; the line behind them is an
// accumulating ETF quoted in EUR. The portfolio is valued in EUR, and an index
// in USD would compare the dollar as well.
export const EUR_BENCHMARK = { '^GSPC': 'CSPX.AS', URTH: 'EUNL.DE' };
export const validBenchmark = weights => weights && BENCHMARK_ASSETS.every(a => Number.isFinite(weights[a.symbol]) && weights[a.symbol] >= 0 && weights[a.symbol] <= 100) && Math.abs(BENCHMARK_ASSETS.reduce((s, a) => s + weights[a.symbol], 0) - 100) < 0.005;
const day = ts => new Date(ts * 1000).toISOString().slice(0, 10);
export function combineBenchmark(weights, histories, fx = null) {
  if (!validBenchmark(weights)) throw Error('benchmark_invalid');
  const fxDays = fx ? new Map(fx.timestamps.map((ts, i) => [day(ts), fx.closes[i]])) : new Map();
  const series = BENCHMARK_ASSETS.filter(a => weights[a.symbol] > 0).map(a => {
    const h = histories[a.symbol];
    if (!h || !['EUR', 'USD'].includes(h.currency) || !h.timestamps?.length) throw Error('benchmark_unavailable');
    const prices = new Map();
    h.timestamps.forEach((ts, i) => {
      const date = day(ts), rate = h.currency === 'EUR' ? 1 : fxDays.get(date);
      if (Number.isFinite(h.closes[i]) && h.closes[i] > 0 && Number.isFinite(rate) && rate > 0) prices.set(date, h.closes[i] / rate);
    });
    return { weight: weights[a.symbol] / 100, prices };
  });
  const days = [...series[0].prices.keys()].filter(d => series.every(s => s.prices.has(d))).sort();
  if (days.length < 2) throw Error('benchmark_unavailable');
  return { currency: 'EUR', timestamps: days.map(d => Date.parse(d + 'T00:00:00Z') / 1000), closes: days.map(d => series.reduce((sum, s) => sum + s.weight * s.prices.get(d) / s.prices.get(days[0]) * 100, 0)) };
}
