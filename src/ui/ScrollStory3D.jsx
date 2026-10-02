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
 * Creates an ultra-crisp 2D canvas texture for floating financial 3D badges.
 * Runs 100% locally in the browser with zero external network requests.
 */
function makeBadgeTexture(title, subtitle, colorHex) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');

  // Background container
  ctx.fillStyle = 'rgba(16, 16, 15, 0.94)';
  ctx.strokeStyle = '#383835';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(4, 4, 248, 88, 14);
  } else {
    ctx.rect(4, 4, 248, 88);
  }
  ctx.fill();
  ctx.stroke();

  // Status indicator pip
  ctx.fillStyle = colorHex || '#85EDA5';
  ctx.beginPath();
  ctx.arc(24, 48, 6, 0, Math.PI * 2);
  ctx.fill();

  // Primary title (Mono)
  ctx.fillStyle = '#F9F5EF';
  ctx.font = 'bold 22px monospace';
  ctx.fillText(title, 42, 44);

  // Subtitle / value
  if (subtitle) {
    ctx.fillStyle = colorHex || '#85EDA5';
    ctx.font = '16px monospace';
    ctx.fillText(subtitle, 42, 72);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  return texture;
}

// ─────────────────────────────────────────────────────────────────────
// CHAPTER 1: 3D FINANCIAL SAFE & AIR-GAPPED PRIVACY VAULT
// ─────────────────────────────────────────────────────────────────────
function FinancialVault3D({ colors, progress }) {
  const vaultRef = useRef();
  const handleRef = useRef();
  const coinRef = useRef();

  // Activity window: 0.0 -> 0.22 (centered at 0.08)
  const factor = useMemo(() => {
    if (progress > 0.22) return 0;
    if (progress <= 0.15) return 1;
    return Math.max(0, 1 - (progress - 0.15) / 0.07);
  }, [progress]);

  // Procedural dial tick marks and locking bolts
  const { dialTicksGeo, lockingBolts } = useMemo(() => {
    const ticks = [];
    const count = 48;
    const rOuter = 2.15;
    const rInner = 2.0;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const isMajor = i % 4 === 0;
      const rIn = isMajor ? 1.88 : rInner;
      ticks.push(
        Math.cos(angle) * rIn, Math.sin(angle) * rIn, 0,
        Math.cos(angle) * rOuter, Math.sin(angle) * rOuter, 0
      );
    }
    const tGeo = new THREE.BufferGeometry();
    tGeo.setAttribute('position', new THREE.Float32BufferAttribute(ticks, 3));

    // 8 Heavy perimeter locking pins
    const bolts = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      bolts.push({
        x: Math.cos(a) * 2.22,
        y: Math.sin(a) * 2.22,
        rot: a,
      });
    }

    return { dialTicksGeo: tGeo, lockingBolts: bolts };
  }, []);

  // Vault badge texture
  const vaultBadge = useMemo(() => {
    return makeBadgeTexture('100% LOCAL', 'AIR-GAPPED VAULT', colors.up);
  }, [colors.up]);

  useFrame((_, dt) => {
    if (handleRef.current && !REDUCED_MOTION) {
      // Rotary wheel smoothly unlocks with scroll
      handleRef.current.rotation.z = progress * 4.5 + Math.sin(dt) * 0.1;
    }
    if (coinRef.current && !REDUCED_MOTION) {
      // Subtle 3D coin gleam rotation
      coinRef.current.rotation.y += dt * 0.45;
    }
  });

  if (factor <= 0.01) return null;

  return (
    <group ref={vaultRef} scale={factor * 0.88} position={[0, 0.05, 0]}>
      {/* ── 1. Outer Vault Bezel with Dial Ticks ── */}
      <lineSegments geometry={dialTicksGeo}>
        <lineBasicMaterial color={colors.lineHard} transparent opacity={factor * 0.85} />
      </lineSegments>

      <mesh>
        <ringGeometry args={[2.18, 2.38, 64]} />
        <meshBasicMaterial color={colors.line} side={THREE.DoubleSide} transparent opacity={factor * 0.7} />
      </mesh>

      {/* ── 2. Heavy Perimeter Locking Bolts ── */}
      {lockingBolts.map((b, i) => (
        <group key={i} position={[b.x, b.y, 0]} rotation={[0, 0, b.rot + Math.PI / 2]}>
          <mesh>
            <cylinderGeometry args={[0.07, 0.07, 0.32, 16]} />
            <meshBasicMaterial color={colors.lineHard} transparent opacity={factor * 0.9} />
          </mesh>
        </group>
      ))}

      {/* ── 3. Inner Combination Dial Ring ── */}
      <mesh>
        <ringGeometry args={[1.35, 1.48, 48]} />
        <meshBasicMaterial color={colors.signal} side={THREE.DoubleSide} transparent opacity={factor * 0.65} />
      </mesh>

      {/* ── 4. Rotary Vault Handle / 3-Spoke Wheel ── */}
      <group ref={handleRef}>
        {/* Center Hub */}
        <mesh position={[0, 0, 0.1]}>
          <cylinderGeometry args={[0.22, 0.22, 0.12, 24]} />
          <meshBasicMaterial color={colors.lineHard} />
        </mesh>

        {/* 3 Heavy Radial Spokes with Ball Grips */}
        {[0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((angle, idx) => (
          <group key={idx} rotation={[0, 0, angle]}>
            <mesh position={[0, 0.55, 0.1]}>
              <cylinderGeometry args={[0.035, 0.035, 0.9, 12]} />
              <meshBasicMaterial color={colors.lineHard} />
            </mesh>
            <mesh position={[0, 1.02, 0.1]}>
              <sphereGeometry args={[0.08, 14, 14]} />
              <meshBasicMaterial color={colors.signal} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ── 5. Vault Core: Floating Celex Investment Coin ── */}
      <group ref={coinRef} position={[0, 0, 0.25]} rotation={[0.3, 0.4, 0]}>
        {/* Solid Bullion Coin Body */}
        <mesh>
          <cylinderGeometry args={[0.72, 0.72, 0.12, 32]} />
          <meshBasicMaterial color={colors.lineHard} />
        </mesh>
        {/* Ribbed Edge Rim */}
        <mesh>
          <cylinderGeometry args={[0.74, 0.74, 0.05, 32]} />
          <meshBasicMaterial color={colors.up} wireframe transparent opacity={factor * 0.8} />
        </mesh>
        {/* Embossed Celex Security Spark Core */}
        <mesh position={[0, 0, 0.07]}>
          <octahedronGeometry args={[0.38, 0]} />
          <meshBasicMaterial color={colors.up} wireframe transparent opacity={factor * 0.95} />
        </mesh>

        {/* Orbiting Security Satellites */}
        {[0, Math.PI / 2, Math.PI, 1.5 * Math.PI].map((ang, idx) => (
          <group key={idx} rotation={[0, 0, ang]}>
            <mesh position={[1.15, 0, 0]}>
              <sphereGeometry args={[0.045, 10, 10]} />
              <meshBasicMaterial color={colors.up} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ── 6. Floating Status Badge ── */}
      {vaultBadge && (
        <sprite position={[0, -1.55, 0.3]} scale={[1.4, 0.52, 1]}>
          <spriteMaterial map={vaultBadge} transparent opacity={factor} />
        </sprite>
      )}
    </group>
  );
}

// ─────────────────────────────────────────────────────────────────────
// CHAPTER 2: 3D CANDLESTICK TRADING CHART & LIVE MARKET FLOW
// ─────────────────────────────────────────────────────────────────────
const CANDLE_DATA = [
  { o: -0.35, c: 0.12, h: 0.35, l: -0.55, up: true },
  { o: 0.12, c: -0.15, h: 0.22, l: -0.32, up: false },
  { o: -0.15, c: 0.28, h: 0.48, l: -0.28, up: true },
  { o: 0.28, c: 0.78, h: 0.96, l: 0.14, up: true, tag: 'NVDA', sub: '+4.2%' }, // Breakout!
  { o: 0.78, c: 0.52, h: 0.88, l: 0.42, up: false },
  { o: 0.52, c: 0.95, h: 1.12, l: 0.38, up: true },
  { o: 0.95, c: 1.32, h: 1.55, l: 0.82, up: true, tag: 'AAPL', sub: '+1.8%' },
  { o: 1.32, c: 1.12, h: 1.42, l: 0.98, up: false },
  { o: 1.12, c: 1.55, h: 1.72, l: 1.02, up: true },
  { o: 1.55, c: 1.92, h: 2.15, l: 1.42, up: true, tag: 'MSFT', sub: '+2.4%' },
  { o: 1.92, c: 1.74, h: 2.02, l: 1.62, up: false },
  { o: 1.74, c: 2.25, h: 2.45, l: 1.65, up: true }, // New High!
];

function CandlestickMarket3D({ colors, progress }) {
  const chartRef = useRef();
  const packetRef = useRef();

  // Activity window: 0.20 -> 0.48 (centered at 0.35)
  const factor = useMemo(() => {
    if (progress < 0.20 || progress > 0.48) return 0;
    if (progress < 0.26) {
      return (progress - 0.20) / 0.06;
    }
    if (progress <= 0.42) {
      return 1;
    }
    return Math.max(0, 1 - (progress - 0.42) / 0.06);
  }, [progress]);

  // Construct candlesticks geometries (bodies and wicks)
  const { candles, maSplineGeo, wickGeo } = useMemo(() => {
    const list = [];
    const wicks = [];
    const maPoints = [];

    const startX = -2.1;
    const stepX = 0.38;

    CANDLE_DATA.forEach((d, i) => {
      const x = startX + i * stepX;
      const bodyH = Math.max(0.08, Math.abs(d.c - d.o));
      const bodyY = (d.o + d.c) / 2;

      list.push({
        x,
        y: bodyY,
        h: bodyH,
        up: d.up,
        tag: d.tag,
        sub: d.sub,
        high: d.h,
      });

      // Wick from low to high
      wicks.push(x, d.l, 0, x, d.h, 0);

      // Moving Average coordinate
      maPoints.push(new THREE.Vector3(x, d.c + 0.12, 0.14));
    });

    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute('position', new THREE.Float32BufferAttribute(wicks, 3));

    // Smooth cubic spline curve for Moving Average Ribbon
    const curve = new THREE.CatmullRomCurve3(maPoints);
    const splinePoints = curve.getPoints(48);
    const mGeo = new THREE.BufferGeometry().setFromPoints(splinePoints);

    return { candles: list, maSplineGeo: mGeo, wickGeo: wGeo };
  }, []);

  // Ticker badge textures
  const badges = useMemo(() => {
    return {
      nvda: makeBadgeTexture('NVDA', '+4.2%  ▲', colors.up),
      aapl: makeBadgeTexture('AAPL', '+1.8%  ▲', colors.up),
      msft: makeBadgeTexture('MSFT', '+2.4%  ▲', colors.up),
    };
  }, [colors.up]);

  useFrame((_, dt) => {
    if (chartRef.current && !REDUCED_MOTION) {
      // Gentle market breathing motion
      chartRef.current.rotation.y = Math.sin(progress * 6) * 0.08;
    }
  });

  if (factor <= 0.01) return null;

  return (
    <group ref={chartRef} scale={factor * 0.78} position={[0.1, -0.65, 0]}>
      {/* ── 1. Base Grid Platform ── */}
      <group position={[0, -0.85, 0]}>
        <gridHelper args={[5.5, 11, colors.lineHard, colors.line]} />
      </group>

      {/* ── 2. Candlestick Wick Lines (Thin wireframes) ── */}
      <lineSegments geometry={wickGeo}>
        <lineBasicMaterial color={colors.lineHard} transparent opacity={factor * 0.9} />
      </lineSegments>

      {/* ── 3. 3D Candlestick Bodies ── */}
      {candles.map((c, idx) => {
        const col = c.up ? colors.up : colors.down;
        return (
          <group key={idx} position={[c.x, c.y, 0]}>
            {/* Solid semi-translucent candle box */}
            <mesh>
              <boxGeometry args={[0.22, c.h, 0.22]} />
              <meshBasicMaterial color={col} transparent opacity={factor * 0.85} />
            </mesh>
            {/* Crisp hairline border */}
            <mesh>
              <boxGeometry args={[0.222, c.h + 0.002, 0.222]} />
              <meshBasicMaterial color={col} wireframe transparent opacity={factor * 0.95} />
            </mesh>
          </group>
        );
      })}

      {/* ── 4. Glowing Moving Average Ribbon ── */}
      <line geometry={maSplineGeo}>
        <lineBasicMaterial color={colors.up} linewidth={2} transparent opacity={factor * 0.95} />
      </line>

      {/* ── 5. Floating Ticker Badges ── */}
      {badges.nvda && (
        <sprite position={[-0.96, 1.45, 0.3]} scale={[1.3, 0.48, 1]}>
          <spriteMaterial map={badges.nvda} transparent opacity={factor} />
        </sprite>
      )}
      {badges.aapl && (
        <sprite position={[0.18, 1.95, 0.3]} scale={[1.3, 0.48, 1]}>
          <spriteMaterial map={badges.aapl} transparent opacity={factor} />
        </sprite>
      )}
      {badges.msft && (
        <sprite position={[1.32, 2.55, 0.3]} scale={[1.3, 0.48, 1]}>
          <spriteMaterial map={badges.msft} transparent opacity={factor} />
        </sprite>
      )}
    </group>
  );
}

// ─────────────────────────────────────────────────────────────────────
// CHAPTER 3: ASSET ALLOCATION DONUT & DIVIDEND WATERFALL
// ─────────────────────────────────────────────────────────────────────
/**
 * Procedurally builds an extruded 3D beveled donut slice.
 */
function createDonutSliceGeometry(rIn, rOut, startAngle, endAngle, depth = 0.24) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, rOut, startAngle, endAngle, false);
  shape.absarc(0, 0, rIn, endAngle, startAngle, true);
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.015,
    bevelThickness: 0.015,
  });
}

