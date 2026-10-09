import { useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { REDUCED_MOTION } from '../lib/motion';

/**
 * Footer line-art (DS §1, §13): stacked market curves drifting in depth,
 * like a ridge plot of price paths. Lines only, --ink-3 fading out
 * toward the back rows; no fills, no glow. `active` pauses the render
 * loop while the footer is off-screen. Lazy chunk, shares Three.js with
 * the start-page globe.
 */
const ROWS = 16;
const POINTS = 180;
const WIDTH = 16;

function Ridges({ colors }) {
  const lines = useMemo(() => {
    const group = new THREE.Group();
    for (let r = 0; r < ROWS; r++) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(POINTS * 3), 3));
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

  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 0.35;
    lines.children.forEach(line => {
      const r = line.userData.row;
      const z = -6 + (r / (ROWS - 1)) * 6;
      const a = line.geometry.attributes.position.array;
      for (let i = 0; i < POINTS; i++) {
        const x = -WIDTH / 2 + (i / (POINTS - 1)) * WIDTH;
        const env = Math.exp(-(x * x) / 18);              // ridge peaks in the middle
        const y = env * (
          0.55 * Math.sin(x * 0.8 + t + r * 0.45) +
          0.25 * Math.sin(x * 2.1 - t * 1.4 + r * 0.9) +
          0.12 * Math.sin(x * 4.7 + t * 0.6 + r * 1.7)
        ) + 0.08 * Math.sin(x * 0.4 - t * 0.5);
        a[i * 3] = x; a[i * 3 + 1] = y; a[i * 3 + 2] = z;
      }
      line.geometry.attributes.position.needsUpdate = true;
    });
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
        frameloop={REDUCED_MOTION ? 'demand' : active ? 'always' : 'never'}
        gl={{ antialias: true, alpha: true }}
        fallback={null}
      >
        <Ridges colors={colors} />
      </Canvas>
    </div>
  );
}
