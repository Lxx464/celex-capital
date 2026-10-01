import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { REDUCED_MOTION } from '../lib/motion';

/**
 * Line-art 3D texture for onboarding surfaces (DS §1, §13): a wireframe
 * globe in --line-hard, no fills, no lights, no remote assets. Turns at
 * one revolution per ~2 min; static under prefers-reduced-motion.
 * Loaded lazily so Three.js never ships with the terminal screens.
 */
function Globe({ color }) {
  const ref = useRef(null);
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.y += dt * 0.05; });
  return (
    <mesh ref={ref} rotation={[0.35, 0, 0.12]}>
      <icosahedronGeometry args={[1.7, 3]} />
      <meshBasicMaterial color={color} wireframe />
    </mesh>
  );
}

export default function WireGlobe({ className }) {
  const color = getComputedStyle(document.documentElement).getPropertyValue('--line-hard').trim() || '#363533';
  return (
    <div className={className} aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0, 4.2], fov: 45 }}
        dpr={[1, 2]}
        frameloop={REDUCED_MOTION ? 'demand' : 'always'}
        gl={{ antialias: true, alpha: true }}
        fallback={null}
      >
        <Globe color={color} />
      </Canvas>
    </div>
  );
}
