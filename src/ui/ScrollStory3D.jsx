import React, { useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { gsap } from '../lib/gsap';
import { REDUCED_MOTION } from '../lib/motion';

const token = (name, fallback) => {
  if (typeof window === 'undefined') return fallback;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
};

// ── Chapter 0: Cryptographic Zero-Knowledge Vault ───────────────────
function CryptographicVault({ colors, progress }) {
  const groupRef = useRef();
  const ringOuterRef = useRef();
  const ringGimbalRef = useRef();
  const corePolyRef = useRef();
  const calipersRef = useRef();

  // Procedural Reticle Tick Marks (outer dial)
  const { dialTicksGeo, caliperGeo } = useMemo(() => {
    const ticks = [];
    const count = 48;
    const rOuter = 2.2;
    const rInner = 2.05;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const isMajor = i % 4 === 0;
      const rIn = isMajor ? 1.95 : rInner;
      ticks.push(
        Math.cos(angle) * rIn, Math.sin(angle) * rIn, 0,
        Math.cos(angle) * rOuter, Math.sin(angle) * rOuter, 0
      );
    }
    const ticksGeo = new THREE.BufferGeometry();
    ticksGeo.setAttribute('position', new THREE.Float32BufferAttribute(ticks, 3));

    // 4 Caliper locking pins along cardinal axes
    const cal = [];
    const offsets = [
      [0, 1.8, 0], [0, -1.8, 0], [1.8, 0, 0], [-1.8, 0, 0]
    ];
    offsets.forEach(([x, y, z]) => {
      cal.push(x * 0.7, y * 0.7, z * 0.7, x, y, z);
    });
    const cGeo = new THREE.BufferGeometry();
    cGeo.setAttribute('position', new THREE.Float32BufferAttribute(cal, 3));

    return { dialTicksGeo: ticksGeo, caliperGeo: cGeo };
  }, []);

  useFrame((_, dt) => {
    if (ringOuterRef.current) ringOuterRef.current.rotation.z -= dt * 0.15;
    if (ringGimbalRef.current) {
      ringGimbalRef.current.rotation.x += dt * 0.35;
      ringGimbalRef.current.rotation.y += dt * 0.25;
    }
    if (corePolyRef.current) {
      corePolyRef.current.rotation.y += dt * 0.45;
      corePolyRef.current.rotation.z += dt * 0.2;
    }
  });

  // Visibility and morphing based on scroll progress
  // Peak at 0.0 -> 0.25, then dissolves smoothly
  const { scale, opacity } = useMemo(() => {
    if (progress > 0.32) return { scale: 0.001, opacity: 0 };
    const p = progress / 0.32;
    const fade = Math.max(0, 1 - p * p);
    return { scale: 0.85 + (1 - p) * 0.25, opacity: fade };
  }, [progress]);

  if (opacity <= 0.01) return null;

  return (
    <group ref={groupRef} scale={scale}>
      {/* Outer Precision Dial with Hairline Ticks */}
      <group ref={ringOuterRef}>
        <lineSegments geometry={dialTicksGeo}>
          <lineBasicMaterial color={colors.lineHard} transparent opacity={opacity * 0.85} />
        </lineSegments>
        <mesh>
          <ringGeometry args={[2.22, 2.24, 64]} />
          <meshBasicMaterial color={colors.line} side={THREE.DoubleSide} transparent opacity={opacity * 0.7} />
        </mesh>
      </group>

      {/* Gyroscopic Gimbal Ring */}
      <group ref={ringGimbalRef}>
        <mesh rotation={[Math.PI / 3, 0, 0]}>
          <ringGeometry args={[1.5, 1.54, 48]} />
          <meshBasicMaterial color={colors.signal} side={THREE.DoubleSide} transparent opacity={opacity * 0.75} />
        </mesh>
        {/* Orbital satellite beacons */}
        {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((ang, idx) => (
          <mesh key={idx} position={[Math.cos(ang) * 1.52, Math.sin(ang) * 1.52, 0]}>
            <sphereGeometry args={[0.04, 8, 8]} />
            <meshBasicMaterial color={colors.up} transparent opacity={opacity} />
          </mesh>
        ))}
      </group>

      {/* Cryptographic Dual Polyhedron Core */}
      <group ref={corePolyRef}>
        {/* Outer Icosahedron Wireframe */}
        <mesh>
          <icosahedronGeometry args={[0.95, 1]} />
          <meshBasicMaterial color={colors.lineHard} wireframe transparent opacity={opacity * 0.8} />
        </mesh>
        {/* Inner Octahedron (Mint Up Accent) */}
        <mesh>
          <octahedronGeometry args={[0.55, 0]} />
          <meshBasicMaterial color={colors.up} wireframe transparent opacity={opacity * 0.9} />
        </mesh>
      </group>

      {/* Cardinal Locking Calipers */}
      <group ref={calipersRef}>
        <lineSegments geometry={caliperGeo}>
          <lineBasicMaterial color={colors.signal} transparent opacity={opacity * 0.65} />
        </lineSegments>
      </group>
    </group>
  );
}

