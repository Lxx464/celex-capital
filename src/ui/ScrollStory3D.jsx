import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { REDUCED_MOTION } from '../lib/motion';

const token = (name, fallback) => {
  if (typeof window === 'undefined') return fallback;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
};

const useCelexPalette = () => {
  return useMemo(() => ({
    bg: token('--bg-base', '#0A0A09'),
    ink1: token('--ink-1', '#F9F5EF'),
    ink2: token('--ink-2', '#A9A49C'),
    ink3: token('--ink-3', '#8A857E'),
    line: token('--line', '#262624'),
    lineHard: token('--line-hard', '#383835'),
    accent: token('--accent', '#F9F5EF'),
    up: token('--up', '#85EDA5'),
    down: token('--down', '#F87171'),
    signal: token('--signal', '#A78BFA'),
    warning: token('--warning', '#FFCB57'),
  }), []);
};

/**
 * Hermite smoothstep for velvet interpolation between keyframe milestones.
 */
const smoothStep = (min, max, val) => {
  const x = Math.max(0, Math.min(1, (val - min) / (max - min)));
  return x * x * (3 - 2 * x);
};

/**
 * Generates a rounded rectangle 2D shape with continuous corner radiuses.
 */
function makeRoundedRectShape(w, h, r) {
  const shape = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

// ─────────────────────────────────────────────────────────────────────
// 1. APPLE-GRADE TITANIUM CHASSIS & SAPPHIRE DISPLAY
// ─────────────────────────────────────────────────────────────────────
function AppleTerminalChassis({ colors }) {
  const { bodyGeo, rimGeo, screenGeo } = useMemo(() => {
    const W = 3.6;
    const H = 2.4;
    const R = 0.28;

    const shape = makeRoundedRectShape(W, H, R);

    // Deep Titanium Body with smooth beveled chamfers
    const bodyGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelSegments: 6,
      steps: 1,
      bevelSize: 0.04,
      bevelThickness: 0.04,
    });

    // Polished Silver Chamfer Accent Rim
    const rimGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.02,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.015,
      bevelThickness: 0.015,
    });

    // Deep Sapphire Front Glass Surface
    const screenShape = makeRoundedRectShape(W - 0.18, H - 0.18, R - 0.06);
    const screenGeo = new THREE.ShapeGeometry(screenShape);

    return { bodyGeo, rimGeo, screenGeo };
  }, []);

  return (
    <group position={[0, 0, 0]}>
      {/* Titanium Body */}
      <mesh geometry={bodyGeo} position={[0, 0, -0.10]}>
        <meshStandardMaterial
          color="#161614"
          roughness={0.28}
          metalness={0.92}
        />
      </mesh>

      {/* Polished Edge Highlight Ring */}
      <mesh geometry={rimGeo} position={[0, 0, 0.08]}>
        <meshStandardMaterial
          color="#F4EFE6"
          roughness={0.10}
          metalness={0.98}
        />
      </mesh>

      {/* Sapphire Glass Screen */}
      <mesh geometry={screenGeo} position={[0, 0, 0.09]}>
        <meshStandardMaterial
          color="#0B0B0A"
          roughness={0.12}
          metalness={0.35}
        />
      </mesh>
    </group>
  );
}

