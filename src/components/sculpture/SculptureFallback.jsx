/**
 * The sculpture without WebGL: the same pillars drawn in an oblique 2.5D
 * projection with SVG. Shown while the 3D chunk loads, when WebGL is missing
 * or lost, and on weak devices. Same data, same encoding, same selection.
 */
const U = 56;          // px per scene unit
const SKEW_X = 0.42;   // depth goes up-right
const SKEW_Y = 0.32;

export default function SculptureFallback({ sculpture, selected, hovered, onSelect, onHover, hidden }) {
  const f = sculpture.footprint * U;
  const dx = sculpture.footprint * U * SKEW_X, dy = sculpture.footprint * U * SKEW_Y;
  const project = (x, z) => [x * U - z * U * SKEW_X, -z * U * SKEW_Y];
  const width = (sculpture.width + 2.2) * U;
  const top = 3.4 * U + sculpture.depth * U * SKEW_Y;
  const viewW = width + dx * 2, viewH = top + 70;
  const ox = viewW / 2 - dx / 2, base = viewH - 40;
  // back rows first, then left to right, so nearer pillars cover farther ones
  const order = [...sculpture.pillars].sort((a, b) => a.z - b.z || a.x - b.x);
  const plinth = { w: sculpture.width + 1.5, d: sculpture.depth + 0.9 };
  const corners = [[-plinth.w / 2, plinth.d / 2], [plinth.w / 2, plinth.d / 2], [plinth.w / 2, -plinth.d / 2], [-plinth.w / 2, -plinth.d / 2]]
    .map(([x, z]) => project(x, z)).map(([x, y]) => `${ox + x},${base + y}`).join(' ');
  const [fl, fr] = [project(-plinth.w / 2, plinth.d / 2), project(plinth.w / 2, plinth.d / 2)];

  return (
    <svg className={`sculpture__fallback${hidden ? ' is-hidden' : ''}`} viewBox={`0 0 ${viewW} ${viewH}`} aria-hidden="true" focusable="false">
      <polygon points={corners} className="sf-plinth-top" />
      <polygon points={`${ox + fl[0]},${base + fl[1]} ${ox + fr[0]},${base + fr[1]} ${ox + fr[0]},${base + fr[1] + 16} ${ox + fl[0]},${base + fl[1] + 16}`} className="sf-plinth-front" />
      {order.map(p => {
        const [px, py] = project(p.x, p.z);
        const x = ox + px - f / 2, y0 = base + py + f * SKEW_Y * 0.5;
        const h = p.height * U, c = Math.min(p.costHeight, p.height) * U, ghost = Math.max(p.costHeight - p.height, 0) * U;
        const yTop = y0 - h;
        const active = p.key === selected || p.key === hovered;
        return (
          <g key={p.key} className={`sf-pillar${active ? ' is-active' : ''}`} onClick={() => onSelect(p.key)} onPointerEnter={() => onHover(p.key)} onPointerLeave={() => onHover(null)}>
            <ellipse cx={x + f / 2 + dx * 0.6} cy={y0 - dy * 0.3} rx={f * 0.9} ry={f * 0.22} className="sf-shadow" />
            {/* side face */}
            <polygon points={`${x + f},${y0} ${x + f + dx},${y0 - dy} ${x + f + dx},${yTop - dy} ${x + f},${yTop}`} className="sf-side" />
            {/* front face: cost core and, above it, the gain */}
            <rect x={x} y={y0 - c} width={f} height={c} className="sf-core" />
            {h > c && <rect x={x} y={yTop} width={f} height={h - c} className="sf-gain" />}
            {/* top face */}
            <polygon points={`${x},${yTop} ${x + dx},${yTop - dy} ${x + f + dx},${yTop - dy} ${x + f},${yTop}`} className={h > c ? 'sf-top sf-top--gain' : 'sf-top'} />
            {ghost > 0 && <rect x={x} y={yTop - ghost} width={f} height={ghost} className="sf-loss" />}
            {active && <rect x={x - 3} y={yTop - ghost - 3} width={f + 6} height={h + ghost + 6} className="sf-focus" />}
          </g>
        );
      })}
    </svg>
  );
}
