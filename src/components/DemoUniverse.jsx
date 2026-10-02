import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { gsap } from '../lib/gsap';
import { REDUCED_MOTION } from '../lib/motion';
import { useLang } from '../context/LangCtx';
import { useFmt } from '../context/CurrencyCtx';
import { dirClass, signedPct, weightOf } from '../lib/portfolio';
import { safe } from '../lib/utils';
import {
  Sparkles, Maximize2, Minimize2, RotateCcw,
  Compass, TrendingUp, Layers, Grid3X3, Zap, ArrowRight, X, TrendingDown
} from 'lucide-react';

// Coordinates definition for the 8 holdings across the 4 modes
const HOLDINGS_CONFIG = [
  {
    isin: 'IE00B4L5Y983', ticker: 'EUNL', name: 'iShares Core MSCI World ETF',
    type: 'ETF', class: 'etf',
    constellation: [2.6, 1.2, -1.4],
    topography: [-1.8, 1.45, -1.2],
    orbits: [3.7 * Math.cos(0.5), 0, 3.7 * Math.sin(0.5)],
    matrix: [-0.6, 1.1, 1.8], // Moderate risk, solid return, high weight
  },
  {
    isin: 'IE00B3RBWM25', ticker: 'VWCE', name: 'Vanguard FTSE All-World ETF',
    type: 'ETF', class: 'etf',
    constellation: [1.8, -1.6, 2.0],
    topography: [-0.8, 1.23, -1.5],
    orbits: [3.7 * Math.cos(2.8), 0, 3.7 * Math.sin(2.8)],
    matrix: [-0.3, 0.95, -0.6], // Moderate risk, solid return, medium weight
  },
  {
    isin: 'US0378331005', ticker: 'AAPL', name: 'Apple Inc.',
    type: 'Aktie', class: 'stock',
    constellation: [-2.2, 1.6, 1.5],
    topography: [1.2, 1.07, -0.6],
    orbits: [2.3 * Math.cos(0.3), 0, 2.3 * Math.sin(0.3)],
    matrix: [1.8, 0.85, -0.2], // Higher risk, good return
  },
  {
    isin: 'US5949181045', ticker: 'MSFT', name: 'Microsoft Corporation',
    type: 'Aktie', class: 'stock',
    constellation: [-1.7, -1.5, -2.3],
    topography: [1.8, 1.52, 0.4],
    orbits: [2.3 * Math.cos(1.5), 0, 2.3 * Math.sin(1.5)],
    matrix: [2.1, 1.25, 0.2],
  },
  {
    isin: 'DE0007164600', ticker: 'SAP', name: 'SAP SE',
    type: 'Aktie', class: 'stock',
    constellation: [0.8, 2.4, 1.8],
    topography: [-1.2, 2.24, 1.2],
    orbits: [2.3 * Math.cos(2.8), 0, 2.3 * Math.sin(2.8)],
    matrix: [1.4, 1.8, -0.8],
  },
  {
    isin: 'US67066G1040', ticker: 'NVDA', name: 'NVIDIA Corporation',
    type: 'Aktie', class: 'stock',
    constellation: [-2.9, 0.4, -1.6],
    topography: [0.0, 3.5, 0.0],
    orbits: [2.3 * Math.cos(4.1), 0, 2.3 * Math.sin(4.1)],
    matrix: [3.2, 3.4, -1.5], // Highest risk/beta, stellar return
  },
  {
    isin: 'DE0008404005', ticker: 'ALV', name: 'Allianz SE',
    type: 'Aktie', class: 'stock',
    constellation: [2.1, -0.8, -2.6],
    topography: [-2.0, 1.24, 1.5],
    orbits: [2.3 * Math.cos(5.3), 0, 2.3 * Math.sin(5.3)],
    matrix: [0.6, 1.0, 1.2], // Value/dividend stock, moderate risk
  },
  {
    isin: 'IE00B3F81R35', ticker: 'CORP', name: 'iShares Core € Corp Bond ETF',
    type: 'ETF', class: 'bond',
    constellation: [0.2, -2.6, 0.5],
    topography: [2.0, -0.4, -1.8],
    orbits: [5.1 * Math.cos(1.8), 0, 5.1 * Math.sin(1.8)],
    matrix: [-2.8, -0.2, 2.0], // Lowest risk, fixed income hedge
  },
];

const token = (name, fallback) => {
  if (typeof window === 'undefined') return fallback;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
};

