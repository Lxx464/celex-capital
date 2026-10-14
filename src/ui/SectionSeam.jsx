/**
 * Divider between start-page sections, drawn like a chart axis: ring-dot
 * index and mono label on the left, a tick ruler across, a running
 * count on the right. The ruler draws in once as it scrolls into view.
 */
export default function SectionSeam({ index, total, label }) {
  const pad = n => String(n).padStart(2, '0');
  return (
    <div className="cx-seam" role="separator" aria-label={`${pad(index)} · ${label}`}>
      <span className="cx-seam__dot" aria-hidden="true" />
      <span className="cx-seam__index num" aria-hidden="true">{pad(index)}</span>
      <span className="cx-seam__label" aria-hidden="true">{label}</span>
      <span className="cx-seam__rule" aria-hidden="true" />
      <span className="cx-seam__count num" aria-hidden="true">{pad(index)} / {pad(total)}</span>
    </div>
  );
}
