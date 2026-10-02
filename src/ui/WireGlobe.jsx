import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { gsap } from '../lib/gsap';
import { REDUCED_MOTION } from '../lib/motion';

/**
 * Line-art globe for the start page (DS §1, §13): wireframe sphere in
 * --line-hard with the major exchanges marked. Exchanges open right now
 * get a --signal spike (violet = live, DS §2); closed ones a quiet dot.
 * The globe leans toward the pointer (GSAP quickTo) and turns at one
 * revolution per ~2 min. Static under prefers-reduced-motion.
 * Loaded lazily so Three.js never ships with the terminal screens.
 */

// [lat, lon, open UTC hour, close UTC hour] — regular sessions, approximate.
const EXCHANGES = [
  [40.71, -74.01, 13.5, 20],   // NYSE / Nasdaq
  [43.65, -79.38, 13.5, 20],   // TSX
  [51.51, -0.09, 8, 16.5],     // LSE
  [50.11, 8.68, 7, 15.5],      // XETRA
  [35.68, 139.77, 0, 6],       // TSE
  [22.28, 114.16, 1.5, 8],     // HKEX
  [31.23, 121.47, 1.5, 7],     // SSE
  [-33.87, 151.21, 0, 6],      // ASX
  [19.08, 72.88, 3.75, 10],    // NSE
];

const R = 1.7;
const toXYZ = (lat, lon, r) => {
  const phi = (90 - lat) * Math.PI / 180;
  const theta = (lon + 180) * Math.PI / 180;
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
};

function isOpen([, , open, close], now = new Date()) {
  const day = now.getUTCDay();
  if (day === 0 || day === 6) return false;
  const h = now.getUTCHours() + now.getUTCMinutes() / 60;
  return h >= open && h < close;
}

function Markers({ colors }) {
  const { dots, spikes } = useMemo(() => {
    const closed = [], open = [];
    EXCHANGES.forEach(ex => {
      if (isOpen(ex)) open.push(toXYZ(ex[0], ex[1], R), toXYZ(ex[0], ex[1], R * 1.25));
      else closed.push(toXYZ(ex[0], ex[1], R * 1.005));
    });
    return {
      dots: new THREE.BufferGeometry().setFromPoints(closed),
      spikes: new THREE.BufferGeometry().setFromPoints(open),
    };
  }, []);
  return (
    <>
      <points geometry={dots}>
        <pointsMaterial color={colors.ink} size={5} sizeAttenuation={false} />
      </points>
      <lineSegments geometry={spikes}>
        <lineBasicMaterial color={colors.signal} />
      </lineSegments>
    </>
  );
}

function Globe({ colors, tilt }) {
  const spin = useRef(null);
  const lean = useRef(null);
  useFrame((_, dt) => {
    if (spin.current) spin.current.rotation.y += dt * 0.05;
    if (lean.current) { lean.current.rotation.x = tilt.x; lean.current.rotation.z = tilt.z; }
  });
  return (
    <group ref={lean}>
      <group rotation={[0.35, 0, 0.12]}>
        <group ref={spin} rotation={[0, 0.6, 0]}>
          <mesh>
            <icosahedronGeometry args={[R, 3]} />
            <meshBasicMaterial color={colors.line} wireframe />
          </mesh>
          <Markers colors={colors} />
        </group>
      </group>
    </group>
  );
}

const token = (name, fallback) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

export default function WireGlobe({ className }) {
  const colors = useMemo(() => ({
    line: token('--line-hard', '#363533'),
    ink: token('--ink-3', '#8A857E'),
    signal: token('--signal', '#A78BFA'),
  }), []);

  // Pointer lean, eased by GSAP; read every frame by <Globe>.
  const tilt = useRef({ x: 0, z: 0 }).current;
  useEffect(() => {
    if (REDUCED_MOTION) return;
    const toX = gsap.quickTo(tilt, 'x', { duration: 0.8, ease: 'power3.out' });
    const toZ = gsap.quickTo(tilt, 'z', { duration: 0.8, ease: 'power3.out' });
    const onMove = e => {
      toX(((e.clientY / window.innerHeight) - 0.5) * 0.35);
      toZ(((e.clientX / window.innerWidth) - 0.5) * -0.35);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [tilt]);

  return (
    <div className={className} aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0, 4.4], fov: 45 }}
        dpr={[1, 2]}
        frameloop={REDUCED_MOTION ? 'demand' : 'always'}
        gl={{ antialias: true, alpha: true }}
        fallback={null}
      >
        <Globe colors={colors} tilt={tilt} />
      </Canvas>
    </div>
  );
}