// ── Node 3D representation with smooth GSAP movement ────────────────
function AssetNode({
  item,
  holding,
  colors,
  mode,
  isSelected,
  isFiltered,
  onSelect,
  onHover,
  pulseTick,
}) {
  const meshRef = useRef();
  const ringRef = useRef();
  const haloRef = useRef();
  const beaconRef = useRef();
  const currentPos = useRef(new THREE.Vector3(...(item[mode] || item.constellation)));

  const isGain = safe(holding?.gainPct) >= 0;
  const nodeColor = isSelected
    ? colors.signal
    : isGain
    ? colors.up
    : colors.down;

  // Smoothly glide the 3D position to the new mode target
  useEffect(() => {
    const target = item[mode] || item.constellation;
    gsap.to(currentPos.current, {
      x: target[0],
      y: target[1],
      z: target[2],
      duration: REDUCED_MOTION ? 0 : 0.85,
      ease: 'power3.out',
    });
  }, [mode, item]);

  // Base scale according to value
  const baseScale = useMemo(() => {
    const val = safe(holding?.value);
    return Math.min(1.4, Math.max(0.65, Math.sqrt(val / 3200)));
  }, [holding]);

  // Handle pulse shockwave
  useEffect(() => {
    if (!meshRef.current || !pulseTick) return;
    gsap.fromTo(
      meshRef.current.scale,
      { x: baseScale * 1.5, y: baseScale * 1.5, z: baseScale * 1.5 },
      { x: baseScale, y: baseScale, z: baseScale, duration: 0.6, ease: 'elastic.out(1, 0.4)' }
    );
  }, [pulseTick, baseScale]);

  useFrame((_, dt) => {
    if (ringRef.current) ringRef.current.rotation.z += dt * 0.8;
    if (haloRef.current) haloRef.current.rotation.y += dt * 0.4;
    if (beaconRef.current && isSelected) beaconRef.current.rotation.y += dt * 1.2;
    if (meshRef.current) {
      meshRef.current.position.copy(currentPos.current);
    }
  });

  return (
    <group
      ref={meshRef}
      scale={isFiltered ? 0.3 : baseScale}
      onClick={e => {
        e.stopPropagation();
        onSelect(item);
      }}
      onPointerOver={e => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
        onHover(item);
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
        onHover(null);
      }}
    >
      {/* Inner faceted crystal */}
      <mesh>
        <octahedronGeometry args={[0.34, 0]} />
        <meshBasicMaterial color={nodeColor} wireframe={!isSelected} />
      </mesh>
      <mesh>
        <octahedronGeometry args={[0.22, 0]} />
        <meshBasicMaterial color={nodeColor} transparent opacity={0.65} />
      </mesh>

      {/* Orbit ring around the node */}
      <mesh ref={ringRef} rotation={[Math.PI / 3, 0, 0]}>
        <ringGeometry args={[0.48, 0.52, 24]} />
        <meshBasicMaterial
          color={isSelected ? colors.signal : colors.line}
          side={THREE.DoubleSide}
          transparent
          opacity={isFiltered ? 0.2 : 0.8}
        />
      </mesh>

      {/* Subtle outer halo */}
      <mesh ref={haloRef}>
        <icosahedronGeometry args={[0.62, 1]} />
        <meshBasicMaterial
          color={nodeColor}
          wireframe
          transparent
          opacity={isSelected ? 0.45 : 0.12}
        />
      </mesh>

      {/* 3D Vertical Beacon when Selected */}
      {isSelected && (
        <group ref={beaconRef}>
          <mesh position={[0, 1.2, 0]}>
            <cylinderGeometry args={[0.02, 0.08, 2.4, 8, 1, true]} />
            <meshBasicMaterial color={colors.signal} transparent opacity={0.35} side={THREE.DoubleSide} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.7, 0.73, 32]} />
            <meshBasicMaterial color={colors.signal} side={THREE.DoubleSide} transparent opacity={0.8} />
          </mesh>
        </group>
      )}
    </group>
  );
}

