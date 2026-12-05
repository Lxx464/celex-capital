import { useMemo, useRef, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import '../lib/threeLog';
import { REDUCED_MOTION } from '../lib/motion';

/**
 * Footer line-art (DS §1, §13): stacked curves like a ridge plot, lines
 * only, --ink-3 fading toward the back rows; no fills, no glow. They are
 * texture, not data, so they do not drift: each line draws once from left
 * to right (the direction time runs on every chart here) when the footer
 * first comes into view, then the scene rests and nothing is rendered.
 * Lazy chunk; reduced motion shows the finished lines at once.
 */
const ROWS = 16;
const POINTS = 180;
const WIDTH = 16;
const DRAW_S = 1.4;   // whole draw-in, back rows start slightly later

function ridgeY(x, r) {
  const env = Math.exp(-(x * x) / 18);              // ridge peaks in the middle
  return env * (
    0.55 * Math.sin(x * 0.8 + r * 0.45) +
    0.25 * Math.sin(x * 2.1 + r * 0.9) +
    0.12 * Math.sin(x * 4.7 + r * 1.7)
  ) + 0.08 * Math.sin(x * 0.4);
}

function Ridges({ colors, active }) {
  const lines = useMemo(() => {
    const group = new THREE.Group();
    for (let r = 0; r < ROWS; r++) {
      const z = -6 + (r / (ROWS - 1)) * 6;
      const pos = new Float32Array(POINTS * 3);
      for (let i = 0; i < POINTS; i++) {
        const x = -WIDTH / 2 + (i / (POINTS - 1)) * WIDTH;
        pos[i * 3] = x; pos[i * 3 + 1] = ridgeY(x, r); pos[i * 3 + 2] = z;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setDrawRange(0, REDUCED_MOTION ? POINTS : 0);
      const front = r === ROWS - 1;
      const mat = new THREE.LineBasicMaterial({
        color: colors.front,
        transparent: true,
        opacity: front ? 0.85 : 0.08 + 0.42 * (r / ROWS),
      });
      const line = new THREE.Line(geo, mat);
      line.userData.row = r;
      group.add(line);
    }
    return group;
  }, [colors]);

  const start = useRef(null);
  const done = useRef(REDUCED_MOTION);
  const invalidate = useThree(state => state.invalidate);
  useEffect(() => { if (active && !done.current) invalidate(); }, [active, invalidate]);

  useFrame(({ clock }) => {
    if (done.current || !active) return;
    if (start.current === null) start.current = clock.elapsedTime;
    const t = (clock.elapsedTime - start.current) / DRAW_S;
    let finished = true;
    lines.children.forEach(line => {
      // back rows lag a little, so the front line leads like a cursor
      const lag = (1 - line.userData.row / (ROWS - 1)) * 0.25;
      const k = Math.min(Math.max((t - lag) / (1 - 0.25), 0), 1);
      const eased = 1 - (1 - k) ** 3;
      line.geometry.setDrawRange(0, Math.round(eased * POINTS));
      if (k < 1) finished = false;
    });
    if (finished) done.current = true;
    else invalidate();
  });

  return <primitive object={lines} />;
}

export default function MarketTerrain({ className, active = true }) {
  const colors = useMemo(() => {
    const css = getComputedStyle(document.documentElement);
    return {
      line: css.getPropertyValue('--line-hard').trim() || '#363533',
      front: css.getPropertyValue('--ink-3').trim() || '#928D86',
    };
  }, []);
  return (
    <div className={className} aria-hidden="true">
      <Canvas
        camera={{ position: [0, 3.2, 5.6], fov: 40 }}
        onCreated={({ camera }) => camera.lookAt(0, 0, -3)}
        dpr={[1, 2]}
        frameloop="demand"
        gl={{ antialias: true, alpha: true }}
        fallback={null}
      >
        <Ridges colors={colors} active={active} />
      </Canvas>
    </div>
  );
}
