import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cameraPose, FOV } from './cameraPath';
import { makeView, POSE_KEYS } from './project';
import { pillarPosition, arrangementAt } from '../../lib/sculpture';
import { damp } from '../../lib/spring';

/**
 * The sculpture without WebGL, drawn in SVG through the *same* camera as the
 * 3D scene (cameraPath + project.js): same pose along the scroll, same field
 * of view, same arrangement, same damping. It stands in while the 3D chunk
 * loads, when WebGL is missing or lost, and on weak devices; because the
 * geometry matches pixel for pixel, the hand-over to 3D only adds light.
 * It also plays the entrance (pillars rise, largest first); the 3D scene
 * starts fully grown and waits for it (`onEntered`).
 *
 * Rendering is on demand: a frame is drawn while the camera, the
 * arrangement, a lift or the entrance moves, then the loop stops.
 */
const PLINTH_H = 0.3;
const GROW_MS = 900, STAGGER_MS = 60, START_MS = 150;
const ease = k => 1 - (1 - k) ** 3;
const pts = list => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

/** Faces of an axis-aligned box seen from `eye`, as screen polygons. */
function boxFaces(view, cx, cz, half, y0, y1, halfZ = half) {
  const { eye, project } = view;
  const x0 = cx - half, x1 = cx + half, z0 = cz - halfZ, z1 = cz + halfZ;
  const P = (x, y, z) => project(x, y, z);
  const faces = [];
  if (eye.z > z1) faces.push({ kind: 'front', pts: [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)] });
  if (eye.z < z0) faces.push({ kind: 'front', pts: [P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0)] });
  if (eye.x > x1) faces.push({ kind: 'side', pts: [P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1)] });
  if (eye.x < x0) faces.push({ kind: 'side', pts: [P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0)] });
  if (eye.y > y1) faces.push({ kind: 'top', pts: [P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0)] });
  return faces;
}

/** The twelve edges of a box, as one SVG path (the dashed loss outline). */
function boxEdges(view, cx, cz, half, y0, y1) {
  const c = [];
  for (const y of [y0, y1]) for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) c.push(view.project(cx + x * half, y, cz + z * half));
  const seg = (a, b) => `M${c[a][0].toFixed(1)},${c[a][1].toFixed(1)}L${c[b][0].toFixed(1)},${c[b][1].toFixed(1)}`;
  return [0, 1, 2, 3].flatMap(i => [seg(i, (i + 1) % 4), seg(i + 4, ((i + 1) % 4) + 4), seg(i, i + 4)]).join('');
}