// ─────────────────────────────────────────────────────────────────────
// 2. STAGE 1: APPLE-STYLE PRIVACY BIOMETRIC SHIELD (Progress 0.0 - 0.35)
// ─────────────────────────────────────────────────────────────────────
function PrivacyShieldStation({ colors, factor = 1 }) {
  const groupRef = useRef();

  useFrame((_, delta) => {
    if (groupRef.current && !REDUCED_MOTION) {
      groupRef.current.rotation.z += delta * 0.25;
    }
  });

  return (
    <group scale={factor} position={[0, 0, 0.22]}>
      {/* Outer Polished Titanium Ring with Precision Notches */}
      <group ref={groupRef}>
        <mesh>
          <torusGeometry args={[0.72, 0.045, 24, 80]} />
          <meshStandardMaterial
            color="#EAE6DF"
            roughness={0.12}
            metalness={0.95}
          />
        </mesh>

        {/* 4 Precision Metric Notches */}
        {[0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2].map((ang, i) => (
          <mesh
            key={i}
            position={[Math.cos(ang) * 0.72, Math.sin(ang) * 0.72, 0]}
            rotation={[0, 0, ang]}
          >
            <boxGeometry args={[0.08, 0.025, 0.06]} />
            <meshStandardMaterial
              color={colors.up}
              emissive={colors.up}
              emissiveIntensity={0.6}
              roughness={0.1}
            />
          </mesh>
        ))}
      </group>

      {/* Floating Frosted Emerald Sapphire Gem Core */}
      <mesh position={[0, 0, -0.02]}>
        <cylinderGeometry args={[0.54, 0.54, 0.06, 48]} />
        <meshStandardMaterial
          color={colors.up}
          roughness={0.15}
          metalness={0.15}
          transparent
          opacity={0.88}
        />
      </mesh>

      {/* Sculpted Titanium Vault Lock Shackle */}
      <mesh position={[0, 0.12, 0.05]}>
        <torusGeometry args={[0.22, 0.04, 20, 48, Math.PI]} />
        <meshStandardMaterial
          color="#F9F5EF"
          roughness={0.12}
          metalness={0.95}
        />
      </mesh>
      <mesh position={[0, -0.06, 0.05]}>
        <boxGeometry args={[0.38, 0.28, 0.07]} />
        <meshStandardMaterial
          color="#1A1A18"
          roughness={0.20}
          metalness={0.88}
        />
      </mesh>

      {/* Emerald Status Keyhole Indicator */}
      <mesh position={[0, -0.06, 0.09]}>
        <cylinderGeometry args={[0.035, 0.035, 0.02, 24]} />
        <meshBasicMaterial color={colors.up} />
      </mesh>
    </group>
  );
}

// ─────────────────────────────────────────────────────────────────────
// 3. STAGE 2: APPLE STOCKS 3D FINANCIAL TRAJECTORY (Progress 0.35 - 0.70)
// ─────────────────────────────────────────────────────────────────────
function MarketTrajectoryStation({ colors, factor = 1 }) {
  const pulseRef = useRef();

  const { curveGeo, curtainFins, peakNode, gridLineGeo } = useMemo(() => {
    // Elegant financial growth spline
    const points = [
      new THREE.Vector3(-1.4, -0.65, 0.0),
      new THREE.Vector3(-1.0, -0.45, 0.08),
      new THREE.Vector3(-0.6, -0.55, 0.14),
      new THREE.Vector3(-0.2, -0.15, 0.22),
      new THREE.Vector3(0.2, -0.25, 0.28),
      new THREE.Vector3(0.6, 0.35, 0.38),
      new THREE.Vector3(1.0, 0.20, 0.44),
      new THREE.Vector3(1.35, 0.75, 0.52),
    ];

    const curve = new THREE.CatmullRomCurve3(points);
    const curveGeo = new THREE.TubeGeometry(curve, 80, 0.04, 16, false);

    // Vertical volume/value curtain fins (subtle frosted acrylic pillars)
    const finSamples = 16;
    const fins = [];
    for (let i = 0; i <= finSamples; i++) {
      const u = i / finSamples;
      const pt = curve.getPoint(u);
      const finH = pt.y - (-0.75);
      fins.push({
        x: pt.x,
        y: -0.75 + finH / 2,
        z: pt.z,
        h: Math.max(0.04, finH),
      });
    }

    const peak = points[points.length - 1];

    const gridLineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-1.45, 0, 0),
      new THREE.Vector3(1.45, 0, 0),
    ]);

    return { curveGeo, curtainFins: fins, peakNode: peak, gridLineGeo };
  }, []);

  const timeRef = useRef(0);

  useFrame((_, delta) => {
    if (pulseRef.current && !REDUCED_MOTION) {
      timeRef.current += delta;
      const s = 1 + Math.sin(timeRef.current * 3.5) * 0.15;
      pulseRef.current.scale.set(s, s, s);
    }
  });

  return (
    <group scale={factor} position={[0, 0, 0.12]}>
      {/* Primary Luminous 3D Growth Ribbon */}
      <mesh geometry={curveGeo}>
        <meshStandardMaterial
          color={colors.up}
          emissive="#155e32"
          emissiveIntensity={0.65}
          roughness={0.15}
          metalness={0.35}
        />
      </mesh>

      {/* Soft Frosted Value Curtain Fins */}
      {curtainFins.map((fin, idx) => (
        <mesh key={idx} position={[fin.x, fin.y, fin.z]}>
          <boxGeometry args={[0.035, fin.h, 0.035]} />
          <meshStandardMaterial
            color={colors.up}
            roughness={0.25}
            metalness={0.2}
            transparent
            opacity={0.38}
          />
        </mesh>
      ))}

      {/* Subtle Horizontal Reference Grid Plane */}
      {[-0.6, -0.15, 0.35].map((yLvl, i) => (
        <line key={i} geometry={gridLineGeo} position={[0, yLvl, 0.05]}>
          <lineBasicMaterial color={colors.lineHard} transparent opacity={0.55} />
        </line>
      ))}

      {/* Peak All-Time High Marker with Breathing Aura */}
      <group position={[peakNode.x, peakNode.y, peakNode.z]}>
        <mesh ref={pulseRef}>
          <ringGeometry args={[0.08, 0.11, 32]} />
          <meshBasicMaterial color={colors.up} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0, 0.01]}>
          <circleGeometry args={[0.045, 24]} />
          <meshStandardMaterial
            color="#FFFFFF"
            emissive={colors.up}
            emissiveIntensity={0.8}
            roughness={0.1}
          />
        </mesh>
      </group>
    </group>
  );
}