// ── Filament connections & Data Streams ──────────────────────────────
function ConstellationFilaments({ colors, mode, activeNodes }) {
  const linesRef = useRef();

  useFrame((_, dt) => {
    if (linesRef.current && mode === 'constellation') {
      linesRef.current.rotation.y += dt * 0.02;
    }
  });

  const filaments = useMemo(() => {
    const pts = [];
    activeNodes.forEach(item => {
      const p = item.constellation;
      pts.push(new THREE.Vector3(0, 0, 0), new THREE.Vector3(...p));
    });
    // Inter-asset correlation links
    const nvda = activeNodes.find(n => n.ticker === 'NVDA')?.constellation;
    const aapl = activeNodes.find(n => n.ticker === 'AAPL')?.constellation;
    const msft = activeNodes.find(n => n.ticker === 'MSFT')?.constellation;
    const eunl = activeNodes.find(n => n.ticker === 'EUNL')?.constellation;
    const vwce = activeNodes.find(n => n.ticker === 'VWCE')?.constellation;
    if (nvda && aapl) pts.push(new THREE.Vector3(...nvda), new THREE.Vector3(...aapl));
    if (aapl && msft) pts.push(new THREE.Vector3(...aapl), new THREE.Vector3(...msft));
    if (eunl && vwce) pts.push(new THREE.Vector3(...eunl), new THREE.Vector3(...vwce));

    return new THREE.BufferGeometry().setFromPoints(pts);
  }, [activeNodes]);

  if (mode !== 'constellation') return null;

  return (
    <lineSegments ref={linesRef} geometry={filaments}>
      <lineBasicMaterial color={colors.line} transparent opacity={0.4} />
    </lineSegments>
  );
}

// ── Topography zero-plane & drop pins ──────────────────────────────
function TopographyPlane({ colors, mode, activeNodes }) {
  const lines = useMemo(() => {
    const pts = [];
    activeNodes.forEach(n => {
      const top = n.topography;
      pts.push(new THREE.Vector3(top[0], 0, top[2]), new THREE.Vector3(top[0], top[1], top[2]));
    });
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, [activeNodes]);

  if (mode !== 'topography') return null;

  return (
    <group>
      <gridHelper args={[8, 16, colors.lineHard, colors.line]} position={[0, 0, 0]} />
      <lineSegments geometry={lines}>
        <lineDashedMaterial
          color={colors.ink}
          dashSize={0.15}
          gapSize={0.1}
          transparent
          opacity={0.5}
        />
      </lineSegments>
    </group>
  );
}

// ── Concentric Asset Class Orbit Rings ─────────────────────────────
function ClassOrbitRings({ colors, mode }) {
  if (mode !== 'orbits') return null;

  return (
    <group rotation={[-Math.PI / 2, 0, 0]}>
      {/* Stocks ring */}
      <mesh>
        <ringGeometry args={[2.28, 2.32, 64]} />
        <meshBasicMaterial color={colors.up} transparent opacity={0.35} side={THREE.DoubleSide} />
      </mesh>
      {/* World ETFs ring */}
      <mesh>
        <ringGeometry args={[3.68, 3.72, 64]} />
        <meshBasicMaterial color={colors.signal} transparent opacity={0.35} side={THREE.DoubleSide} />
      </mesh>
      {/* Fixed income ring */}
      <mesh>
        <ringGeometry args={[5.08, 5.12, 64]} />
        <meshBasicMaterial color={colors.lineHard} transparent opacity={0.6} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

// ── 3D Risk/Return Matrix (Efficient Frontier & 3D Axes) ────────────
function MatrixGridAndFrontier({ colors, mode }) {
  const frontierGeo = useMemo(() => {
    // Parabolic Efficient Frontier curve points
    const curvePoints = [];
    for (let t = -3.0; t <= 3.4; t += 0.2) {
      const x = t;
      const y = -0.3 + 0.35 * Math.pow(t + 3.0, 1.25);
      const z = Math.sin(t * 0.5) * 0.8;
      curvePoints.push(new THREE.Vector3(x, y, z));
    }
    return new THREE.BufferGeometry().setFromPoints(curvePoints);
  }, []);

  if (mode !== 'matrix') return null;

  return (
    <group>
      {/* Floor grid for Risk (X) vs Weight (Z) */}
      <gridHelper args={[8, 16, colors.lineHard, colors.line]} position={[0, -0.4, 0]} />

      {/* Curved 3D Efficient Frontier line */}
      <line geometry={frontierGeo}>
        <lineBasicMaterial color={colors.signal} transparent opacity={0.7} />
      </line>

      {/* Axis indicator lines */}
      <lineSegments>
        <bufferGeometry attach="geometry" {...new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(-3.5, -0.4, 0), new THREE.Vector3(3.5, -0.4, 0), // X: Volatilität
          new THREE.Vector3(0, -0.4, 0), new THREE.Vector3(0, 3.8, 0),       // Y: Rendite
          new THREE.Vector3(0, -0.4, -3.5), new THREE.Vector3(0, -0.4, 3.5), // Z: Gewicht
        ])} />
        <lineBasicMaterial color={colors.lineHard} />
      </lineSegments>
    </group>
  );
}

// ── Floating Ambient Starfield Dust ─────────────────────────────────
function AmbientStarfield({ colors }) {
  const points = useMemo(() => {
    const coords = [];
    for (let i = 0; i < 200; i++) {
      coords.push(
        (Math.random() - 0.5) * 16,
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 16
      );
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3));
    return geo;
  }, []);

  const ref = useRef();
  useFrame((_, dt) => {
    if (ref.current && !REDUCED_MOTION) {
      ref.current.rotation.y += dt * 0.008;
    }
  });

  return (
    <points ref={ref} geometry={points}>
      <pointsMaterial color={colors.lineHard} size={1.8} sizeAttenuation={false} transparent opacity={0.5} />
    </points>
  );
}

