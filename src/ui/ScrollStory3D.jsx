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
 * Hermite smoothstep for velvet interpolation.
 */
const smoothStep = (min, max, val) => {
  const x = Math.max(0, Math.min(1, (val - min) / (max - min)));
  return x * x * (3 - 2 * x);
};

/**
 * Creates 512x160 high-DPI canvas textures for razor-sharp 3D badges on Retina/4K displays.
 */
function makeHighResBadgeTexture(title, subtitle, accentColor) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  // Dark frosted chassis
  ctx.fillStyle = 'rgba(14, 14, 13, 0.96)';
  ctx.strokeStyle = '#383835';
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(8, 8, 496, 144, 20);
  else ctx.rect(8, 8, 496, 144);
  ctx.fill();
  ctx.stroke();

  // Subtle inner accent line
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(14, 14, 484, 132, 16);
  ctx.stroke();

  // Glowing status beacon
  const col = accentColor || '#85EDA5';
  const grad = ctx.createRadialGradient(48, 80, 2, 48, 80, 18);
  grad.addColorStop(0, col);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(48, 80, 18, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(48, 80, 6, 0, Math.PI * 2);
  ctx.fill();

  // Typography
  ctx.fillStyle = '#F9F5EF';
  ctx.font = 'bold 30px "JetBrains Mono", monospace';
  ctx.fillText(title, 82, 68);

  if (subtitle) {
    ctx.fillStyle = '#A9A49C';
    ctx.font = '22px "JetBrains Mono", monospace';
    ctx.fillText(subtitle, 82, 114);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  return texture;
}

function createDonutSliceGeometry(rIn, rOut, startAngle, endAngle, depth = 0.28) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, rOut, startAngle, endAngle, false);
  shape.absarc(0, 0, rIn, endAngle, startAngle, true);
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.02,
    bevelThickness: 0.02,
  });
}

// ─────────────────────────────────────────────────────────────────────
// 13 CANDLESTICK TRADING DATA (High-volatility institutional breakout)
// ─────────────────────────────────────────────────────────────────────
const CANDLE_DATA = [
  { o: 0.15, c: 0.40, h: 0.52, l: 0.05, vol: 0.45, up: true },
  { o: 0.40, c: 0.25, h: 0.48, l: 0.18, vol: 0.35, up: false },
  { o: 0.25, c: 0.65, h: 0.75, l: 0.20, vol: 0.65, up: true },
  { o: 0.65, c: 0.50, h: 0.72, l: 0.42, vol: 0.48, up: false },
  { o: 0.50, c: 0.95, h: 1.08, l: 0.45, vol: 0.95, up: true, tag: 'BREAKOUT', ticker: 'NVDA' },
  { o: 0.95, c: 1.35, h: 1.48, l: 0.88, vol: 1.30, up: true },
  { o: 1.35, c: 1.15, h: 1.42, l: 1.05, vol: 0.70, up: false },
  { o: 1.15, c: 1.62, h: 1.74, l: 1.10, vol: 1.15, up: true, tag: 'ATH RETEST', ticker: 'AAPL' },
  { o: 1.62, c: 1.98, h: 2.10, l: 1.55, vol: 1.45, up: true },
  { o: 1.98, c: 1.80, h: 2.05, l: 1.70, vol: 0.65, up: false },
  { o: 1.80, c: 2.25, h: 2.40, l: 1.75, vol: 1.60, up: true, tag: 'EXPANSION', ticker: 'MSFT' },
  { o: 2.25, c: 2.10, h: 2.35, l: 1.95, vol: 0.75, up: false },
  { o: 2.10, c: 2.65, h: 2.80, l: 2.05, vol: 2.10, up: true, tag: 'HIGH $265.40', ticker: 'TOP' },
];

