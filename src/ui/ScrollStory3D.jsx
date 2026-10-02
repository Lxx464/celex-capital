import React, { useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { gsap } from '../lib/gsap';
import { REDUCED_MOTION } from '../lib/motion';

const token = (name, fallback) => {
  if (typeof window === 'undefined') return fallback;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
};

// ── Chapter 0: Cryptographic Privacy Vault ──────────────────────────
function CryptographicVault({ colors, progress }) {
  const groupRef = useRef();
  const ring1Ref = useRef();
  const ring2Ref = useRef();
  const ring3Ref = useRef();
  const coreRef = useRef();

  useFrame((_, dt) => {
    if (ring1Ref.current) ring1Ref.current.rotation.z += dt * 0.4;
    if (ring2Ref.current) ring2Ref.current.rotation.x += dt * 0.6;
    if (ring3Ref.current) ring3Ref.current.rotation.y += dt * 0.5;
    if (coreRef.current) {
      coreRef.current.rotation.x += dt * 0.2;
      coreRef.current.rotation.y += dt * 0.3;
    }
  });

  // Calculate visibility/scale based on progress (peak around step 0: 0.0 -> 0.3)
  const scale = useMemo(() => {
    return Math.max(0, 1 - progress * 2.2);
  }, [progress]);

  if (scale <= 0.01) return null;

  return (
    <group ref={groupRef} scale={scale}>
      {/* Central Vault Key Core */}
      <group ref={coreRef}>
        <mesh>
          <dodecahedronGeometry args={[0.9, 0]} />
          <meshBasicMaterial color={colors.line} wireframe />
        </mesh>
        <mesh>
          <octahedronGeometry args={[0.55, 0]} />
          <meshBasicMaterial color={colors.up} transparent opacity={0.7} />
        </mesh>
      </group>

      {/* Lock Ring 1 */}
      <mesh ref={ring1Ref}>
        <ringGeometry args={[1.35, 1.42, 48]} />
        <meshBasicMaterial color={colors.lineHard} side={THREE.DoubleSide} transparent opacity={0.8} />
      </mesh>

      {/* Lock Ring 2 (Tilted) */}
      <mesh ref={ring2Ref} rotation={[Math.PI / 4, 0, 0]}>
        <ringGeometry args={[1.75, 1.82, 48]} />
        <meshBasicMaterial color={colors.signal} side={THREE.DoubleSide} transparent opacity={0.6} />
      </mesh>

      {/* Lock Ring 3 (Outer) */}
      <mesh ref={ring3Ref} rotation={[0, Math.PI / 3, 0]}>
        <ringGeometry args={[2.15, 2.22, 64]} />
        <meshBasicMaterial color={colors.lineHard} side={THREE.DoubleSide} transparent opacity={0.75} />
      </mesh>
    </group>
  );
}

// ── Chapter 1: Global Real-Time Financial Mesh ──────────────────────
const EXCHANGES = [
  [50.11, 8.68],    // Frankfurt XETRA
  [40.71, -74.01],  // New York NYSE
  [51.51, -0.09],   // London LSE
  [35.68, 139.77],  // Tokyo TSE
  [47.37, 8.54],    // Zurich SIX
  [22.28, 114.16],  // Hong Kong HKEX
];

const toXYZ = (lat, lon, r) => {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -r * Math.sin(phi) * Math.cos(theta),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.sin(theta)
  );
};

function GlobalMarketMesh({ colors, progress }) {
  const globeRef = useRef();

  useFrame((_, dt) => {
    if (globeRef.current) globeRef.current.rotation.y += dt * 0.12;
  });

  // Scale and opacity peaks around step 1 (progress 0.25 -> 0.7)
  const factor = useMemo(() => {
    if (progress < 0.1 || progress > 0.8) return 0;
    return Math.sin(((progress - 0.1) / 0.7) * Math.PI);
  }, [progress]);

  const { pointsGeo, spikesGeo } = useMemo(() => {
    const pts = [], spks = [];
    EXCHANGES.forEach(ex => {
      const v = toXYZ(ex[0], ex[1], 1.6);
      const vTop = toXYZ(ex[0], ex[1], 2.1);
      pts.push(v);
      spks.push(v, vTop);
    });
    return {
      pointsGeo: new THREE.BufferGeometry().setFromPoints(pts),
      spikesGeo: new THREE.BufferGeometry().setFromPoints(spks),
    };
  }, []);

  if (factor <= 0.01) return null;

  return (
    <group ref={globeRef} scale={factor * 1.05}>
      {/* Wireframe Sphere */}
      <mesh>
        <sphereGeometry args={[1.6, 24, 16]} />
        <meshBasicMaterial color={colors.line} wireframe transparent opacity={factor * 0.6} />
      </mesh>

      {/* Equatorial & Meridian Rings */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.61, 1.63, 64]} />
        <meshBasicMaterial color={colors.lineHard} side={THREE.DoubleSide} />
      </mesh>

      {/* Exchange Spikes & Beacons */}
      <points geometry={pointsGeo}>
        <pointsMaterial color={colors.up} size={6} sizeAttenuation={false} />
      </points>
      <lineSegments geometry={spikesGeo}>
        <lineBasicMaterial color={colors.signal} transparent opacity={0.8} />
      </lineSegments>
    </group>
  );
}

