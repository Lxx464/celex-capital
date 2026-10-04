import { useLang } from '../context/LangCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { useEffect, useState } from 'react';

export default function QuoteBadge({ holding }) {
  const t = useLang();
  const { isDemo } = usePortfolio();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    setNow(Date.now());
    if (isDemo || holding.quoteQuality !== 'fresh' || !Number.isFinite(holding.quoteFetchedAt)) return;
    const delay = holding.quoteFetchedAt + 180000 - Date.now();
    if (delay <= 0) return;
    const id = setTimeout(() => setNow(Date.now()), delay);
    return () => clearTimeout(id);
  }, [isDemo, holding.quoteQuality, holding.quoteFetchedAt]);
  const quality = isDemo ? 'sample' : holding.quoteQuality === 'fresh' && now - holding.quoteFetchedAt >= 180000 ? 'cached' : holding.quoteQuality || 'csv';
  const stamp = isDemo ? null : holding.quoteMarketAt || holding.quoteFetchedAt;
  const time = stamp ? new Date(stamp).toLocaleString(t('lang') === 'de' ? 'de-DE' : t('lang') === 'zh' ? 'zh-CN' : 'en-GB') : null;
  return <span className={`quote-badge quote-badge--${quality}`} title={`${t('quote_' + quality)}${time ? ' · ' + t(holding.quoteMarketAt ? 'quote_market_time' : 'quote_checked_at') + ' ' + time : ''}`}>
    <span className="quote-badge__dot" aria-hidden="true" />{t('quote_' + quality)}
    {time && <span className="quote-badge__time"> · {time}</span>}
  </span>;
}