// ─────────────────────────────────────────────────────────────────────
// TRADINGVIEW MASTER 3D WORKSTATION
// ─────────────────────────────────────────────────────────────────────
function TradingViewWorkstation({ colors, progress = 0 }) {
  const tickRef = useRef();

  // High-Res Badges
  const badges = useMemo(() => ({
    local: makeHighResBadgeTexture('CELEX · AIR-GAPPED', '100% Client-Side · Zero Backend', colors.up),
    tr: makeHighResBadgeTexture('TRADE REPUBLIC', '14 Positions · Synced Locally', colors.up),
    sc: makeHighResBadgeTexture('SCALABLE CAPITAL', '8 Positions · AES Encrypted', colors.signal),
    ibkr: makeHighResBadgeTexture('INTERACTIVE BROKERS', '5 Positions · Verified Local', colors.warning),
    breakout: makeHighResBadgeTexture('NVDA · $265.40 (+6.4%)', 'Volume Expansion Confirmed', colors.up),
    alloc: makeHighResBadgeTexture('ASSET ALLOCATION', '68% Equities · 20% Tech · 12% Income', colors.signal),
    dividend: makeHighResBadgeTexture('12-MO DIVIDEND FLOW', '+4.2% Yield · Peak May/Jun', colors.warning),
    runway: makeHighResBadgeTexture('INGEST RUNWAY', 'Ready for Drag & Drop CSV', colors.up),
  }), [colors]);

  // Geometric Candlesticks, 3D EMA Tubes, and Volume Profiles
  const chartData = useMemo(() => {
    const startX = -2.3;
    const stepX = 0.32;

    const ema9Pts = [];
    const ema21Pts = [];
    const ema55Pts = [];

    const candles = CANDLE_DATA.map((d, i) => {
      const x = startX + i * stepX;
      const h = Math.max(0.12, Math.abs(d.c - d.o));
      const y = (d.o + d.c) / 2;
      const wickH = d.h - d.l;
      const wickY = (d.h + d.l) / 2;

      ema9Pts.push(new THREE.Vector3(x, d.c + 0.12, 0.08));
      ema21Pts.push(new THREE.Vector3(x, (d.o + d.c) / 2 - 0.14, 0.05));
      ema55Pts.push(new THREE.Vector3(x, d.l - 0.28, 0.02));

      return {
        x,
        y,
        h,
        wickY,
        wickH,
        volH: d.vol * 0.38,
        up: d.up,
        tag: d.tag,
        ticker: d.ticker,
        c: d.c,
      };
    });

    const c9 = new THREE.CatmullRomCurve3(ema9Pts);
    const c21 = new THREE.CatmullRomCurve3(ema21Pts);
    const c55 = new THREE.CatmullRomCurve3(ema55Pts);

    const tubeEMA9 = new THREE.TubeGeometry(c9, 64, 0.024, 8, false);
    const tubeEMA21 = new THREE.TubeGeometry(c21, 64, 0.022, 8, false);
    const tubeEMA55 = new THREE.TubeGeometry(c55, 64, 0.020, 8, false);

    // Baseline horizontal price laser
    const laserPts = [new THREE.Vector3(-2.8, 2.65, 0.08), new THREE.Vector3(2.4, 2.65, 0.08)];
    const laserGeo = new THREE.BufferGeometry().setFromPoints(laserPts);

    return { candles, tubeEMA9, tubeEMA21, tubeEMA55, laserGeo };
  }, []);

  // 3D Asset Allocation Gyroscope
  const donutSlices = useMemo(() => {
    const rIn = 0.90;
    const rOut = 1.42;
    return [
      { geo: createDonutSliceGeometry(rIn, rOut, 0, Math.PI * 1.36, 0.26), col: colors.up },
      { geo: createDonutSliceGeometry(rIn, rOut, Math.PI * 1.39, Math.PI * 1.82, 0.22), col: colors.signal },
      { geo: createDonutSliceGeometry(rIn, rOut, Math.PI * 1.85, Math.PI * 2.02, 0.18), col: colors.warning },
      { geo: createDonutSliceGeometry(rIn, rOut, Math.PI * 2.05, Math.PI * 2.18, 0.15), col: colors.ink3 },
    ];
  }, [colors]);

  // 12-Month Monolithic Dividend Waterfall
  const dividendBars = useMemo(() => {
    const dist = [0.18, 0.28, 0.48, 0.22, 1.55, 1.10, 0.24, 0.32, 0.54, 0.26, 0.38, 1.20];
    const bars = [];
    const pts = [];
    dist.forEach((val, i) => {
      const x = -1.10 + i * 0.20;
      bars.push({ x, h: val, isPeak: i === 4 || i === 5 || i === 11 });
      pts.push(new THREE.Vector3(x, val, 0));
    });
    const cGeo = new THREE.BufferGeometry().setFromPoints(new THREE.CatmullRomCurve3(pts).getPoints(40));
    return { bars, cGeo };
  }, []);

  // Continuous animation factors across scroll progress
  // Act 1 (0.00 - 0.35): Local Security & Memory Matrix
  const localShieldFactor = Math.max(0, 1 - smoothStep(0.18, 0.35, progress));

  // Act 2 (0.20 - 0.65): TradingView 3D Candlesticks & EMA Tubes
  const chartRiseFactor = smoothStep(0.18, 0.36, progress);
  const chartFadeFactor = Math.max(0, 1 - smoothStep(0.50, 0.66, progress));
  const chartScale = chartRiseFactor * chartFadeFactor;

  // Act 3 (0.50 - 0.90): Asset Allocation Gyroscope & Dividend Waterfall
  const analyticsRise = smoothStep(0.52, 0.68, progress);
  const analyticsFade = Math.max(0, 1 - smoothStep(0.80, 0.95, progress));
  const analyticsScale = analyticsRise * analyticsFade;

  // Act 4 (0.75 - 1.00): Runway Beacon & CSV Dropdock
  const runwayFactor = smoothStep(0.76, 0.96, progress);

  // Micro live tick pulsation in real time
  useFrame(({ clock }) => {
    if (tickRef.current && !REDUCED_MOTION) {
      const t = clock.getElapsedTime();
      const pulse = 1 + Math.sin(t * 4) * 0.06;
      tickRef.current.scale.set(pulse, pulse, pulse);
    }
  });

  return (
    <group position={[0, -0.15, 0]}>
      {/* ── 1. The Obsidian Trading Deck Chassis (Floor) ── */}
      <group position={[0, -1.1, 0]} rotation={[-Math.PI / 2 + 0.35, 0, 0]}>
        <mesh receiveShadow>
          <boxGeometry args={[6.8, 4.6, 0.12]} />
          <meshStandardMaterial
            color="#0E0E0D"
            roughness={0.28}
            metalness={0.82}
            envMapIntensity={0.5}
          />
        </mesh>

        {/* Chassis Hairline Border */}
        <lineSegments>
          <edgesGeometry args={[new THREE.BoxGeometry(6.8, 4.6, 0.12)]} />
          <lineBasicMaterial color={colors.lineHard} />
        </lineSegments>

        {/* Precision Coordinate Laser Grid */}
        <group position={[0, 0, 0.07]}>
          <gridHelper args={[6.4, 20, colors.lineHard, colors.line]} rotation={[Math.PI / 2, 0, 0]} />
        </group>
      </group>

      {/* ── 2. Station 1: Floating Local Security Conduits ── */}
      {localShieldFactor > 0.01 && (
        <group position={[0, 0.15, 0]} scale={localShieldFactor}>
          {badges.local && (
            <sprite position={[0, 0.95, 0.3]} scale={[1.65, 0.50, 1]}>
              <spriteMaterial map={badges.local} transparent opacity={localShieldFactor} />
            </sprite>
          )}

          {/* 3 Broker Ingest Conduits */}
          {badges.tr && (
            <sprite position={[-0.95, 0.20, 0.2]} scale={[1.45, 0.45, 1]}>
              <spriteMaterial map={badges.tr} transparent opacity={localShieldFactor * 0.9} />
            </sprite>
          )}
          {badges.sc && (
            <sprite position={[0, -0.22, 0.3]} scale={[1.45, 0.45, 1]}>
              <spriteMaterial map={badges.sc} transparent opacity={localShieldFactor * 0.95} />
            </sprite>
          )}
          {badges.ibkr && (
            <sprite position={[0.95, 0.20, 0.2]} scale={[1.45, 0.45, 1]}>
              <spriteMaterial map={badges.ibkr} transparent opacity={localShieldFactor * 0.9} />
            </sprite>
          )}

          {/* Concentric Security Shield Rings */}
          <group position={[0, -0.4, 0.1]} rotation={[-Math.PI / 2 + 0.35, 0, 0]}>
            <mesh>
              <ringGeometry args={[1.5, 1.53, 64]} />
              <meshBasicMaterial color={colors.up} side={THREE.DoubleSide} transparent opacity={localShieldFactor * 0.4} />
            </mesh>
            <mesh>
              <ringGeometry args={[2.1, 2.13, 64]} />
              <meshBasicMaterial color={colors.signal} side={THREE.DoubleSide} transparent opacity={localShieldFactor * 0.25} />
            </mesh>
          </group>
        </group>
      )}

      {/* ── 3. Station 2: TradingView 3D Candlestick Engine & EMA Tubes ── */}
      {chartScale > 0.01 && (
        <group position={[-0.32, -0.55, 0]} scale={[1, chartScale, 1]}>
          {/* Candlestick Series */}
          {chartData.candles.map((c, i) => {
            const isBull = c.up;
            const matColor = isBull ? colors.up : colors.down;
            const emissiveCol = isBull ? '#0e3b20' : '#4a1212';

            return (
              <group key={i} position={[c.x, 0, 0]}>
                {/* 3D Candle Body */}
                <mesh position={[0, c.y, 0]}>
                  <boxGeometry args={[0.22, c.h, 0.22]} />
                  <meshStandardMaterial
                    color={matColor}
                    emissive={emissiveCol}
                    emissiveIntensity={0.45}
                    roughness={0.16}
                    metalness={0.22}
                    transparent
                    opacity={chartScale * 0.92}
                  />
                </mesh>

                {/* 3D Wick (High/Low Laser Rod) */}
                <mesh position={[0, c.wickY, 0]}>
                  <cylinderGeometry args={[0.016, 0.016, c.wickH, 8]} />
                  <meshStandardMaterial
                    color={matColor}
                    roughness={0.2}
                    metalness={0.5}
                    transparent
                    opacity={chartScale * 0.9}
                  />
                </mesh>

                {/* 3D Volume Histogram Pillar */}
                <mesh position={[0, c.volH / 2 - 0.65, 0]}>
                  <boxGeometry args={[0.20, c.volH, 0.20]} />
                  <meshStandardMaterial
                    color={matColor}
                    roughness={0.25}
                    metalness={0.4}
                    transparent
                    opacity={chartScale * 0.55}
                  />
                </mesh>
              </group>
            );
          })}

          {/* 3D EMA Tube Ribbons (Glossy Curving Light Beams) */}
          <mesh geometry={chartData.tubeEMA9}>
            <meshStandardMaterial
              color={colors.up}
              emissive="#134e2c"
              emissiveIntensity={0.65}
              roughness={0.2}
              metalness={0.35}
              transparent
              opacity={chartScale * 0.95}
            />
          </mesh>

          <mesh geometry={chartData.tubeEMA21}>
            <meshStandardMaterial
              color={colors.warning}
              emissive="#4a3808"
              emissiveIntensity={0.6}
              roughness={0.2}
              metalness={0.35}
              transparent
              opacity={chartScale * 0.9}
            />
          </mesh>

          <mesh geometry={chartData.tubeEMA55}>
            <meshStandardMaterial
              color={colors.signal}
              emissive="#30185e"
              emissiveIntensity={0.55}
              roughness={0.2}
              metalness={0.35}
              transparent
              opacity={chartScale * 0.85}
            />
          </mesh>

          {/* Horizontal Resistance Laser Level */}
          <line geometry={chartData.laserGeo}>
            <lineBasicMaterial color={colors.up} transparent opacity={chartScale * 0.6} />
          </line>

          {/* Live Tick Reticle & Floating Breakout Badge */}
          {chartRiseFactor > 0.6 && badges.breakout && (
            <group position={[1.54, 2.65, 0.2]}>
              <group ref={tickRef}>
                <mesh rotation={[0, 0, 0]}>
                  <ringGeometry args={[0.18, 0.22, 32]} />
                  <meshBasicMaterial color={colors.up} side={THREE.DoubleSide} transparent opacity={chartScale} />
                </mesh>
                <mesh>
                  <circleGeometry args={[0.06, 16]} />
                  <meshBasicMaterial color={colors.up} />
                </mesh>
              </group>

              {/* Floating 3D Ticker Glass Badge */}
              <sprite position={[-1.1, 0.15, 0.3]} scale={[1.65, 0.52, 1]}>
                <spriteMaterial map={badges.breakout} transparent opacity={chartScale} />
              </sprite>
            </group>
          )}
        </group>
      )}

      {/* ── 4. Station 3: Multi-Asset Allocation Gyroscope & Dividend Horizon ── */}
      {analyticsScale > 0.01 && (
        <group position={[-0.15, 0.05, 0]} scale={analyticsScale * 0.80} rotation={[0.38, -0.18, 0.06]}>
          {/* 3D Segmented Donut Gyroscope */}
          <group position={[-0.85, 0.3, 0]}>
            {donutSlices.map((s, idx) => (
              <mesh key={idx} geometry={s.geo}>
                <meshStandardMaterial
                  color={s.col}
                  roughness={0.18}
                  metalness={0.38}
                  transparent
                  opacity={analyticsScale * 0.9}
                  side={THREE.DoubleSide}
                />
              </mesh>
            ))}
            {badges.alloc && (
              <sprite position={[-0.45, 1.45, 0.5]} scale={[1.55, 0.48, 1]}>
                <spriteMaterial map={badges.alloc} transparent opacity={analyticsScale} />
              </sprite>
            )}
          </group>

          {/* 12-Month Monolithic Dividend Waterfall Pillars */}
          <group position={[0.75, -0.55, 0.2]}>
            {dividendBars.bars.map((b, i) => (
              <group key={i} position={[b.x, b.h / 2, 0]}>
                <mesh>
                  <boxGeometry args={[0.16, b.h, 0.16]} />
                  <meshStandardMaterial
                    color={b.isPeak ? colors.up : colors.ink2}
                    emissive={b.isPeak ? '#165e34' : '#1c1b19'}
                    emissiveIntensity={b.isPeak ? 0.6 : 0.2}
                    roughness={0.2}
                    metalness={0.4}
                    transparent
                    opacity={analyticsScale * 0.88}
                  />
                </mesh>
              </group>
            ))}

            {/* Glowing Golden Dividend Spline Curve */}
            <line geometry={dividendBars.cGeo}>
              <lineBasicMaterial color={colors.warning} transparent opacity={analyticsScale * 0.95} />
            </line>

            {badges.dividend && (
              <sprite position={[0.20, 1.35, 0.5]} scale={[1.55, 0.48, 1]}>
                <spriteMaterial map={badges.dividend} transparent opacity={analyticsScale} />
              </sprite>
            )}
          </group>
        </group>
      )}

      {/* ── 5. Station 4: Tactical Runway & CSV Dropdock ── */}
      {runwayFactor > 0.01 && (
        <group position={[0, -1.8, 0]} scale={runwayFactor}>
          <gridHelper args={[24, 32, colors.lineHard, colors.line]} />
          <group position={[0, 0.08, 1.2]} rotation={[-Math.PI / 2, 0, 0]}>
            <mesh>
              <ringGeometry args={[1.5, 1.55, 48]} />
              <meshBasicMaterial color={colors.signal} side={THREE.DoubleSide} transparent opacity={runwayFactor * 0.8} />
            </mesh>
            <mesh>
              <ringGeometry args={[0.9, 0.94, 36]} />
              <meshBasicMaterial color={colors.up} side={THREE.DoubleSide} transparent opacity={runwayFactor * 0.9} />
            </mesh>
            {badges.runway && (
              <sprite position={[0, 0, 0.6]} scale={[1.7, 0.52, 1]} rotation={[Math.PI / 2, 0, 0]}>
                <spriteMaterial map={badges.runway} transparent opacity={runwayFactor} />
              </sprite>
            )}
          </group>
        </group>
      )}
    </group>
  );
}