// ─────────────────────────────────────────────────────────────────────
// 4. STAGE 3: APPLE ACTIVITY-GRADE ALLOCATION & CASHFLOW (Progress 0.70 - 0.90)
// ─────────────────────────────────────────────────────────────────────
function AllocationCashflowStation({ colors, factor = 1 }) {
  const ringGroupRef = useRef();

  useFrame((_, delta) => {
    if (ringGroupRef.current && !REDUCED_MOTION) {
      ringGroupRef.current.rotation.z += delta * 0.18;
    }
  });

  const dividendPillars = useMemo(() => [
    { x: 0.45, h: 0.42, col: colors.warning },
    { x: 0.70, h: 0.72, col: colors.warning },
    { x: 0.95, h: 1.05, col: colors.up },
    { x: 1.20, h: 0.85, col: colors.warning },
  ], [colors]);

  return (
    <group scale={factor} position={[0, 0, 0.15]}>
      {/* Concentric Precision Asset Allocation Rings (Left Center) */}
      <group ref={ringGroupRef} position={[-0.65, 0.05, 0]}>
        {/* Outer Ring: Global Equities (MSCI World / FTSE All-World) */}
        <mesh>
          <torusGeometry args={[0.68, 0.042, 24, 72, Math.PI * 1.65]} />
          <meshStandardMaterial
            color={colors.up}
            emissive="#124a26"
            emissiveIntensity={0.5}
            roughness={0.18}
            metalness={0.4}
          />
        </mesh>

        {/* Middle Ring: Technology & High-Growth */}
        <mesh>
          <torusGeometry args={[0.52, 0.038, 24, 72, Math.PI * 1.45]} />
          <meshStandardMaterial
            color={colors.signal}
            emissive="#2d1754"
            emissiveIntensity={0.45}
            roughness={0.18}
            metalness={0.4}
          />
        </mesh>

        {/* Inner Ring: Corporate & Gov Bonds / Income */}
        <mesh>
          <torusGeometry args={[0.38, 0.034, 24, 72, Math.PI * 1.25]} />
          <meshStandardMaterial
            color={colors.warning}
            emissive="#4d3b08"
            emissiveIntensity={0.45}
            roughness={0.18}
            metalness={0.4}
          />
        </mesh>
      </group>

      {/* Precision Dividend Cashflow Glass Pillars (Right Side) */}
      <group position={[0.15, -0.45, 0]}>
        {dividendPillars.map((p, idx) => (
          <group key={idx} position={[p.x, p.h / 2, 0]}>
            <mesh>
              <cylinderGeometry args={[0.075, 0.075, p.h, 24]} />
              <meshStandardMaterial
                color={p.col}
                roughness={0.20}
                metalness={0.30}
                transparent
                opacity={0.88}
              />
            </mesh>
            {/* Luminous Top Cap */}
            <mesh position={[0, p.h / 2 + 0.015, 0]}>
              <cylinderGeometry args={[0.08, 0.08, 0.03, 24]} />
              <meshStandardMaterial
                color="#FFFFFF"
                emissive={p.col}
                emissiveIntensity={0.7}
                roughness={0.1}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

// ─────────────────────────────────────────────────────────────────────
// 5. STAGE 4: DOCKING APERTURE (Progress 0.90 - 1.00)
// ─────────────────────────────────────────────────────────────────────
function DockingApertureStation({ colors, factor = 1 }) {
  const pulseRef = useRef();
  const timeRef = useRef(0);

  useFrame((_, delta) => {
    if (pulseRef.current && !REDUCED_MOTION) {
      timeRef.current += delta;
      const s = 1 + Math.sin(timeRef.current * 4) * 0.08;
      pulseRef.current.scale.set(s, s, 1);
    }
  });

  return (
    <group scale={factor} position={[0, 0, 0.15]}>
      {/* Rounded Emerald Runway Landing Zone */}
      <mesh ref={pulseRef}>
        <ringGeometry args={[0.75, 0.82, 48]} />
        <meshBasicMaterial color={colors.up} side={THREE.DoubleSide} transparent opacity={0.85} />
      </mesh>

      {/* Downward Ingest Arrow */}
      <mesh position={[0, -0.05, 0.02]} rotation={[0, 0, Math.PI]}>
        <coneGeometry args={[0.22, 0.35, 3]} />
        <meshStandardMaterial
          color={colors.up}
          emissive={colors.up}
          emissiveIntensity={0.6}
          roughness={0.15}
        />
      </mesh>
    </group>
  );
}

// ─────────────────────────────────────────────────────────────────────
// 6. MASTER HERO HARDWARE COMPONENT (Seamless Morphing Terminal)
// ─────────────────────────────────────────────────────────────────────
function AppleTerminalWorkstation({ colors, progress = 0 }) {
  const slateRef = useRef();

  // Phase Blend Factors
  const p1 = 1 - smoothStep(0.25, 0.40, progress);
  const p2 = smoothStep(0.28, 0.45, progress) * (1 - smoothStep(0.62, 0.75, progress));
  const p3 = smoothStep(0.64, 0.78, progress) * (1 - smoothStep(0.88, 0.96, progress));
  const p4 = smoothStep(0.88, 0.98, progress);

  useFrame((_, delta) => {
    if (!slateRef.current) return;
    const dt = Math.min(delta, 0.1);

    // Target terminal orientation across key scroll chapters:
    // Ch 1 (0.0): Slight confident 3D perspective tilt
    // Ch 2 (0.4): Dynamic Apple Keynote isometric display presentation
    // Ch 3 (0.75): Elevated vantage point for concentric ring depth
    // Ch 4 (1.0): Gentle level alignment over the drop runway
    let targetRotX = 0.16;
    let targetRotY = -0.22;
    let targetRotZ = 0.04;
    let targetY = 0.05;

    if (progress <= 0.38) {
      const t = smoothStep(0.0, 0.38, progress);
      targetRotX = THREE.MathUtils.lerp(0.16, 0.52, t);
      targetRotY = THREE.MathUtils.lerp(-0.22, -0.42, t);
      targetRotZ = THREE.MathUtils.lerp(0.04, 0.18, t);
      targetY = THREE.MathUtils.lerp(0.05, 0.15, t);
    } else if (progress <= 0.75) {
      const t = smoothStep(0.38, 0.75, progress);
      targetRotX = THREE.MathUtils.lerp(0.52, 0.36, t);
      targetRotY = THREE.MathUtils.lerp(-0.42, 0.28, t);
      targetRotZ = THREE.MathUtils.lerp(0.18, -0.06, t);
      targetY = THREE.MathUtils.lerp(0.15, 0.10, t);
    } else {
      const t = smoothStep(0.75, 1.0, progress);
      targetRotX = THREE.MathUtils.lerp(0.36, 0.10, t);
      targetRotY = THREE.MathUtils.lerp(0.28, 0.0, t);
      targetRotZ = THREE.MathUtils.lerp(-0.06, 0.0, t);
      targetY = THREE.MathUtils.lerp(0.10, -0.15, t);
    }

    slateRef.current.rotation.x = THREE.MathUtils.damp(slateRef.current.rotation.x, targetRotX, 4.8, dt);
    slateRef.current.rotation.y = THREE.MathUtils.damp(slateRef.current.rotation.y, targetRotY, 4.8, dt);
    slateRef.current.rotation.z = THREE.MathUtils.damp(slateRef.current.rotation.z, targetRotZ, 4.8, dt);
    slateRef.current.position.y = THREE.MathUtils.damp(slateRef.current.position.y, targetY, 4.8, dt);
  });

  return (
    <group ref={slateRef} position={[0, 0.05, 0]} scale={1.05}>
      {/* Precision Apple Titanium Slate Body */}
      <AppleTerminalChassis colors={colors} />

      {/* Screen Stations Morphing Continuously */}
      {p1 > 0.01 && <PrivacyShieldStation colors={colors} factor={p1} />}
      {p2 > 0.01 && <MarketTrajectoryStation colors={colors} factor={p2} />}
      {p3 > 0.01 && <AllocationCashflowStation colors={colors} factor={p3} />}
      {p4 > 0.01 && <DockingApertureStation colors={colors} factor={p4} />}
    </group>
  );
}

// ─────────────────────────────────────────────────────────────────────
// 7. SMOOTH CONTINUOUS CAMERA CONTROLLER
// ─────────────────────────────────────────────────────────────────────
function StoryCameraController({ progress, tilt }) {
  const { camera } = useThree();
  const currentPos = useRef(new THREE.Vector3(0, 0.1, 5.2));
  const currentLook = useRef(new THREE.Vector3(0, 0, 0));
  const progressDamped = useRef(progress);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);

    // Smooth damping on progress
    progressDamped.current = THREE.MathUtils.damp(progressDamped.current, progress, 5.0, dt);
    const p = Math.max(0, Math.min(1, progressDamped.current));

    // Smooth camera distance and elevation
    const camZ = THREE.MathUtils.lerp(5.2, 4.6, p);
    const camY = THREE.MathUtils.lerp(0.1, 0.25, p);

    const parallaxX = (tilt?.z || 0) * 0.35;
    const parallaxY = (tilt?.x || 0) * 0.35;

    currentPos.current.x = THREE.MathUtils.damp(currentPos.current.x, parallaxX, 4.5, dt);
    currentPos.current.y = THREE.MathUtils.damp(currentPos.current.y, camY + parallaxY, 4.5, dt);
    currentPos.current.z = THREE.MathUtils.damp(currentPos.current.z, camZ, 4.5, dt);

    camera.position.copy(currentPos.current);
    camera.lookAt(currentLook.current);
  });

  return null;
}

// ─────────────────────────────────────────────────────────────────────
// EXPORT: ScrollStory3D
// ─────────────────────────────────────────────────────────────────────
export default function ScrollStory3D({ progress = 0 }) {
  const colors = useCelexPalette();
  const tiltRef = useRef({ x: 0, z: 0 });

  return (
    <div
      style={{ width: '100%', height: '100%', position: 'relative' }}
      onPointerMove={e => {
        if (REDUCED_MOTION) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        tiltRef.current = { x: -ny * 0.15, z: nx * 0.15 };
      }}
      onPointerLeave={() => {
        tiltRef.current = { x: 0, z: 0 };
      }}
    >
      <Canvas
        camera={{ position: [0, 0.1, 5.2], fov: 38, near: 0.1, far: 40 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        dpr={[1, 2]}
      >
        {/* Apple Keynote 3-Point Studio Lighting */}
        <ambientLight intensity={1.1} color="#2A2A28" />
        <directionalLight position={[6, 12, 8]} intensity={2.6} color="#FFFDF7" />
        <directionalLight position={[-7, -4, -4]} intensity={2.8} color="#DCE7FD" />
        <directionalLight position={[4, -6, 2]} intensity={0.9} color="#FFFFFF" />

        <StoryCameraController progress={progress} tilt={tiltRef.current} />
        <AppleTerminalWorkstation colors={colors} progress={progress} />
      </Canvas>
    </div>
  );
}