// ── Chapter 2: 3D Terminal Analytics Cards ──────────────────────────
function TerminalAnalyticsPlanes({ colors, progress }) {
  const groupRef = useRef();

  // Peaks around step 2 (progress 0.55 -> 0.95)
  const factor = useMemo(() => {
    if (progress < 0.4 || progress > 0.98) return 0;
    return Math.sin(((progress - 0.4) / 0.58) * Math.PI);
  }, [progress]);

  useFrame((_, dt) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(progress * Math.PI) * 0.25;
      groupRef.current.rotation.x = 0.15 + Math.cos(progress * Math.PI) * 0.1;
    }
  });

  const curvePoints = useMemo(() => {
    const pts = [];
    for (let x = -1.8; x <= 1.8; x += 0.1) {
      const y = Math.sin(x * 2.2) * 0.35 + (x * 0.25);
      pts.push(new THREE.Vector3(x, y, 0));
    }
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, []);

  if (factor <= 0.01) return null;

  return (
    <group ref={groupRef} scale={factor}>
      {/* Main Terminal Screen Plane */}
      <group position={[0, 0, 0]}>
        <mesh>
          <planeGeometry args={[3.8, 2.4]} />
          <meshBasicMaterial color={colors.panel} wireframe side={THREE.DoubleSide} />
        </mesh>
        {/* Ridge performance curve on the card */}
        <line geometry={curvePoints} position={[0, -0.2, 0.05]}>
          <lineBasicMaterial color={colors.up} />
        </line>
      </group>

      {/* Floating Donut Chart Card */}
      <group position={[1.4, 0.6, 0.8]} rotation={[0, -0.3, 0]}>
        <mesh>
          <ringGeometry args={[0.55, 0.8, 32]} />
          <meshBasicMaterial color={colors.signal} side={THREE.DoubleSide} transparent opacity={0.7} />
        </mesh>
      </group>

      {/* Floating Dividend Bars Plane */}
      <group position={[-1.4, -0.5, 0.7]} rotation={[0, 0.35, 0]}>
        <mesh>
          <planeGeometry args={[1.6, 1.2]} />
          <meshBasicMaterial color={colors.lineHard} wireframe side={THREE.DoubleSide} />
        </mesh>
        {/* Sample vertical columns */}
        {[-0.5, -0.25, 0, 0.25, 0.5].map((x, i) => (
          <lineSegments key={i} position={[x, -0.4, 0.05]}>
            <bufferGeometry attach="geometry" {...new THREE.BufferGeometry().setFromPoints([
              new THREE.Vector3(0, 0, 0),
              new THREE.Vector3(0, 0.3 + i * 0.12, 0)
            ])} />
            <lineBasicMaterial color={colors.up} />
          </lineSegments>
        ))}
      </group>
    </group>
  );
}