function PortfolioAnalytics3D({ colors, progress }) {
  const groupRef = useRef();

  // Activity window: 0.46 -> 0.78 (centered at 0.61)
  const factor = useMemo(() => {
    if (progress < 0.46 || progress > 0.78) return 0;
    if (progress < 0.52) {
      return (progress - 0.46) / 0.06;
    }
    if (progress <= 0.70) {
      return 1;
    }
    return Math.max(0, 1 - (progress - 0.70) / 0.08);
  }, [progress]);

  // Asset allocation 3D donut slices
  const donutSlices = useMemo(() => {
    const rIn = 0.9;
    const rOut = 1.45;
    return [
      // 1. Equities (60% - Emerald Mint)
      { geo: createDonutSliceGeometry(rIn, rOut, 0, Math.PI * 1.20, 0.26), col: colors.up, tag: 'EQUITIES 60%' },
      // 2. Tech ETFs (25% - Signal Violet)
      { geo: createDonutSliceGeometry(rIn, rOut, Math.PI * 1.23, Math.PI * 1.73, 0.22), col: colors.signal, tag: 'ETFS 25%' },
      // 3. Bonds / Fixed Income (10% - Warm Gold)
      { geo: createDonutSliceGeometry(rIn, rOut, Math.PI * 1.76, Math.PI * 1.96, 0.18), col: colors.warning, tag: 'BONDS 10%' },
      // 4. Cash Reserve (5% - Muted Grey)
      { geo: createDonutSliceGeometry(rIn, rOut, Math.PI * 1.99, Math.PI * 2.08, 0.15), col: colors.lineHard, tag: 'CASH 5%' },
    ];
  }, [colors]);

  // 12-Month Dividend Waterfall Bar Columns (matching real demo distributions)
  const dividendBars = useMemo(() => {
    // Jan to Dec payout distribution: peaks in May & June
    const distribution = [0.12, 0.24, 0.42, 0.12, 1.45, 0.82, 0.12, 0.24, 0.42, 0.12, 0.24, 0.82];
    const bars = [];
    const curvePoints = [];

    distribution.forEach((val, i) => {
      const x = -1.25 + i * 0.23;
      bars.push({ x, h: val, isPeak: i === 4 || i === 5 });
      curvePoints.push(new THREE.Vector3(x, val, 0));
    });

    const curve = new THREE.CatmullRomCurve3(curvePoints);
    const cGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(36));

    return { bars, cGeo };
  }, []);

  // Metric Badges
  const badges = useMemo(() => {
    return {
      alloc: makeBadgeTexture('ASSET ALLOCATION', '60% STOCKS · 25% ETFS', colors.up),
      div: makeBadgeTexture('DIVIDENDS', '506,80 € / YR', colors.warning),
    };
  }, [colors.up, colors.warning]);

  useFrame((_, dt) => {
    if (groupRef.current && !REDUCED_MOTION) {
      groupRef.current.rotation.y = -0.25 + Math.sin(progress * 5) * 0.08;
    }
  });

  if (factor <= 0.01) return null;

  return (
    <group ref={groupRef} scale={factor * 0.78} position={[0.1, -0.05, 0]} rotation={[0.42, -0.25, 0.1]}>
      {/* ── 1. 3D Asset Allocation Donut ── */}
      <group position={[-0.45, 0.3, 0]}>
        {donutSlices.map((s, idx) => (
          <group key={idx}>
            <mesh geometry={s.geo}>
              <meshBasicMaterial color={s.col} transparent opacity={factor * 0.85} side={THREE.DoubleSide} />
            </mesh>
            <mesh geometry={s.geo}>
              <meshBasicMaterial color={s.col} wireframe transparent opacity={factor * 0.95} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ── 2. 12-Month Dividend Waterfall Bar Columns ── */}
      <group position={[0.55, -0.65, 0.3]}>
        {dividendBars.bars.map((b, i) => (
          <group key={i} position={[b.x, b.h / 2, 0]}>
            <mesh>
              <boxGeometry args={[0.16, b.h, 0.16]} />
              <meshBasicMaterial color={b.isPeak ? colors.up : colors.lineHard} transparent opacity={factor * 0.85} />
            </mesh>
            <mesh>
              <boxGeometry args={[0.162, b.h + 0.002, 0.162]} />
              <meshBasicMaterial color={b.isPeak ? colors.up : colors.line} wireframe transparent opacity={factor * 0.95} />
            </mesh>
          </group>
        ))}

        {/* Compound Growth Trajectory Ribbon */}
        <line geometry={dividendBars.cGeo}>
          <lineBasicMaterial color={colors.warning} transparent opacity={factor * 0.9} />
        </line>
      </group>

      {/* ── 3. Floating Analytic Metric Badges ── */}
      {badges.alloc && (
        <sprite position={[-0.3, 1.45, 0.6]} scale={[1.35, 0.50, 1]}>
          <spriteMaterial map={badges.alloc} transparent opacity={factor} />
        </sprite>
      )}
      {badges.div && (
        <sprite position={[0.75, 0.95, 0.8]} scale={[1.25, 0.48, 1]}>
          <spriteMaterial map={badges.div} transparent opacity={factor} />
        </sprite>
      )}
    </group>
  );
}

// ─────────────────────────────────────────────────────────────────────
// CHAPTER 4: TERMINAL RUNWAY & CSV DROP DOCK
// ─────────────────────────────────────────────────────────────────────
function TerminalRunway3D({ colors, progress }) {
  // Activity window: 0.76 -> 1.00
  const factor = useMemo(() => {
    if (progress < 0.76) return 0;
    return Math.min(1, (progress - 0.76) / 0.14);
  }, [progress]);

  const runwayRef = useRef();

  useFrame((_, dt) => {
    if (runwayRef.current && factor > 0 && !REDUCED_MOTION) {
      runwayRef.current.position.z = (runwayRef.current.position.z + dt * 0.45) % 1.0;
    }
  });

  if (factor <= 0.01) return null;

  return (
    <group position={[0, -1.8, 0]} scale={factor}>
      <group ref={runwayRef}>
        <gridHelper args={[24, 32, colors.lineHard, colors.line]} />
      </group>

      {/* Target Reticle for CSV Dropdock */}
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

// ─────────────────────────────────────────────────────────────────────
// AMBIENT FINANCIAL PARTICLES
// ─────────────────────────────────────────────────────────────────────
function AmbientMarketDust({ colors }) {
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
      ref.current.rotation.y += dt * 0.01;
    }
  });

  return (
    <points ref={ref} geometry={points}>
      <pointsMaterial color={colors.lineHard} size={1.8} sizeAttenuation={false} transparent opacity={0.3} />
    </points>
  );
}

