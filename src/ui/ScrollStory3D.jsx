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
 * Hermite smoothstep for silky continuous morphing between scroll milestones.
 */
const smoothStep = (min, max, val) => {
  const x = Math.max(0, Math.min(1, (val - min) / (max - min)));
  return x * x * (3 - 2 * x);
};

/**
 * Creates 2D canvas textures for 3D sprites (100% offline & local).
 */
function makeBadgeTexture(title, subtitle, colorHex) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgba(16, 16, 15, 0.94)';
  ctx.strokeStyle = '#383835';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(4, 4, 248, 88, 14);
  else ctx.rect(4, 4, 248, 88);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = colorHex || '#85EDA5';
  ctx.beginPath();
  ctx.arc(24, 48, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F9F5EF';
  ctx.font = 'bold 22px monospace';
  ctx.fillText(title, 42, 44);

  if (subtitle) {
    ctx.fillStyle = colorHex || '#85EDA5';
    ctx.font = '16px monospace';
    ctx.fillText(subtitle, 42, 72);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  return texture;
}

function makeBrokerChipTexture(name, code, dotColor) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 240;
  canvas.height = 72;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgba(20, 20, 19, 0.92)';
  ctx.strokeStyle = '#383835';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(4, 4, 232, 64, 12);
  else ctx.rect(4, 4, 232, 64);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = dotColor || '#85EDA5';
  ctx.beginPath();
  ctx.arc(22, 36, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F9F5EF';
  ctx.font = 'bold 18px monospace';
  ctx.fillText(name, 38, 34);

  ctx.fillStyle = '#8A857E';
  ctx.font = '13px monospace';
  ctx.fillText(code, 38, 54);

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  return texture;
}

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

// ─────────────────────────────────────────────────────────────────────
// 12 CANDLESTICK DATA POINTS FOR BULLISH BREAKOUT
// ─────────────────────────────────────────────────────────────────────
const CANDLE_DATA = [
  { o: -0.32, c: 0.12, h: 0.35, l: -0.52, up: true },
  { o: 0.12, c: -0.15, h: 0.22, l: -0.32, up: false },
  { o: -0.15, c: 0.26, h: 0.46, l: -0.28, up: true },
  { o: 0.26, c: 0.76, h: 0.94, l: 0.14, up: true, tag: 'NVDA', sub: '+4.2%' },
  { o: 0.76, c: 0.52, h: 0.86, l: 0.42, up: false },
  { o: 0.52, c: 0.95, h: 1.12, l: 0.38, up: true },
  { o: 0.95, c: 1.30, h: 1.52, l: 0.80, up: true, tag: 'AAPL', sub: '+1.8%' },
  { o: 1.30, c: 1.10, h: 1.40, l: 0.96, up: false },
  { o: 1.10, c: 1.52, h: 1.70, l: 1.00, up: true },
  { o: 1.52, c: 1.90, h: 2.12, l: 1.40, up: true, tag: 'MSFT', sub: '+2.4%' },
  { o: 1.90, c: 1.72, h: 2.00, l: 1.60, up: false },
  { o: 1.72, c: 2.22, h: 2.42, l: 1.64, up: true },
];

// ─────────────────────────────────────────────────────────────────────
// UNIFIED CONTINUOUS 3D PORTFOLIO TERMINAL RIG
// ─────────────────────────────────────────────────────────────────────
function UnifiedPortfolioTerminal({ colors, progress }) {
  const terminalGroupRef = useRef();

  // ── Smooth Phase Transition Milestones ──
  // Phase 1 (0.0 -> 0.24): Upright private terminal slate with encrypted memory blocks
  // Phase 2 (0.24 -> 0.54): Slate tilts into trading floor; candlesticks & trendline rise up
  // Phase 3 (0.54 -> 0.84): Candlesticks converge into 3D Donut; Dividend Waterfall emerges
  // Phase 4 (0.84 -> 1.00): Docks into CSV dropzone runway
  const tiltProgress = smoothStep(0.14, 0.32, progress);
  const candleRise = smoothStep(0.20, 0.36, progress);
  const candleToDonut = smoothStep(0.48, 0.64, progress);
  const donutFactor = smoothStep(0.54, 0.66, progress) * (1 - smoothStep(0.82, 0.94, progress));
  const dividendFactor = smoothStep(0.58, 0.70, progress) * (1 - smoothStep(0.82, 0.94, progress));
  const runwayFactor = smoothStep(0.76, 0.94, progress);

  // Textures
  const badges = useMemo(() => ({
    vault: makeBadgeTexture('CELEX TERMINAL', '100% LOCAL // AIR-GAPPED', colors.up),
    nvda: makeBadgeTexture('NVDA', '+4.2%  ▲', colors.up),
    aapl: makeBadgeTexture('AAPL', '+1.8%  ▲', colors.up),
    msft: makeBadgeTexture('MSFT', '+2.4%  ▲', colors.up),
    alloc: makeBadgeTexture('ASSET ALLOCATION', '60% STOCKS · 25% ETFS', colors.up),
    div: makeBadgeTexture('DIVIDENDS', '506,80 € / YR', colors.warning),
  }), [colors.up, colors.warning]);

  const brokerChips = useMemo(() => [
    { name: 'TRADE REPUBLIC', code: 'TR // 14 POS', col: colors.up, pos: [-1.0, 0.45, 0.12] },
    { name: 'SCALABLE CAPITAL', code: 'SC // 8 POS', col: colors.signal, pos: [0.1, 0.45, 0.12] },
    { name: 'INTERACTIVE BROKERS', code: 'IBKR // 5 POS', col: colors.warning, pos: [1.2, 0.45, 0.12] },
  ].map(b => ({
    ...b,
    tex: makeBrokerChipTexture(b.name, b.code, b.col),
  })), [colors.up, colors.signal, colors.warning]);

  // Terminal Slate Surface Grid & Matrix
  const { slateGridGeo, candleList, maSplineGeo, wickGeo } = useMemo(() => {
    // 6x4 Slate grid lines
    const gridLines = [];
    for (let i = 0; i <= 6; i++) {
      const x = -1.6 + (i / 6) * 3.2;
      gridLines.push(x, -1.05, 0.04, x, 1.05, 0.04);
    }
    for (let j = 0; j <= 4; j++) {
      const y = -1.05 + (j / 4) * 2.1;
      gridLines.push(-1.6, y, 0.04, 1.6, y, 0.04);
    }
    const gGeo = new THREE.BufferGeometry();
    gGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridLines, 3));

    // Candlesticks setup
    const cl = [];
    const wicks = [];
    const maPts = [];
    const startX = -2.0;
    const stepX = 0.36;

    CANDLE_DATA.forEach((d, i) => {
      const x = startX + i * stepX;
      const bodyH = Math.max(0.08, Math.abs(d.c - d.o));
      const bodyY = (d.o + d.c) / 2;

      // Circular Donut target coordinates for morphing
      const angle = (i / CANDLE_DATA.length) * Math.PI * 2;
      const targetX = Math.cos(angle) * 1.2;
      const targetY = Math.sin(angle) * 1.2;

      cl.push({
        origX: x,
        origY: bodyY,
        targetX,
        targetY,
        h: bodyH,
        up: d.up,
        tag: d.tag,
        sub: d.sub,
        high: d.h,
        low: d.l,
      });

      wicks.push(x, d.l, 0, x, d.h, 0);
      maPts.push(new THREE.Vector3(x, d.c + 0.12, 0.14));
    });

    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute('position', new THREE.Float32BufferAttribute(wicks, 3));

    const curve = new THREE.CatmullRomCurve3(maPts);
    const mGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(48));

    return {
      slateGridGeo: gGeo,
      candleList: cl,
      maSplineGeo: mGeo,
      wickGeo: wGeo,
    };
  }, []);

  // 3D Asset Allocation Donut Geometry
  const donutSlices = useMemo(() => {
    const rIn = 0.9;
    const rOut = 1.45;
    return [
      { geo: createDonutSliceGeometry(rIn, rOut, 0, Math.PI * 1.20, 0.26), col: colors.up },
      { geo: createDonutSliceGeometry(rIn, rOut, Math.PI * 1.23, Math.PI * 1.73, 0.22), col: colors.signal },
      { geo: createDonutSliceGeometry(rIn, rOut, Math.PI * 1.76, Math.PI * 1.96, 0.18), col: colors.warning },
      { geo: createDonutSliceGeometry(rIn, rOut, Math.PI * 1.99, Math.PI * 2.08, 0.15), col: colors.lineHard },
    ];
  }, [colors]);

  // Dividend Waterfall Columns
  const dividendBars = useMemo(() => {
    const dist = [0.12, 0.24, 0.42, 0.12, 1.45, 0.82, 0.12, 0.24, 0.42, 0.12, 0.24, 0.82];
    const bars = [];
    const pts = [];
    dist.forEach((val, i) => {
      const x = -1.25 + i * 0.23;
      bars.push({ x, h: val, isPeak: i === 4 || i === 5 });
      pts.push(new THREE.Vector3(x, val, 0));
    });
    const cGeo = new THREE.BufferGeometry().setFromPoints(new THREE.CatmullRomCurve3(pts).getPoints(36));
    return { bars, cGeo };
  }, []);

  // Slate tilt interpolation
  const slateRotX = -0.15 + tiltProgress * (-Math.PI / 2 + 0.15 + 0.35);
  const slatePosY = 0.05 - tiltProgress * 0.70;
  const slateOpacity = Math.max(0.15, 1 - candleToDonut * 0.7);

  // Floating broker chip visibility
  const chipOpacity = Math.max(0, 1 - tiltProgress * 1.8);

  // Candlestick visibility and morph
  const candleOpacity = Math.max(0, candleRise * (1 - candleToDonut * 1.2));
  const candleScaleY = candleRise * (1 - candleToDonut * 0.6);

  useFrame((_, dt) => {
    if (terminalGroupRef.current && !REDUCED_MOTION) {
      terminalGroupRef.current.rotation.y = Math.sin(progress * 4) * 0.04;
    }
  });

  return (
    <group ref={terminalGroupRef}>
      {/* ── 1. The Core Celex Terminal Slate (Transforms smoothly into Trading Floor) ── */}
      <group position={[0.1, slatePosY, 0]} rotation={[slateRotX, 0, 0]}>
        {/* Terminal Glass Slab */}
        <mesh>
          <boxGeometry args={[3.4, 2.2, 0.06]} />
          <meshBasicMaterial color="#111110" transparent opacity={slateOpacity * 0.95} />
        </mesh>
        {/* Fine Bevel Border */}
        <mesh>
          <boxGeometry args={[3.42, 2.22, 0.062]} />
          <meshBasicMaterial color={colors.lineHard} wireframe transparent opacity={slateOpacity} />
        </mesh>
        {/* Storage / Trading Matrix Lines */}
        <lineSegments geometry={slateGridGeo}>
          <lineBasicMaterial color={colors.line} transparent opacity={slateOpacity * 0.8} />
        </lineSegments>

        {/* ── Stage 1: Floating Broker Position Data Chips ── */}
        {chipOpacity > 0.02 && (
          <group position={[0, 0, 0.05]}>
            {brokerChips.map((b, idx) => (
              <sprite key={idx} position={b.pos} scale={[0.95, 0.32, 1]}>
                <spriteMaterial map={b.tex} transparent opacity={chipOpacity} />
              </sprite>
            ))}
            {/* Air-Gapped Terminal Header Badge */}
            {badges.vault && (
              <sprite position={[-0.12, -0.65, 0.15]} scale={[1.4, 0.52, 1]}>
                <spriteMaterial map={badges.vault} transparent opacity={chipOpacity} />
              </sprite>
            )}
          </group>
        )}

        {/* Trading Floor Isometric Grid Floor (Extends when tilted) */}
        {tiltProgress > 0.2 && (
          <group position={[0, -0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <gridHelper args={[6.5, 13, colors.lineHard, colors.line]} />
          </group>
        )}
      </group>

      {/* ── 2. Candlestick Chart (Rises up out of the tilted Terminal Matrix) ── */}
      {candleOpacity > 0.01 && (
        <group position={[0.1, -0.65, 0]} scale={0.78}>
          {/* Wick Lines */}
          <lineSegments geometry={wickGeo} scale={[1, candleScaleY, 1]}>
            <lineBasicMaterial color={colors.lineHard} transparent opacity={candleOpacity * 0.85} />
          </lineSegments>

          {/* 3D Candlestick Bodies (Morph from line into ring coordinates) */}
          {candleList.map((c, i) => {
            const curX = c.origX * (1 - candleToDonut) + c.targetX * candleToDonut;
            const curY = (c.origY * (1 - candleToDonut) + c.targetY * candleToDonut) * candleScaleY;
            const col = c.up ? colors.up : colors.down;

            return (
              <group key={i} position={[curX, curY, 0]}>
                <mesh scale={[1, candleScaleY, 1]}>
                  <boxGeometry args={[0.22, c.h, 0.22]} />
                  <meshBasicMaterial color={col} transparent opacity={candleOpacity * 0.85} />
                </mesh>
                <mesh scale={[1, candleScaleY, 1]}>
                  <boxGeometry args={[0.222, c.h + 0.002, 0.222]} />
                  <meshBasicMaterial color={col} wireframe transparent opacity={candleOpacity * 0.95} />
                </mesh>
              </group>
            );
          })}

          {/* Moving Average Glowing Ribbon */}
          <line geometry={maSplineGeo} scale={[1, candleScaleY, 1]}>
            <lineBasicMaterial color={colors.up} transparent opacity={candleOpacity * 0.95} />
          </line>

          {/* Ticker Badges */}
          {candleRise > 0.7 && candleToDonut < 0.35 && (
            <group>
              {badges.nvda && (
                <sprite position={[-0.96, 1.45, 0.3]} scale={[1.3, 0.48, 1]}>
                  <spriteMaterial map={badges.nvda} transparent opacity={candleOpacity} />
                </sprite>
              )}
              {badges.aapl && (
                <sprite position={[0.18, 1.95, 0.3]} scale={[1.3, 0.48, 1]}>
                  <spriteMaterial map={badges.aapl} transparent opacity={candleOpacity} />
                </sprite>
              )}
              {badges.msft && (
                <sprite position={[1.32, 2.55, 0.3]} scale={[1.3, 0.48, 1]}>
                  <spriteMaterial map={badges.msft} transparent opacity={candleOpacity} />
                </sprite>
              )}
            </group>
          )}
        </group>
      )}

      {/* ── 3. Asset Allocation Donut & Dividend Waterfall (Assembled from converged data) ── */}
      {donutFactor > 0.01 && (
        <group position={[0.1, -0.05, 0]} scale={donutFactor * 0.78} rotation={[0.42, -0.25, 0.1]}>
          {/* 3D Segmented Donut */}
          <group position={[-0.45, 0.3, 0]}>
            {donutSlices.map((s, idx) => (
              <group key={idx}>
                <mesh geometry={s.geo}>
                  <meshBasicMaterial color={s.col} transparent opacity={donutFactor * 0.85} side={THREE.DoubleSide} />
                </mesh>
                <mesh geometry={s.geo}>
                  <meshBasicMaterial color={s.col} wireframe transparent opacity={donutFactor * 0.95} />
                </mesh>
              </group>
            ))}
          </group>

          {/* 12-Month Dividend Waterfall Columns */}
          {dividendFactor > 0.01 && (
            <group position={[0.55, -0.65, 0.3]} scale={dividendFactor}>
              {dividendBars.bars.map((b, i) => (
                <group key={i} position={[b.x, b.h / 2, 0]}>
                  <mesh>
                    <boxGeometry args={[0.16, b.h, 0.16]} />
                    <meshBasicMaterial color={b.isPeak ? colors.up : colors.ink3} transparent opacity={dividendFactor * 0.75} />
                  </mesh>
                  <mesh>
                    <boxGeometry args={[0.162, b.h + 0.002, 0.162]} />
                    <meshBasicMaterial color={b.isPeak ? colors.up : colors.ink2} wireframe transparent opacity={dividendFactor * 0.9} />
                  </mesh>
                </group>
              ))}
              <line geometry={dividendBars.cGeo}>
                <lineBasicMaterial color={colors.warning} transparent opacity={dividendFactor * 0.95} />
              </line>
            </group>
          )}

          {/* Metric Badges */}
          {badges.alloc && (
            <sprite position={[-0.3, 1.45, 0.6]} scale={[1.35, 0.50, 1]}>
              <spriteMaterial map={badges.alloc} transparent opacity={donutFactor} />
            </sprite>
          )}
          {badges.div && (
            <sprite position={[0.75, 0.95, 0.8]} scale={[1.25, 0.48, 1]}>
              <spriteMaterial map={badges.div} transparent opacity={donutFactor} />
            </sprite>
          )}
        </group>
      )}

      {/* ── 4. Terminal CSV Runway (Final Stage Dock) ── */}
      {runwayFactor > 0.01 && (
        <group position={[0, -1.8, 0]} scale={runwayFactor}>
          <gridHelper args={[24, 32, colors.lineHard, colors.line]} />
          <group position={[0, 0.05, 1.2]} rotation={[-Math.PI / 2, 0, 0]}>
            <mesh>
              <ringGeometry args={[1.4, 1.44, 48]} />
              <meshBasicMaterial color={colors.signal} side={THREE.DoubleSide} transparent opacity={runwayFactor * 0.75} />
            </mesh>
            <mesh>
              <ringGeometry args={[0.8, 0.83, 36]} />
              <meshBasicMaterial color={colors.up} side={THREE.DoubleSide} transparent opacity={runwayFactor * 0.85} />
            </mesh>
          </group>
        </group>
      )}
    </group>
  );
}

// ─────────────────────────────────────────────────────────────────────
// AMBIENT PARTICLES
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
// SMOOTH CONTINUOUS CAMERA CHOREOGRAPHY
// ─────────────────────────────────────────────────────────────────────
function StoryCameraController({ progress, tilt }) {
  const { camera } = useThree();
  const posTarget = useRef(new THREE.Vector3(0, 0, 5.2));
  const lookTarget = useRef(new THREE.Vector3(0, 0, 0));

  useFrame(() => {
    let tx = 0, ty = 0, tz = 5.2;
    let lx = 0, ly = 0, lz = 0;

    if (progress < 0.26) {
      // Act 1: Direct view of the upright Terminal Slate
      ty = progress * 0.15;
      tz = 5.2;
    } else if (progress < 0.54) {
      // Act 2: Elevate slightly into 3D trading floor perspective
      const p = (progress - 0.26) / 0.28;
      tx = 0.05;
      ty = 0.1 + p * 0.2;
      tz = 4.95;
      ly = 0.05;
    } else if (progress < 0.82) {
      // Act 3: Elevated isometric view for Asset Allocation & Waterfall
      const p = (progress - 0.54) / 0.28;
      tx = 0.08;
      ty = 0.2 + p * 0.25;
      tz = 4.85;
      ly = 0.05;
    } else {
      // Act 4: Downward glide into the landing dock runway
      const p = Math.min(1, (progress - 0.82) / 0.18);
      ty = 0.45 + p * 1.0;
      tz = 4.85 + p * 0.5;
      ly = -p * 0.8;
    }

    // Dampened mouse parallax tilt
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
        <UnifiedPortfolioTerminal colors={colors} progress={progress} />
      </Canvas>
    </div>
  );
}