// ── Chapter 1: Global Multi-Exchange Liquidity Matrix ───────────────
const EXCHANGES = [
  { name: 'XETRA', lat: 50.11, lon: 8.68, code: 'FRA' },
  { name: 'NYSE', lat: 40.71, lon: -74.01, code: 'NYC' },
  { name: 'LSE', lat: 51.51, lon: -0.09, code: 'LON' },
  { name: 'TSE', lat: 35.68, lon: 139.77, code: 'TYO' },
  { name: 'SIX', lat: 47.37, lon: 8.54, code: 'ZUR' },
  { name: 'HKEX', lat: 22.28, lon: 114.16, code: 'HKG' },
  { name: 'SGX', lat: 1.35, lon: 103.82, code: 'SIN' },
  { name: 'ASX', lat: -33.87, lon: 151.21, code: 'SYD' },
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

// Creates quadratic 3D bezier curves bridging two coordinates across the globe
const createFlowArc = (p1, p2, altitude = 1.35) => {
  const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
  const len = mid.length();
  if (len > 0.0001) {
    mid.normalize().multiplyScalar(len * altitude);
  }
  const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
  const points = curve.getPoints(24);
  const geo = new THREE.BufferGeometry().setFromPoints(points);
  return { curve, geo };
};

function GlobalLiquidityMesh({ colors, progress }) {
  const globeRef = useRef();
  const packetsRef = useRef();

  // Activity window for Chapter 1: 0.18 -> 0.62 (peaks around 0.38)
  const factor = useMemo(() => {
    if (progress < 0.15 || progress > 0.65) return 0;
    const mid = 0.38;
    if (progress <= mid) {
      return (progress - 0.15) / (mid - 0.15);
    }
    return 1 - (progress - mid) / (0.65 - mid);
  }, [progress]);

  const R = 1.8;

  // Compute exchange coordinates, beacon spires and capital flow arcs
  const { beaconSpikesGeo, beaconCrownsGeo, flowArcs } = useMemo(() => {
    const spikes = [];
    const crowns = [];
    const positions = EXCHANGES.map(ex => toXYZ(ex.lat, ex.lon, R));

    positions.forEach(pos => {
      const top = pos.clone().multiplyScalar(1.22);
      spikes.push(pos.x, pos.y, pos.z, top.x, top.y, top.z);
      crowns.push(top.x, top.y, top.z);
    });

    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.Float32BufferAttribute(spikes, 3));

    const cGeo = new THREE.BufferGeometry();
    cGeo.setAttribute('position', new THREE.Float32BufferAttribute(crowns, 3));

    // Connect pairs with arcs
    const pairs = [
      [0, 1], // Frankfurt -> New York
      [1, 3], // New York -> Tokyo
      [2, 5], // London -> Hong Kong
      [4, 0], // Zurich -> Frankfurt
      [5, 6], // Hong Kong -> Singapore
    ];

    const arcs = pairs.map(([i, j]) => createFlowArc(positions[i], positions[j]));

    return {
      beaconSpikesGeo: sGeo,
      beaconCrownsGeo: cGeo,
      flowArcs: arcs,
    };
  }, []);

  // Animated flow packets along the arcs
  const packetGeo = useMemo(() => {
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(flowArcs.length * 3), 3));
    return pGeo;
  }, [flowArcs]);

  useFrame(({ clock }, dt) => {
    if (globeRef.current) {
      globeRef.current.rotation.y += dt * 0.14;
    }
    if (packetsRef.current && factor > 0) {
      const t = clock.elapsedTime * 0.55;
      const posAttr = packetGeo.attributes.position;
      flowArcs.forEach((arc, idx) => {
        const u = (t + idx * 0.22) % 1.0;
        const pt = arc.curve.getPointAt(u);
        posAttr.setXYZ(idx, pt.x, pt.y, pt.z);
      });
      posAttr.needsUpdate = true;
    }
  });

  if (factor <= 0.01) return null;

  return (
    <group ref={globeRef} scale={factor * 1.05} position={[0.8, 0, 0]}>
      {/* Geodesic Sphere Wireframe */}
      <mesh>
        <icosahedronGeometry args={[R, 3]} />
        <meshBasicMaterial color={colors.line} wireframe transparent opacity={factor * 0.55} />
      </mesh>

      {/* Equatorial Reference Ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[R * 1.01, R * 1.025, 64]} />
        <meshBasicMaterial color={colors.lineHard} side={THREE.DoubleSide} transparent opacity={factor * 0.7} />
      </mesh>

      {/* Exchange Spire Towers */}
      <lineSegments geometry={beaconSpikesGeo}>
        <lineBasicMaterial color={colors.signal} transparent opacity={factor * 0.85} />
      </lineSegments>

      {/* Exchange Crown Beacons */}
      <points geometry={beaconCrownsGeo}>
        <pointsMaterial color={colors.up} size={6} sizeAttenuation={false} transparent opacity={factor} />
      </points>

      {/* Capital Flow Arcs */}
      {flowArcs.map((arc, i) => (
        <line key={i} geometry={arc.geo}>
          <lineBasicMaterial color={colors.lineHard} transparent opacity={factor * 0.6} />
        </line>
      ))}

      {/* Animated Light Packets */}
      <points ref={packetsRef} geometry={packetGeo}>
        <pointsMaterial color={colors.up} size={5} sizeAttenuation={false} transparent opacity={factor * 0.9} />
      </points>
    </group>
  );
}

