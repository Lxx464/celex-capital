/**
 * The sculpture without WebGL: the same pillars drawn in an oblique 2.5D
 * projection with SVG. Shown while the 3D chunk loads, when WebGL is missing
 * or lost, and on weak devices. Same data, same encoding, same selection,
 * same two arrangements; it also plays the entrance (pillars rising), so the
 * 3D version can take over without repeating it.
 */
const U = 56;          // px per scene unit
const SKEW_X = 0.42;   // depth goes up-right
const SKEW_Y = 0.32;

export default function SculptureFallback({ sculpture, arranged, selected, hovered, onSelect, onHover, hidden }) {
  const f = sculpture.footprint * U;
  const dx = sculpture.footprint * U * SKEW_X, dy = sculpture.footprint * U * SKEW_Y;
  const project = (x, z) => [x * U - z * U * SKEW_X, -z * U * SKEW_Y];
  const plinth = sculpture.plinth;
  const width = (plinth.w + 0.7) * U;
  const top = 3.4 * U + plinth.d * U * SKEW_Y;
  const viewW = width + dx * 2, viewH = top + 70;
  const ox = viewW / 2 - dx / 2, base = viewH - 40;
  const spot = p => (arranged ? p.group : p.rank);
  // back rows first, then left to right, so nearer pillars cover farther ones
  const order = [...sculpture.pillars].sort((a, b) => spot(a).z - spot(b).z || spot(a).x - spot(b).x);
  const rankOf = new Map([...sculpture.pillars].sort((a, b) => b.value - a.value).map((p, i) => [p.key, i]));
  const corners = [[-plinth.w / 2, plinth.d / 2], [plinth.w / 2, plinth.d / 2], [plinth.w / 2, -plinth.d / 2], [-plinth.w / 2, -plinth.d / 2]]
    .map(([x, z]) => project(x, z)).map(([x, y]) => `${ox + x},${base + y}`).join(' ');
  const [fl, fr] = [project(-plinth.w / 2, plinth.d / 2), project(plinth.w / 2, plinth.d / 2)];

  return (
    <svg className={`sculpture__fallback${hidden ? ' is-hidden' : ''}`} data-arranged={arranged ? 1 : 0} viewBox={`0 0 ${viewW} ${viewH}`} aria-hidden="true" focusable="false">
      <polygon points={corners} className="sf-plinth-top" />
      <polygon points={`${ox + fl[0]},${base + fl[1]} ${ox + fr[0]},${base + fr[1]} ${ox + fr[0]},${base + fr[1] + 16} ${ox + fl[0]},${base + fl[1] + 16}`} className="sf-plinth-front" />
      {order.map(p => {
        // Two nested moves, like the 3D version: depth (into the row) and
        // sideways (along it); CSS runs them one after the other.
        const { x: sx, z: sz } = spot(p);
        const [zx, zy] = project(0, sz);
        const x = -f / 2, y0 = f * SKEW_Y * 0.5;
        const h = p.height * U, c = Math.min(p.costHeight, p.height) * U, ghost = Math.max(p.costHeight - p.height, 0) * U;
        const yTop = y0 - h;
        const active = p.key === selected || p.key === hovered;
        return (
          <g key={p.key} className="sf-x" style={{ transform: `translate(${ox + sx * U}px, ${base}px)` }}>
            <g className="sf-z" style={{ transform: `translate(${zx}px, ${zy}px)` }}>
              <g className={`sf-pillar${active ? ' is-active' : ''}`} style={{ '--i': rankOf.get(p.key) }} onClick={() => onSelect(p.key)} onPointerEnter={() => onHover(p.key)} onPointerLeave={() => onHover(null)}>
                <ellipse cx={x + f / 2 + dx * 0.6} cy={y0 - dy * 0.3} rx={f * 0.9} ry={f * 0.22} className="sf-shadow" />
                <g className="sf-rise">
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
              </g>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
