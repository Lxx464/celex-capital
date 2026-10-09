/**
 * Skeleton placeholders shaped like the content they stand in for, so the
 * layout does not jump when data lands. A slow sheen runs across them
 * (opacity only under prefers-reduced-motion). Screen readers get the
 * label once via the live region instead of a stack of empty boxes.
 */
const ROW_WIDTHS = ['72%', '58%', '84%', '64%', '77%', '52%'];

export function Skeleton({ w = '100%', h = 12, r, className = '' }) {
  return <span className={`cx-skel ${className}`} style={{ width: w, height: h, borderRadius: r }} aria-hidden="true" />;
}

function Rows({ count = 5 }) {
  return Array.from({ length: count }, (_, i) => (
    <div className="cx-skel-row" key={i}>
      <Skeleton w={56} h={10} />
      <Skeleton w={ROW_WIDTHS[i % ROW_WIDTHS.length]} h={12} />
      <Skeleton w={40} h={18} r={999} />
    </div>
  ));
}

function Kpis({ count = 3 }) {
  return (
    <div className="cx-skel-kpis">
      {Array.from({ length: count }, (_, i) => (
        <div className="cx-skel-kpi" key={i}>
          <Skeleton w={88} h={9} />
          <Skeleton w={i === 0 ? 168 : 112} h={i === 0 ? 30 : 18} />
        </div>
      ))}
    </div>
  );
}

const BAR_HEIGHTS = [22, 35, 18, 64, 41, 28, 52, 17, 46, 73, 31, 58];
export function SkeletonChart() {
  return (
    <div className="cx-skel-chart">
      {BAR_HEIGHTS.map((h, i) => <Skeleton key={i} h={`${h}%`} r={2} />)}
    </div>
  );
}

/** Panel-shaped loading state: `variant` picks the silhouette. */
export default function SkeletonPanel({ variant = 'rows', label, count }) {
  return (
    <section className="cx-panel cx-skel-panel" role="status" aria-busy="true">
      <span className="sr-only">{label}</span>
      <header className="cx-panel__head"><Skeleton w={120} h={10} /></header>
      {variant === 'kpis' && <Kpis count={count} />}
      {variant === 'chart' && <><Kpis count={3} /><SkeletonChart /></>}
      {variant === 'rows' && <div className="cx-skel-rows"><Rows count={count} /></div>}
    </section>
  );
}