export default function SculptureFallback({ sculpture, progress, subscribe, layout, frame, reduced, selected, hovered, onSelect, onHover, hidden, onEntered }) {
  const svg = useRef(null);
  const [size, setSize] = useState(null);
  const [, setFrame] = useState(0);
  const sim = useRef(null);
  const loop = useRef(0);
  const enteredRef = useRef(false);
  const rankOf = useRef(new Map());

  if (!sim.current) {
    const p0 = reduced ? 0 : progress.current;
    rankOf.current = new Map([...sculpture.pillars].sort((a, b) => b.value - a.value).map((p, i) => [p.key, i]));
    sim.current = {
      pose: cameraPose(p0, sculpture, null, layout, frame),
      t: reduced ? 1 : arrangementAt(p0),
      lift: new Map(sculpture.pillars.map(p => [p.key, 0])),
      start: null,
      last: null,
    };
  }

  // Measure the figure: the SVG covers it exactly like the WebGL canvas.
  useLayoutEffect(() => {
    const el = svg.current?.parentElement;
    if (!el) return undefined;
    const read = () => setSize(prev => {
      const w = el.clientWidth, h = el.clientHeight;
      return prev && prev.w === w && prev.h === h ? prev : { w, h };
    });
    read();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(read) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);

  // The band arrives with the first layout pass: before the first frame is
  // drawn, start from it instead of gliding there.
  useLayoutEffect(() => {
    const s = sim.current;
    if (s.start == null) s.pose = cameraPose(reduced ? 0 : progress.current, sculpture, null, layout, frame);
  }, [frame, layout, reduced, sculpture, progress]);

  const state = useRef({});
  state.current = { selected, hovered, layout, frame, reduced, hidden };

  // One step of the simulation; returns true while something still moves.
  const step = now => {
    const s = sim.current, st = state.current;
    const dt = s.last == null ? 1 / 60 : Math.min((now - s.last) / 1000, 0.1);
    s.last = now;
    if (s.start == null) s.start = now;
    const p = st.reduced ? 0 : progress.current;
    const goal = cameraPose(p, sculpture, st.selected, st.layout, st.frame);
    let moving = false;
    const lambda = st.reduced ? 60 : 5;
    for (const k of POSE_KEYS) {
      s.pose[k] = damp(s.pose[k], goal[k], lambda, dt);
      if (Math.abs(s.pose[k] - goal[k]) > 1e-4) moving = true;
    }
    const tGoal = st.reduced ? 1 : arrangementAt(p);
    s.t = damp(s.t, tGoal, 6, dt);
    if (Math.abs(s.t - tGoal) > 1e-4) moving = true; else s.t = tGoal;
    for (const pl of sculpture.pillars) {
      const target = pl.key === st.selected ? 0.24 : pl.key === st.hovered ? 0.09 : 0;
      const v = damp(s.lift.get(pl.key), target, 14, dt);
      s.lift.set(pl.key, Math.abs(v - target) < 1e-4 ? target : v);
      if (v !== target && Math.abs(v - target) >= 1e-4) moving = true;
    }
    const growing = !st.reduced && now - s.start < START_MS + (sculpture.pillars.length - 1) * STAGGER_MS + GROW_MS;
    if (!growing && !enteredRef.current) {
      enteredRef.current = true;
      onEntered?.();
    }
    return moving || growing;
  };

  const kick = () => {
    if (loop.current || state.current.hidden) return;
    const tick = now => {
      const more = step(now);
      setFrame(f => (f + 1) % 1e6);
      loop.current = more && !state.current.hidden ? requestAnimationFrame(tick) : 0;
      if (!loop.current) sim.current.last = null;
    };
    loop.current = requestAnimationFrame(tick);
  };

  const kickRef = useRef(kick);
  kickRef.current = kick;
  useEffect(() => subscribe(() => kickRef.current()), [subscribe]); // scroll ticks
  useEffect(() => { kickRef.current(); }, [selected, hovered, layout, frame, reduced, hidden, size]);
  useEffect(() => () => cancelAnimationFrame(loop.current), []);

  const s = sim.current;
  const w = size?.w || 0, h = size?.h || 0;
  const view = w && h ? makeView(s.pose, FOV[layout] || FOV.side, w, h) : null;
  const now = typeof performance !== 'undefined' ? performance.now() : 0;
  const grow = key => {
    if (reduced || enteredRef.current || s.start == null) return reduced || enteredRef.current ? 1 : 0;
    const k = (now - s.start - START_MS - rankOf.current.get(key) * STAGGER_MS) / GROW_MS;
    return ease(Math.min(Math.max(k, 0), 1));
  };

  let body = null;
  if (view) {
    const half = sculpture.footprint / 2;
    const plinth = boxFaces(view, 0, 0, sculpture.plinth.w / 2, -PLINTH_H, 0, sculpture.plinth.d / 2);
    // Farther pillars first, so nearer ones cover them.
    const items = sculpture.pillars.map(p => {
      const at = pillarPosition(p, s.t);
      const d = Math.hypot(at.x - view.eye.x, at.z - view.eye.z);
      return { p, at, d };
    }).sort((a, b) => b.d - a.d);
    body = (
      <>
        {plinth.map((f, i) => <polygon key={i} points={pts(f.pts)} className={f.kind === 'top' ? 'sf-plinth-top' : 'sf-plinth-front'} />)}
        {items.map(({ p, at }) => {
          const g = grow(p.key);
          const lift = s.lift.get(p.key) || 0;
          const y0 = lift, hv = p.height * g, hc = Math.min(p.costHeight, p.height) * g;
          const active = p.key === selected || p.key === hovered;
          const faces = [];
          // Vertical faces in two parts: the cost core and, above it, the gain.
          boxFaces(view, at.x, at.z, half, y0, y0 + Math.max(hc, 0.001)).forEach(f => {
            if (f.kind !== 'top') faces.push({ ...f, cls: f.kind === 'side' ? 'sf-side' : 'sf-core' });
          });
          if (hv > hc + 1e-3) {
            boxFaces(view, at.x, at.z, half, y0 + hc, y0 + hv).forEach(f => {
              if (f.kind !== 'top') faces.push({ ...f, cls: f.kind === 'side' ? 'sf-gain sf-gain--side' : 'sf-gain' });
            });
          }
          const top = boxFaces(view, at.x, at.z, half, y0, y0 + Math.max(hv, 0.001)).find(f => f.kind === 'top');
          const lossTop = p.costHeight > p.height ? y0 + p.costHeight * g : null;
          return (
            <g key={p.key} className={`sf-pillar${active ? ' is-active' : ''}`} onClick={() => onSelect(p.key)} onPointerEnter={() => onHover(p.key)} onPointerLeave={() => onHover(null)}>
              {faces.map((f, i) => <polygon key={i} points={pts(f.pts)} className={f.cls} />)}
              {top && <polygon points={pts(top.pts)} className={hv > hc + 1e-3 ? 'sf-top sf-top--gain' : 'sf-top'} />}
              {lossTop != null && g > 0 && <path d={boxEdges(view, at.x, at.z, half, y0 + hv, lossTop)} className="sf-loss" />}
              {active && top && <polygon points={pts(top.pts)} className="sf-focus" />}
            </g>
          );
        })}
      </>
    );
  }

  return (
    <svg
      ref={svg}
      className={`sculpture__fallback${hidden ? ' is-hidden' : ''}`}
      viewBox={`0 0 ${w || 1} ${h || 1}`}
      aria-hidden="true"
      focusable="false"
    >
      {body}
    </svg>
  );
}