// ── Chapter 2: 3D Terminal Analytics Stack (Isometric Decomposition) ──
function AnalyticsStack({ colors, progress }) {
  const stackRef = useRef();

  // Activity window for Chapter 2: 0.48 -> 0.85 (peaks around 0.68)
  const factor = useMemo(() => {
    if (progress < 0.45 || progress > 0.88) return 0;
    const mid = 0.68;
    if (progress <= mid) {
      return (progress - 0.45) / (mid - 0.45);
    }
    return 1 - (progress - mid) / (0.88 - mid);
  }, [progress]);

  // Layer 1: Yield Performance Spline Curve and drop-lines
  const { yieldGeo, dropLinesGeo } = useMemo(() => {
    const pts = [];
    const drop = [];
    const count = 36;
    const width = 3.6;
    for (let i = 0; i <= count; i++) {
      const x = -width / 2 + (i / count) * width;
      // Exponential trajectory with natural market peaks
      const y = Math.sin(x * 1.8) * 0.35 + Math.cos(x * 3.4) * 0.18 + (x * 0.28) + 0.15;
      const z = 0;
      pts.push(new THREE.Vector3(x, y, z));

      if (i % 3 === 0) {
        drop.push(x, y, z, x, -0.8, z);
      }
    }
    const cGeo = new THREE.BufferGeometry().setFromPoints(pts);
    const dGeo = new THREE.BufferGeometry();
    dGeo.setAttribute('position', new THREE.Float32BufferAttribute(drop, 3));
    return { yieldGeo: cGeo, dropLinesGeo: dGeo };
  }, []);

  // Layer 2: Asset Allocation Concentric Arc Segments
  const allocationArcs = useMemo(() => {
    return [
      { rIn: 0.75, rOut: 0.92, start: 0, end: Math.PI * 1.25, col: colors.up },     // Equities (62%)
      { rIn: 0.75, rOut: 0.92, start: Math.PI * 1.28, end: Math.PI * 1.72, col: colors.signal }, // ETFs (22%)
      { rIn: 0.75, rOut: 0.92, start: Math.PI * 1.75, end: Math.PI * 1.98, col: colors.lineHard }, // Bonds (16%)
    ];
  }, [colors]);

  // Layer 3: Dividend Waterfall 3D Columns
  const dividendColumns = useMemo(() => {
    const cols = [];
    const heights = [0.4, 0.6, 0.45, 0.9, 0.75, 1.2, 0.8, 1.1, 0.95, 1.35, 1.1, 1.5];
    heights.forEach((h, i) => {
      cols.push({
        x: -1.35 + i * 0.25,
        h,
      });
    });
    return cols;
  }, []);

  useFrame((_, dt) => {
    if (stackRef.current) {
      // Gentle levitation
      stackRef.current.position.y = Math.sin(progress * 8) * 0.05;
    }
  });

  if (factor <= 0.01) return null;

  return (
    <group
      ref={stackRef}
      scale={factor}
      position={[0.9, 0.1, 0]}
      rotation={[0.38, -0.42, 0.12]}
    >
      {/* ── Layer 1 (Base): Yield Curve Terminal Plane ── */}
      <group position={[0, -0.9, -0.5]}>
        {/* Wireframe Base Board */}
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[3.8, 2.4, 8, 6]} />
          <meshBasicMaterial color={colors.line} wireframe transparent opacity={factor * 0.6} />
        </mesh>
        {/* Performance Spline */}
        <line geometry={yieldGeo} position={[0, 0.2, 0]}>
          <lineBasicMaterial color={colors.up} transparent opacity={factor * 0.95} />
        </line>
        {/* Vertical Drop Lines */}
        <lineSegments geometry={dropLinesGeo} position={[0, 0.2, 0]}>
          <lineBasicMaterial color={colors.lineHard} transparent opacity={factor * 0.55} />
        </lineSegments>
      </group>

      {/* ── Layer 2 (Middle): Asset Allocation Gyroscope ── */}
      <group position={[0.2, 0.2, 0.4]} rotation={[0.4, 0.2, 0]}>
        {allocationArcs.map((arc, idx) => (
          <mesh key={idx}>
            <ringGeometry args={[arc.rIn, arc.rOut, 32, 1, arc.start, arc.end - arc.start]} />
            <meshBasicMaterial color={arc.col} side={THREE.DoubleSide} transparent opacity={factor * 0.8} />
          </mesh>
        ))}
        {/* Core crosshair */}
        <lineSegments>
          <bufferGeometry attach="geometry" {...new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(-0.4, 0, 0), new THREE.Vector3(0.4, 0, 0),
            new THREE.Vector3(0, -0.4, 0), new THREE.Vector3(0, 0.4, 0)
          ])} />
          <lineBasicMaterial color={colors.lineHard} transparent opacity={factor * 0.7} />
        </lineSegments>
      </group>

      {/* ── Layer 3 (Top): Dividend Distribution Columns ── */}
      <group position={[-0.4, 0.9, 0.9]}>
        {dividendColumns.map((col, i) => (
          <group key={i} position={[col.x, col.h / 2, 0]}>
            <mesh>
              <boxGeometry args={[0.18, col.h, 0.18]} />
              <meshBasicMaterial color={i === 11 ? colors.up : colors.lineHard} wireframe transparent opacity={factor * 0.85} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

// ── Chapter 3: Command Runway & Terminal Landing Dock ────────────────
function TerminalCommandRunway({ colors, progress }) {
  // Emerges strongly at step 4 (progress > 0.72)
  const factor = useMemo(() => {
    if (progress < 0.68) return 0;
    return Math.min(1, (progress - 0.68) / 0.32);
  }, [progress]);

  const runwayRef = useRef();

  useFrame((_, dt) => {
    if (runwayRef.current && factor > 0 && !REDUCED_MOTION) {
      runwayRef.current.position.z = (runwayRef.current.position.z + dt * 0.5) % 1.0;
    }
  });

  if (factor <= 0.01) return null;

  return (
    <group position={[0, -1.9, 0]} scale={factor}>
      {/* Sliding perspective grid */}
      <group ref={runwayRef}>
        <gridHelper args={[24, 32, colors.lineHard, colors.line]} />
      </group>

      {/* Illuminated Landing Target Reticle directly below dropzone */}
      <group position={[0, 0.05, 1.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh>
          <ringGeometry args={[1.4, 1.44, 48]} />
          <meshBasicMaterial color={colors.signal} side={THREE.DoubleSide} transparent opacity={factor * 0.75} />
        </mesh>
        <mesh>
          <ringGeometry args={[0.8, 0.83, 36]} />
          <meshBasicMaterial color={colors.up} side={THREE.DoubleSide} transparent opacity={factor * 0.85} />
        </mesh>
      </group>
    </group>
  );
}

// ── Ambient Dimensional Particles ───────────────────────────────────
function AmbientMatrixDust({ colors }) {
  const points = useMemo(() => {
    const coords = [];
    for (let i = 0; i < 220; i++) {
      coords.push(
        (Math.random() - 0.5) * 16,
        (Math.random() - 0.5) * 12,
        (Math.random() - 0.5) * 14
      );
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3));
    return geo;
  }, []);

  const ref = useRef();
  useFrame((_, dt) => {
    if (ref.current && !REDUCED_MOTION) {
      ref.current.rotation.y += dt * 0.012;
    }
  });

  return (
    <points ref={ref} geometry={points}>
      <pointsMaterial color={colors.lineHard} size={1.8} sizeAttenuation={false} transparent opacity={0.35} />
    </points>
  );
}

// ── Orchestrated Camera Choreography ────────────────────────────────
function StoryCameraController({ progress, tilt }) {
  const { camera } = useThree();
  const posTarget = useRef(new THREE.Vector3(0, 0, 5.5));
  const lookTarget = useRef(new THREE.Vector3(0, 0, 0));

  useFrame(() => {
    // 4 Smooth Chapters in continuous 3D flight:
    // Act 0 (0.00 -> 0.28): Straight front view centered on Cryptographic Vault
    // Act 1 (0.28 -> 0.58): Camera glides left & slightly up; globe centered right
    // Act 2 (0.58 -> 0.85): Isometric elevated angle showcasing 3D analytics layers
    // Act 3 (0.85 -> 1.00): Overhead runway perspective looking down onto landing dock
    let tx = 0, ty = 0, tz = 5.5;
    let lx = 0, ly = 0, lz = 0;

    if (progress < 0.3) {
      const p = progress / 0.3;
      tx = p * -0.6;
      ty = p * 0.3;
      tz = 5.5 - p * 0.4;
      lx = p * 0.2;
    } else if (progress < 0.65) {
      const p = (progress - 0.3) / 0.35;
      tx = -0.6 + p * 0.2;
      ty = 0.3 + p * 0.6;
      tz = 5.1 - p * 0.5;
      lx = 0.2 + p * 0.4;
      ly = p * 0.1;
    } else {
      const p = Math.min(1, (progress - 0.65) / 0.35);
      tx = -0.4 * (1 - p);
      ty = 0.9 + p * 1.5;
      tz = 4.6 + p * 1.2;
      lx = 0.6 * (1 - p);
      ly = 0.1 - p * 1.2;
    }

    // Apply dampened mouse parallax tilt
    const finalTx = tx + (tilt?.z || 0) * 0.6;
    const finalTy = ty + (tilt?.x || 0) * 0.6;

    posTarget.current.lerp(new THREE.Vector3(finalTx, finalTy, tz), 0.08);
    lookTarget.current.lerp(new THREE.Vector3(lx, ly, lz), 0.08);

    camera.position.copy(posTarget.current);
    camera.lookAt(lookTarget.current);
  });

  return null;
}

// ── Main Export ─────────────────────────────────────────────────────
export default function ScrollStory3D({ progress = 0 }) {
  const colors = useMemo(() => ({
    line: token('--line-soft', '#262524'),
    lineHard: token('--line-hard', '#363533'),
    panel: token('--bg-panel', '#0F0F0E'),
    ink: token('--ink-3', '#8A857E'),
    signal: token('--signal', '#A78BFA'),
    up: token('--up', '#85EDA5'),
  }), []);

  // GSAP Mouse Tilt Parallax with inert damping
  const tilt = useRef({ x: 0, z: 0 }).current;
  useEffect(() => {
    if (REDUCED_MOTION) return;
    const toX = gsap.quickTo(tilt, 'x', { duration: 0.9, ease: 'power2.out' });
    const toZ = gsap.quickTo(tilt, 'z', { duration: 0.9, ease: 'power2.out' });

    const onMove = e => {
      const xNorm = (e.clientX / window.innerWidth - 0.5) * 2;
      const yNorm = (e.clientY / window.innerHeight - 0.5) * 2;
      toX(yNorm * 0.35);
      toZ(xNorm * -0.35);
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
        <AmbientMatrixDust colors={colors} />
        <CryptographicVault colors={colors} progress={progress} />
        <GlobalLiquidityMesh colors={colors} progress={progress} />
        <AnalyticsStack colors={colors} progress={progress} />
        <TerminalCommandRunway colors={colors} progress={progress} />
        <StoryCameraController progress={progress} tilt={tilt} />
      </Canvas>
    </div>
  );
}
