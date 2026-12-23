/**
 * Scale, grid and time axis shared by the charts. HTML over the stretched
 * SVG, so labels keep their shape and lines stay one pixel wide.
 * `marks` and `points` carry their position in percent of the plot.
 */
export function ChartScale({ marks }) {
  // The widest label holds the column open; the others are placed by height.
  const widest = marks.reduce((a, m) => (m.label.length > a.length ? m.label : a), '');
  return (
    <div className="chart-scale" data-private aria-hidden="true">
      <span className="chart-scale__size">{widest}</span>
      {marks.map(m => <span key={m.label} className="chart-scale__mark" style={{ top: `${m.at}%` }}>{m.label}</span>)}
    </div>
  );
}

export function ChartGrid({ marks }) {
  return <div className="chart-grid" aria-hidden="true">{marks.map(m => <i key={m.label} style={{ top: `${m.at}%` }} />)}</div>;
}

/** The outer labels sit flush with the plot, the rest centred on their point. Every other one gives way on phones. */
export function ChartDates({ points }) {
  return (
    <div className="chart-dates">
      {points.map((p, i) => {
        const place = i === 0 ? ' chart-date--first' : i === points.length - 1 ? ' chart-date--last' : i % 2 || i === points.length - 2 ? ' chart-date--minor' : '';
        return <span key={i} className={`chart-date${place}`} style={{ left: `${p.at}%` }}>{p.label}</span>;
      })}
    </div>
  );
}
