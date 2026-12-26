/** Small label that opens a start-page section. */
export default function SectionSeam({ label }) {
  return <div className="cx-seam" role="separator" aria-label={label}><span aria-hidden="true">{label}</span></div>;
}