// ─────────────────────────────────────────────────────────────────────
// AMBIENT ATMOSPHERIC DUST (Subtle Floating Particles)
// ─────────────────────────────────────────────────────────────────────
function AmbientMarketDust({ colors }) {
  const points = useMemo(() => {
    const coords = [];
    for (let i = 0; i < 160; i++) {
      coords.push(
        (Math.random() - 0.5) * 16,
        (Math.random() - 0.5) * 12,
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
      <pointsMaterial size={0.035} color={colors.ink3} transparent opacity={0.35} sizeAttenuation />
    </points>
  );
}

// ─────────────────────────────────────────────────────────────────────
// CONTINUOUS SILKY CAMERA CONTROLLER (ZERO DEAD ZONES, VELVET DAMPING)
// ─────────────────────────────────────────────────────────────────────
function StoryCameraController({ progress, tilt }) {
  const { camera } = useThree();
  const currentPos = useRef(new THREE.Vector3(0, 0.6, 6.2));
  const currentLook = useRef(new THREE.Vector3(0, 0.0, 0));
  const progressDamped = useRef(progress);

  // Keyframes for the continuous TradingView 3D Fly-Through
  const camKeyframes = useMemo(() => [
    { p: 0.00, pos: new THREE.Vector3(0.0, 0.6, 6.2), tgt: new THREE.Vector3(0.0, 0.0, 0.0) },
    { p: 0.38, pos: new THREE.Vector3(-0.3, 2.0, 5.6), tgt: new THREE.Vector3(-0.15, 0.65, 0.0) },
    { p: 0.72, pos: new THREE.Vector3(0.0, 2.2, 5.2), tgt: new THREE.Vector3(0.0, 0.40, 0.0) },
    { p: 1.00, pos: new THREE.Vector3(0.0, 4.4, 3.4), tgt: new THREE.Vector3(0.0, -1.0, 0.0) },
  ], []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);

    // 1. Inertial Damping on Progress (Eliminates scroll stepping & jumps)
    progressDamped.current = THREE.MathUtils.damp(progressDamped.current, progress, 5.2, dt);
    const p = Math.max(0, Math.min(1, progressDamped.current));

    // 2. Continuous Spline Interpolation across keyframes
    let targetPos = camKeyframes[0].pos;
    let targetTgt = camKeyframes[0].tgt;

    for (let i = 0; i < camKeyframes.length - 1; i++) {
      const k0 = camKeyframes[i];
      const k1 = camKeyframes[i + 1];
      if (p >= k0.p && p <= k1.p) {
        const alpha = (p - k0.p) / (k1.p - k0.p);
        const smoothAlpha = alpha * alpha * (3 - 2 * alpha);
        targetPos = new THREE.Vector3().lerpVectors(k0.pos, k1.pos, smoothAlpha);
        targetTgt = new THREE.Vector3().lerpVectors(k0.tgt, k1.tgt, smoothAlpha);
        break;
      }
    }

    // 3. Interactive Mouse Parallax (Damped)
    const parallaxX = (tilt?.z || 0) * 0.40;
    const parallaxY = (tilt?.x || 0) * 0.40;

    const finalCamX = targetPos.x + parallaxX;
    const finalCamY = targetPos.y + parallaxY;
    const finalCamZ = targetPos.z;

    // 4. Smooth Frame-by-Frame Damping for Camera and LookAt Target
    currentPos.current.x = THREE.MathUtils.damp(currentPos.current.x, finalCamX, 4.8, dt);
    currentPos.current.y = THREE.MathUtils.damp(currentPos.current.y, finalCamY, 4.8, dt);
    currentPos.current.z = THREE.MathUtils.damp(currentPos.current.z, finalCamZ, 4.8, dt);

    currentLook.current.x = THREE.MathUtils.damp(currentLook.current.x, targetTgt.x, 4.8, dt);
    currentLook.current.y = THREE.MathUtils.damp(currentLook.current.y, targetTgt.y, 4.8, dt);
    currentLook.current.z = THREE.MathUtils.damp(currentLook.current.z, targetTgt.z, 4.8, dt);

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
        tiltRef.current = { x: -ny * 0.20, z: nx * 0.20 };
      }}
      onPointerLeave={() => {
        tiltRef.current = { x: 0, z: 0 };
      }}
    >
      <Canvas
        camera={{ position: [0, 0.6, 6.2], fov: 42, near: 0.1, far: 50 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        dpr={[1, 2]}
      >
        <fog attach="fog" args={[colors.bg, 8, 20]} />

        {/* Cinematic 3-Point Studio Lighting (TradingView Pro Aesthetic) */}
        <ambientLight intensity={0.75} color="#282826" />
        <directionalLight position={[6, 14, 8]} intensity={2.6} color="#FFFBF5" castShadow />
        <directionalLight position={[-8, 6, -4]} intensity={1.4} color={colors.up} />
        <directionalLight position={[4, -4, -6]} intensity={1.0} color={colors.signal} />
        <pointLight position={[1.5, 2.6, 1.2]} intensity={1.8} color={colors.up} distance={8} />

        <StoryCameraController progress={progress} tilt={tiltRef.current} />
        <AmbientMarketDust colors={colors} />
        <TradingViewWorkstation colors={colors} progress={progress} />
      </Canvas>
    </div>
  );
}