// ─────────────────────────────────────────────────────────────────────
// CAMERA CHOREOGRAPHY
// ─────────────────────────────────────────────────────────────────────
function StoryCameraController({ progress, tilt }) {
  const { camera } = useThree();
  const posTarget = useRef(new THREE.Vector3(0, 0, 5.2));
  const lookTarget = useRef(new THREE.Vector3(0, 0, 0));

  useFrame(() => {
    let tx = 0, ty = 0, tz = 5.2;
    let lx = 0, ly = 0, lz = 0;

    if (progress < 0.22) {
      // Act 1: Head-on view of the Bank Safe Vault
      ty = progress * 0.1;
      tz = 5.2;
    } else if (progress < 0.48) {
      // Act 2: Perspective showing 3D Candlesticks on the trading floor
      const p = (progress - 0.22) / 0.26;
      tx = 0.05;
      ty = 0.1 + p * 0.2;
      tz = 4.9;
      ly = 0.05;
    } else if (progress < 0.78) {
      // Act 3: Elevated isometric view overlooking Donut and Waterfall
      const p = (progress - 0.48) / 0.30;
      tx = 0.1;
      ty = 0.2 + p * 0.3;
      tz = 4.8;
      ly = 0.05;
    } else {
      // Act 4: Downward glide into the landing runway
      const p = Math.min(1, (progress - 0.78) / 0.22);
      ty = 0.5 + p * 1.0;
      tz = 4.8 + p * 0.6;
      ly = -p * 0.8;
    }

    // Gentle mouse parallax tilt
    const finalTx = tx + (tilt?.z || 0) * 0.35;
    const finalTy = ty + (tilt?.x || 0) * 0.35;

    posTarget.current.lerp(new THREE.Vector3(finalTx, finalTy, tz), 0.08);
    lookTarget.current.lerp(new THREE.Vector3(lx, ly, lz), 0.08);

    camera.position.copy(posTarget.current);
    camera.lookAt(lookTarget.current);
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
        tiltRef.current = { x: -ny * 0.2, z: nx * 0.2 };
      }}
      onPointerLeave={() => {
        tiltRef.current = { x: 0, z: 0 };
      }}
    >
      <Canvas
        camera={{ position: [0, 0, 5.2], fov: 45, near: 0.1, far: 50 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        dpr={[1, 2]}
      >
        <StoryCameraController progress={progress} tilt={tiltRef.current} />
        <AmbientMarketDust colors={colors} />

        {/* 1. Safe Vault & Privacy Bullion */}
        <FinancialVault3D colors={colors} progress={progress} />

        {/* 2. Candlestick Chart & Live Price Flow */}
        <CandlestickMarket3D colors={colors} progress={progress} />

        {/* 3. Asset Allocation Donut & Dividend Waterfall */}
        <PortfolioAnalytics3D colors={colors} progress={progress} />

        {/* 4. Terminal CSV Runway */}
        <TerminalRunway3D colors={colors} progress={progress} />
      </Canvas>
    </div>
  );
}