// ── Chapter 3: Grounded Launchpad Horizon Grid ──────────────────────
function LaunchpadHorizonGrid({ colors, progress }) {
  // Emerges strongly at the end (step 3: progress > 0.75)
  const factor = useMemo(() => {
    if (progress < 0.65) return 0;
    return Math.min(1, (progress - 0.65) / 0.35);
  }, [progress]);

  const gridRef = useRef();

  useFrame((_, dt) => {
    if (gridRef.current && factor > 0) {
      gridRef.current.position.z = (gridRef.current.position.z + dt * 0.4) % 1.0;
    }
  });

  if (factor <= 0.01) return null;

  return (
    <group position={[0, -1.8, 0]} scale={factor}>
      <group ref={gridRef}>
        <gridHelper args={[16, 24, colors.lineHard, colors.line]} />
      </group>
      {/* Central landing beacon ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <ringGeometry args={[1.2, 1.25, 48]} />
        <meshBasicMaterial color={colors.signal} side={THREE.DoubleSide} transparent opacity={0.65} />
      </mesh>
    </group>
  );
}

// ── Ambient Starfield ───────────────────────────────────────────────
function AmbientDust({ colors }) {
  const points = useMemo(() => {
    const coords = [];
    for (let i = 0; i < 180; i++) {
      coords.push(
        (Math.random() - 0.5) * 14,
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 12
      );
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3));
    return geo;
  }, []);

  const ref = useRef();
  useFrame((_, dt) => {
    if (ref.current && !REDUCED_MOTION) {
      ref.current.rotation.y += dt * 0.015;
    }
  });

  return (
    <points ref={ref} geometry={points}>
      <pointsMaterial color={colors.lineHard} size={1.6} sizeAttenuation={false} transparent opacity={0.4} />
    </points>
  );
}

// ── Camera Controller linked to Scroll & Mouse Tilt ─────────────────
function ScrollCamera({ progress, tilt }) {
  const { camera } = useThree();
  const currentPos = useRef(new THREE.Vector3(0, 0, 5.5));
  const currentLook = useRef(new THREE.Vector3(0, 0, 0));

  useFrame(() => {
    // Interpolate camera position according to scroll progress (0.0 to 1.0)
    // 0: Center front
    // 0.33: Slightly elevated
    // 0.66: Dynamic diagonal perspective
    // 1.0: Overhead perspective looking down to the launchpad grid
    let targetX = 0;
    let targetY = 0;
    let targetZ = 5.5;
    let lookY = 0;

    if (progress < 0.33) {
      const p = progress / 0.33;
      targetY = p * 0.8;
      targetZ = 5.5 - p * 0.5;
    } else if (progress < 0.66) {
      const p = (progress - 0.33) / 0.33;
      targetX = p * 1.4;
      targetY = 0.8 + p * 0.6;
      targetZ = 5.0 - p * 0.4;
      lookY = p * 0.2;
    } else {
      const p = (progress - 0.66) / 0.34;
      targetX = 1.4 * (1 - p);
      targetY = 1.4 + p * 1.2;
      targetZ = 4.6 + p * 1.4;
      lookY = -p * 0.8;
    }

    // Add parallax tilt
    const tx = targetX + (tilt?.z || 0) * 0.8;
    const ty = targetY + (tilt?.x || 0) * 0.8;

    currentPos.current.lerp(new THREE.Vector3(tx, ty, targetZ), 0.08);
    currentLook.current.lerp(new THREE.Vector3(0, lookY, 0), 0.08);

    camera.position.copy(currentPos.current);
    camera.lookAt(currentLook.current);
  });

  return null;
}

// ── Main ScrollStory3D Component ────────────────────────────────────
export default function ScrollStory3D({ progress = 0 }) {
  const colors = useMemo(() => ({
    line: token('--line-soft', '#262524'),
    lineHard: token('--line-hard', '#363533'),
    panel: token('--bg-panel', '#0F0F0E'),
    ink: token('--ink-3', '#8A857E'),
    signal: token('--signal', '#A78BFA'),
    up: token('--up', '#85EDA5'),
  }), []);

  // Mouse tilt parallax
  const tilt = useRef({ x: 0, z: 0 }).current;
  useEffect(() => {
    if (REDUCED_MOTION) return;
    const toX = gsap.quickTo(tilt, 'x', { duration: 0.8, ease: 'power2.out' });
    const toZ = gsap.quickTo(tilt, 'z', { duration: 0.8, ease: 'power2.out' });
    const onMove = e => {
      toX(((e.clientY / window.innerHeight) - 0.5) * 0.5);
      toZ(((e.clientX / window.innerWidth) - 0.5) * -0.5);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [tilt]);

  return (
    <div style={{ width: '100%', height: '100%', pointerEvents: 'none' }} aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0, 5.5], fov: 42 }}
        dpr={[1, 2]}
        frameloop={REDUCED_MOTION ? 'demand' : 'always'}
        gl={{ antialias: true, alpha: true }}
        fallback={null}
      >
        <AmbientDust colors={colors} />
        <CryptographicVault colors={colors} progress={progress} />
        <GlobalMarketMesh colors={colors} progress={progress} />
        <TerminalAnalyticsPlanes colors={colors} progress={progress} />
        <LaunchpadHorizonGrid colors={colors} progress={progress} />
        <ScrollCamera progress={progress} tilt={tilt} />
      </Canvas>
    </div>
  );
}