// ── Central Celex Core ─────────────────────────────────────────────
function CelexCore({ colors, pulseTick }) {
  const coreRef = useRef();
  const waveRef = useRef();

  useEffect(() => {
    if (!waveRef.current || !pulseTick) return;
    gsap.fromTo(
      waveRef.current.scale,
      { x: 0.1, y: 0.1, z: 0.1 },
      { x: 7, y: 7, z: 7, duration: 1.2, ease: 'power2.out' }
    );
    gsap.fromTo(
      waveRef.current.material,
      { opacity: 0.8 },
      { opacity: 0, duration: 1.2, ease: 'power2.out' }
    );
  }, [pulseTick]);

  useFrame((_, dt) => {
    if (coreRef.current) {
      coreRef.current.rotation.x += dt * 0.15;
      coreRef.current.rotation.y += dt * 0.25;
    }
  });

  return (
    <group>
      <group ref={coreRef}>
        <mesh>
          <icosahedronGeometry args={[0.5, 0]} />
          <meshBasicMaterial color={colors.signal} wireframe />
        </mesh>
        <mesh>
          <dodecahedronGeometry args={[0.3, 0]} />
          <meshBasicMaterial color={colors.signal} transparent opacity={0.4} />
        </mesh>
      </group>

      {/* Pulse shockwave ring */}
      <mesh ref={waveRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.9, 1.0, 48]} />
        <meshBasicMaterial color={colors.signal} transparent opacity={0} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

// ── Interactive 3D Camera Rig & Projection Tracker ─────────────────
function UniverseCameraRig({
  mode,
  selectedItem,
  onProjectTags,
  tilt,
}) {
  const { camera, size } = useThree();
  const targetLook = useRef(new THREE.Vector3(0, 0, 0));
  const spherical = useRef({ radius: 7.6, theta: 0.4, phi: 1.2 });
  const isDragging = useRef(false);
  const dragStart = useRef({ x: 0, y: 0, theta: 0, phi: 0 });

  // Update target position based on selected item or mode
  useEffect(() => {
    if (selectedItem) {
      const pos = selectedItem[mode] || selectedItem.constellation;
      gsap.to(targetLook.current, {
        x: pos[0],
        y: pos[1],
        z: pos[2],
        duration: 0.8,
        ease: 'power3.out',
      });
      gsap.to(spherical.current, {
        radius: 4.2,
        duration: 0.8,
        ease: 'power3.out',
      });
    } else {
      const yOffset = mode === 'topography' ? 1.0 : mode === 'matrix' ? 1.2 : 0;
      const rad = mode === 'topography' ? 8.2 : mode === 'matrix' ? 8.8 : 7.6;
      const ph = mode === 'topography' ? 1.05 : mode === 'matrix' ? 1.15 : 1.25;

      gsap.to(targetLook.current, {
        x: 0,
        y: yOffset,
        z: 0,
        duration: 0.9,
        ease: 'power3.out',
      });
      gsap.to(spherical.current, {
        radius: rad,
        phi: ph,
        duration: 0.9,
        ease: 'power3.out',
      });
    }
  }, [selectedItem, mode]);

  // Pointer drag controls
  useEffect(() => {
    const onDown = e => {
      if (e.target.tagName !== 'CANVAS') return;
      isDragging.current = true;
      dragStart.current = {
        x: e.clientX,
        y: e.clientY,
        theta: spherical.current.theta,
        phi: spherical.current.phi,
      };
    };
    const onMove = e => {
      if (!isDragging.current) return;
      const dx = (e.clientX - dragStart.current.x) * 0.006;
      const dy = (e.clientY - dragStart.current.y) * 0.006;
      spherical.current.theta = dragStart.current.theta - dx;
      spherical.current.phi = Math.max(0.15, Math.min(Math.PI - 0.15, dragStart.current.phi - dy));
    };
    const onUp = () => { isDragging.current = false; };
    const onWheel = e => {
      if (e.target.tagName !== 'CANVAS') return;
      spherical.current.radius = Math.max(3.2, Math.min(14, spherical.current.radius + e.deltaY * 0.005));
    };

    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('wheel', onWheel, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('wheel', onWheel);
    };
  }, []);

  useFrame((_, dt) => {
    if (!isDragging.current && !selectedItem && !REDUCED_MOTION) {
      spherical.current.theta += dt * 0.06;
    }

    const r = spherical.current.radius;
    const th = spherical.current.theta + (tilt?.z || 0) * 0.3;
    const ph = spherical.current.phi + (tilt?.x || 0) * 0.3;

    camera.position.x = targetLook.current.x + r * Math.sin(ph) * Math.sin(th);
    camera.position.y = targetLook.current.y + r * Math.cos(ph);
    camera.position.z = targetLook.current.z + r * Math.sin(ph) * Math.cos(th);
    camera.lookAt(targetLook.current);

    // Project 3D node coordinates to 2D screen positions
    const projected = {};
    HOLDINGS_CONFIG.forEach(item => {
      const posArr = item[mode] || item.constellation;
      const vec = new THREE.Vector3(...posArr);
      vec.project(camera);
      const x = ((vec.x + 1) / 2) * size.width;
      const y = ((-vec.y + 1) / 2) * size.height;
      projected[item.isin] = { x, y, visible: vec.z < 1 };
    });
    onProjectTags(projected);
  });

  return null;
}

// ── Main DemoUniverse Component ───────────────────────────────────
export default function DemoUniverse({
  holdings = [],
  metrics = {},
  onNavigate,
}) {
  const t = useLang();
  const fmt = useFmt();
  const rootRef = useRef(null);

  const [mode, setMode] = useState('constellation'); // constellation | topography | orbits | matrix
  const [filter, setFilter] = useState('all'); // all | stocks | etfs
  const [selectedItem, setSelectedItem] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [pulseCount, setPulseCount] = useState(0);
  const [tags2D, setTags2D] = useState({});
  const [activeScenario, setActiveScenario] = useState('baseline'); // baseline | tech | defensive

  // Palette colors extracted from DS tokens
  const colors = useMemo(() => ({
    line: token('--line-soft', '#262524'),
    lineHard: token('--line-hard', '#363533'),
    ink: token('--ink-3', '#8A857E'),
    signal: token('--signal', '#A78BFA'),
    up: token('--up', '#85EDA5'),
    down: token('--down', '#F87171'),
  }), []);

  // Parallax pointer tilt
  const tilt = useRef({ x: 0, z: 0 }).current;
  useEffect(() => {
    if (REDUCED_MOTION) return;
    const toX = gsap.quickTo(tilt, 'x', { duration: 0.7, ease: 'power2.out' });
    const toZ = gsap.quickTo(tilt, 'z', { duration: 0.7, ease: 'power2.out' });
    const onMove = e => {
      toX(((e.clientY / window.innerHeight) - 0.5) * 0.4);
      toZ(((e.clientX / window.innerWidth) - 0.5) * -0.4);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [tilt]);

  // Scenario-adjusted holdings data for interactive "What-If" stress testing
  const simulatedHoldings = useMemo(() => {
    return (holdings || []).map(h => {
      let multiplier = 1.0;
      if (activeScenario === 'tech') {
        if (h.type === 'Aktie') multiplier = 1.20; // +20% on stocks
        else if (h.isin === 'IE00B3F81R35') multiplier = 0.98; // Bonds slightly lag
      } else if (activeScenario === 'defensive') {
        if (h.isin === 'IE00B3F81R35') multiplier = 1.08; // Bonds rally +8%
        else if (h.isin === 'DE0008404005') multiplier = 1.06; // Allianz +6%
        else if (h.type === 'Aktie') multiplier = 0.94; // Tech cools down
      }

      const val = safe(h.value) * multiplier;
      const cost = safe(h.buyCost);
      const gainEur = val - cost;
      const gainPct = cost > 0 ? (gainEur / cost) * 100 : 0;
      return {
        ...h,
        price: safe(h.price) * multiplier,
        value: val,
        gainEur,
        gainPct,
      };
    });
  }, [holdings, activeScenario]);

  // Scenario metrics
  const simulatedMetrics = useMemo(() => {
    let totVal = 0, totCost = 0;
    simulatedHoldings.forEach(h => {
      totVal += safe(h.value);
      totCost += safe(h.buyCost);
    });
    const totalGainEur = totVal - totCost;
    const totalGainPct = totCost > 0 ? (totalGainEur / totCost) * 100 : 0;
    return {
      ...metrics,
      totalValue: totVal,
      totalGainEur,
      totalGainPct,
    };
  }, [simulatedHoldings, metrics]);

  // Merge config with simulated holding metrics
  const holdingsMap = useMemo(() => {
    const map = {};
    simulatedHoldings.forEach(h => { if (h.isin) map[h.isin] = h; });
    return map;
  }, [simulatedHoldings]);

  // Selected holding object
  const activeHolding = selectedItem ? holdingsMap[selectedItem.isin] : null;

  // Filtered nodes
  const activeNodes = useMemo(() => {
    return HOLDINGS_CONFIG.filter(c => {
      if (filter === 'stocks') return c.class === 'stock';
      if (filter === 'etfs') return c.class === 'etf' || c.class === 'bond';
      return true;
    });
  }, [filter]);

  // Market pulse wave simulation
  const triggerMarketPulse = useCallback(() => {
    setPulseCount(c => c + 1);
  }, []);

  // Quick focus shortcuts
  const focusTopPerformer = useCallback(() => {
    const nvda = HOLDINGS_CONFIG.find(c => c.ticker === 'NVDA');
    if (nvda) setSelectedItem(nvda);
  }, []);

  const focusLargestPosition = useCallback(() => {
    const msci = HOLDINGS_CONFIG.find(c => c.ticker === 'EUNL');
    if (msci) setSelectedItem(msci);
  }, []);

  const resetCamera = useCallback(() => {
    setSelectedItem(null);
  }, []);

  return (
    <div
      ref={rootRef}
      className={`cx-demo-universe${isFullscreen ? ' is-fullscreen' : ''}`}
      aria-label="3D Interactive Portfolio Universe"
    >
      {/* 3D Canvas */}
      <div className="cx-demo-universe__canvas-wrap">
        <Canvas
          camera={{ position: [0, 2, 7.6], fov: 45 }}
          dpr={[1, 2]}
          frameloop={REDUCED_MOTION ? 'demand' : 'always'}
          gl={{ antialias: true, alpha: true }}
          fallback={null}
        >
          <AmbientStarfield colors={colors} />
          <CelexCore colors={colors} pulseTick={pulseCount} />
          <ConstellationFilaments colors={colors} mode={mode} activeNodes={activeNodes} />
          <TopographyPlane colors={colors} mode={mode} activeNodes={activeNodes} />
          <ClassOrbitRings colors={colors} mode={mode} />
          <MatrixGridAndFrontier colors={colors} mode={mode} />

          {HOLDINGS_CONFIG.map(item => {
            const h = holdingsMap[item.isin];
            const isFiltered = filter !== 'all' && (
              (filter === 'stocks' && item.class !== 'stock') ||
              (filter === 'etfs' && item.class !== 'etf' && item.class !== 'bond')
            );
            return (
              <AssetNode
                key={item.isin}
                item={item}
                holding={h}
                colors={colors}
                mode={mode}
                isSelected={selectedItem?.isin === item.isin}
                isFiltered={isFiltered}
                onSelect={setSelectedItem}
                onHover={() => {}}
                pulseTick={pulseCount}
              />
            );
          })}

          <UniverseCameraRig
            mode={mode}
            selectedItem={selectedItem}
            onProjectTags={setTags2D}
            tilt={tilt}
          />
        </Canvas>
      </div>

      {/* Floating 3D-projected spatial tags */}
      <div className="cx-demo-universe__tags" aria-hidden="true">
        {HOLDINGS_CONFIG.map(item => {
          const pt = tags2D[item.isin];
          if (!pt || !pt.visible) return null;
          const h = holdingsMap[item.isin];
          const isSelected = selectedItem?.isin === item.isin;
          const isGain = safe(h?.gainPct) >= 0;

          return (
            <div
              key={item.isin}
              className={`cx-demo-universe__tag${isSelected ? ' is-selected' : ''}`}
              style={{ left: `${pt.x}px`, top: `${pt.y}px` }}
              onClick={() => setSelectedItem(item)}
            >
              <span className="cx-demo-universe__tag-ticker">{item.ticker}</span>
              <span className={`cx-demo-universe__tag-perf ${isGain ? 'u-up' : 'u-down'}`}>
                {signedPct(h?.gainPct || 0)}
              </span>
            </div>
          );
        })}
      </div>

      {/* HUD Overlays */}
      <div className="cx-demo-universe__hud">
        {/* Top HUD Bar */}
        <div className="cx-demo-universe__hud-top">
          <div className="cx-demo-universe__eyebrow-group">
            <span className="cx-demo-universe__live-badge">
              <span className="cx-demo-universe__live-dot" />
              <span>3D Orbit · {HOLDINGS_CONFIG.length} Assets</span>
            </span>
            <span className="u-ink-3">|</span>
            <span className="num u-ink-1" data-private>{fmt(safe(simulatedMetrics?.totalValue))}</span>
            <span className={`num ${dirClass(simulatedMetrics?.totalGainPct)}`}>
              {signedPct(simulatedMetrics?.totalGainPct || 0)}
            </span>
            {activeScenario !== 'baseline' && (
              <span className="cx-badge cx-badge--warn" style={{ fontSize: '10px' }}>
                Simuliert
              </span>
            )}
          </div>

          <div className="cx-demo-universe__top-actions">
            {/* View Mode Switcher with 4 modes */}
            <div className="cx-demo-universe__modes" role="tablist">
              <button
                className={`cx-demo-universe__mode-btn${mode === 'constellation' ? ' is-active' : ''}`}
                onClick={() => { setMode('constellation'); setSelectedItem(null); }}
              >
                <Compass size={12} strokeWidth={2} />
                <span>{t('demo_mode_constellation')}</span>
              </button>
              <button
                className={`cx-demo-universe__mode-btn${mode === 'topography' ? ' is-active' : ''}`}
                onClick={() => { setMode('topography'); setSelectedItem(null); }}
              >
                <TrendingUp size={12} strokeWidth={2} />
                <span>{t('demo_mode_topography')}</span>
              </button>
              <button
                className={`cx-demo-universe__mode-btn${mode === 'orbits' ? ' is-active' : ''}`}
                onClick={() => { setMode('orbits'); setSelectedItem(null); }}
              >
                <Layers size={12} strokeWidth={2} />
                <span>{t('demo_mode_orbits')}</span>
              </button>
              <button
                className={`cx-demo-universe__mode-btn${mode === 'matrix' ? ' is-active' : ''}`}
                onClick={() => { setMode('matrix'); setSelectedItem(null); }}
              >
                <Grid3X3 size={12} strokeWidth={2} />
                <span>{t('demo_mode_matrix')}</span>
              </button>
            </div>

            {/* Fullscreen Button */}
            <button
              className="cx-btn cx-btn--ghost cx-btn--sm"
              onClick={() => setIsFullscreen(!isFullscreen)}
              title={isFullscreen ? 'Vollbild beenden' : 'Vollbild'}
            >
              {isFullscreen ? <Minimize2 size={13} strokeWidth={2} /> : <Maximize2 size={13} strokeWidth={2} />}
            </button>
          </div>
        </div>

        {/* Selected Holding Inspector HUD Card */}
        {selectedItem && activeHolding && (
          <div className="cx-demo-universe__inspector">
            <div className="cx-demo-universe__inspector-header">
              <div>
                <h3 className="cx-demo-universe__inspector-title">{activeHolding.name}</h3>
                <div className="cx-demo-universe__inspector-meta">
                  <span>{selectedItem.ticker}</span> · <span>{activeHolding.isin}</span>
                </div>
              </div>
              <button
                className="cx-demo-universe__inspector-close"
                onClick={() => setSelectedItem(null)}
                aria-label="Schließen"
              >
                <X size={14} strokeWidth={2} />
              </button>
            </div>

            <div className="cx-demo-universe__inspector-grid">
              <div className="cx-demo-universe__inspector-stat">
                <span className="cx-demo-universe__inspector-lbl">{t('col_value') || 'Wert'}</span>
                <span className="cx-demo-universe__inspector-val num" data-private>{fmt(safe(activeHolding.value))}</span>
              </div>
              <div className="cx-demo-universe__inspector-stat">
                <span className="cx-demo-universe__inspector-lbl">{t('total_return') || 'Rendite'}</span>
                <span className={`cx-demo-universe__inspector-val num ${dirClass(activeHolding.gainPct)}`}>
                  {signedPct(activeHolding.gainPct)}
                </span>
              </div>
              <div className="cx-demo-universe__inspector-stat">
                <span className="cx-demo-universe__inspector-lbl">{t('col_buy_price') || 'Kaufkurs'}</span>
                <span className="cx-demo-universe__inspector-val num" data-private>{fmt(safe(activeHolding.buyPrice))}</span>
              </div>
              <div className="cx-demo-universe__inspector-stat">
                <span className="cx-demo-universe__inspector-lbl">{t('col_price') || 'Aktuell'}</span>
                <span className="cx-demo-universe__inspector-val num" data-private>{fmt(safe(activeHolding.price))}</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <span className="cx-badge cx-badge--neutral">
                {t('weight') || 'Gewicht'}: {weightOf(activeHolding, simulatedMetrics?.totalValue).toFixed(1)}%
              </span>
              <button
                className="cx-btn cx-btn--sm cx-btn--secondary"
                onClick={() => onNavigate && onNavigate('positions')}
              >
                <span>{t('nav_positions') || 'Terminal'}</span>
                <ArrowRight size={11} strokeWidth={2} />
              </button>
            </div>
          </div>
        )}

        {/* Bottom Controls Bar */}
        <div className="cx-demo-universe__hud-bottom">
          {/* Interactive What-If Scenarios Toolbar */}
          <div className="cx-demo-universe__scenarios">
            <span className="cx-demo-universe__inspector-lbl" style={{ marginRight: '4px' }}>Stresstest:</span>
            <button
              className={`cx-demo-universe__scenario-btn${activeScenario === 'baseline' ? ' is-active' : ''}`}
              onClick={() => setActiveScenario('baseline')}
            >
              {t('demo_scenario_baseline')}
            </button>
            <button
              className={`cx-demo-universe__scenario-btn${activeScenario === 'tech' ? ' is-active' : ''}`}
              onClick={() => setActiveScenario('tech')}
            >
              <TrendingUp size={11} strokeWidth={2} style={{ color: 'var(--up)' }} />
              {t('demo_scenario_tech')}
            </button>
            <button
              className={`cx-demo-universe__scenario-btn${activeScenario === 'defensive' ? ' is-active' : ''}`}
              onClick={() => setActiveScenario('defensive')}
            >
              <TrendingDown size={11} strokeWidth={2} style={{ color: 'var(--signal)' }} />
              {t('demo_scenario_defensive')}
            </button>
          </div>

          <div className="cx-demo-universe__bottom-bar">
            {/* Filter Chips */}
            <div className="cx-demo-universe__filters">
              <button
                className={`cx-demo-universe__filter-btn${filter === 'all' ? ' is-active' : ''}`}
                onClick={() => setFilter('all')}
              >
                {t('demo_filter_all')}
              </button>
              <button
                className={`cx-demo-universe__filter-btn${filter === 'stocks' ? ' is-active' : ''}`}
                onClick={() => setFilter('stocks')}
              >
                {t('demo_filter_stocks')}
              </button>
              <button
                className={`cx-demo-universe__filter-btn${filter === 'etfs' ? ' is-active' : ''}`}
                onClick={() => setFilter('etfs')}
              >
                {t('demo_filter_etfs')}
              </button>
            </div>

            {/* Quick Actions */}
            <div className="cx-demo-universe__actions">
              <button
                className="cx-btn cx-btn--ghost cx-btn--sm"
                onClick={triggerMarketPulse}
                title="Simuliert eine Kurs-Impulswelle im Universum"
              >
                <Zap size={12} strokeWidth={2} />
                <span>{t('demo_pulse_btn')}</span>
              </button>
              <button
                className="cx-btn cx-btn--ghost cx-btn--sm"
                onClick={focusTopPerformer}
              >
                <Sparkles size={12} strokeWidth={2} />
                <span>NVDA (+214 %)</span>
              </button>
              <button
                className="cx-btn cx-btn--ghost cx-btn--sm"
                onClick={focusLargestPosition}
              >
                <span>MSCI World</span>
              </button>
              <button
                className="cx-btn cx-btn--ghost cx-btn--sm"
                onClick={resetCamera}
                title="Kamera zurücksetzen"
              >
                <RotateCcw size={12} strokeWidth={2} />
              </button>
            </div>
          </div>

          <div className="cx-demo-universe__hint">
            <span>
              {mode === 'constellation' && '✦ 3D Kosmos: Drag zum Rotieren, Scroll zum Zoomen, Klick auf ein Asset zur Analyse.'}
              {mode === 'topography' && '✦ 3D Topografie: Y-Höhe = Rendite. NVIDIA ragt auf +214 % empor, Anleihen unter Null.'}
              {mode === 'orbits' && '✦ 3D Orbits: Konzentrische Ringe nach Anlageklasse (Aktien innen, ETFs mitte, Anleihen außen).'}
              {mode === 'matrix' && '✦ 3D Matrix: Risiko (X-Achse), Rendite (Y-Achse), Gewichtung (Z-Achse) & Effizienzgrenze.'}
            </span>
            {mode === 'matrix' && (
              <span className="cx-demo-universe__axis-pill">
                X: Beta · Y: Rendite · Z: Gewicht
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
