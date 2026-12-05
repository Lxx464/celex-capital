import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import '../../lib/threeLog';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createSpring, stepSpring, springAtRest, damp } from '../../lib/spring';
import { TIER_SETTINGS } from '../../lib/renderTier';
import { cameraPose, FOV } from './cameraPath';
import { pillarPosition, arrangementAt } from '../../lib/sculpture';

/* The 3D half of the start-page sculpture. Loaded lazily; the hero around it
   owns all text, the accessible position list and the fallback. Everything
   here reads the shared refs (scroll progress, selection) inside useFrame,
   so scrolling and hovering never re-render React. */

const PLINTH_H = 0.3;
const BEVEL = 0.035;

function token(name, fallback) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

/** Soft contact shadow of one pillar, drawn once on a small canvas: a dense
 *  core under the pillar and a long faint falloff away from the front-left
 *  key light. It travels with the pillar when the arrangement changes. */
function usePillarShadow(pillar, footprint, size) {
  const h = Math.max(pillar.height, pillar.costHeight);
  const f = footprint;
  const area = useMemo(() => {
    const x0 = -f * 0.7, x1 = f * 0.7 + h * 0.2, z0 = -(f * 0.7 + h * 0.24), z1 = f * 0.7;
    return { x0, x1, z0, z1, w: x1 - x0, d: z1 - z0 };
  }, [f, h]);
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = Math.round(size * area.d / area.w);
    const ctx = canvas.getContext('2d');
    // Multiply blending: white leaves the stone untouched, grey darkens it.
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const sx = canvas.width / area.w, sz = canvas.height / area.d;
    const toX = x => (x - area.x0) * sx, toZ = z => (z - area.z0) * sz;
    ctx.filter = `blur(${Math.round(sx * 0.2)}px)`;
    ctx.fillStyle = `rgba(0,0,0,${Math.min(0.55, 0.25 + h * 0.08)})`;
    ctx.fillRect(toX(-f * 0.45), toZ(-f * 0.45 - h * 0.2), (f * 0.9 + h * 0.16) * sx, (f * 0.9 + h * 0.2) * sz);
    ctx.filter = `blur(${Math.max(1, Math.round(sx * 0.05))}px)`;
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(toX(-f * 0.52), toZ(-f * 0.52), f * 1.04 * sx, f * 1.04 * sz);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [area, f, h, size]);
  const plane = useMemo(() => new THREE.PlaneGeometry(area.w, area.d), [area]);
  useEffect(() => () => { texture.dispose(); plane.dispose(); }, [texture, plane]);
  return { texture, plane, cx: (area.x0 + area.x1) / 2, cz: (area.z0 + area.z1) / 2 };
}

function Environment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.7;
    room.dispose();
    pmrem.dispose();
    return () => { scene.environment = null; env.dispose(); };
  }, [gl, scene]);
  return null;
}

function Plinth({ plinth, colors, rich }) {
  const geometry = useMemo(() => new RoundedBoxGeometry(plinth.w, PLINTH_H, plinth.d, 6, 0.06), [plinth.w, plinth.d]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} position={[0, -PLINTH_H / 2, 0]}>
      {rich
        ? <meshPhysicalMaterial color={colors.stone} roughness={0.42} metalness={0} clearcoat={0.55} clearcoatRoughness={0.2} envMapIntensity={0.16} />
        : <meshStandardMaterial color={colors.stone} roughness={0.42} metalness={0} envMapIntensity={0.16} />}
    </mesh>
  );
}

/** The arrangement (0 = rank line, 1 = class rows) follows the scroll with
 *  frame-rate independent damping; every pillar reads the same value. */
function Arrange({ progress, arrange, reduced }) {
  const { invalidate } = useThree();
  useFrame((_, rawDt) => {
    const goal = reduced ? 1 : arrangementAt(progress.current);
    const a = arrange.current;
    a.t = damp(a.t, goal, 6, Math.min(rawDt, 0.1));
    if (Math.abs(a.t - goal) < 1e-4) a.t = goal; else invalidate();
  });
  return null;
}

/** One position: cost core, gain block or loss outline, its contact shadow,
 *  and a spring for the lift on hover and selection. It stands where the
 *  current arrangement puts it. The pillars arrive fully grown: the drawn
 *  version underneath already played the entrance. */
function Pillar({ pillar, footprint, materials, state, reduced, arrange, shadowSize }) {
  const place = useRef(null);
  const group = useRef(null);
  const outline = useRef(null);
  const { invalidate } = useThree();
  const core = Math.min(pillar.height, pillar.costHeight);
  const top = Math.max(pillar.height, pillar.costHeight);
  const shadow = usePillarShadow(pillar, footprint, shadowSize);
  const geos = useMemo(() => {
    const w = footprint;
    const make = h => new RoundedBoxGeometry(w, Math.max(h, 0.02), w, 4, Math.min(BEVEL, h / 2));
    const g = { core: make(core) };
    if (pillar.height > pillar.costHeight) g.gain = make(pillar.height - pillar.costHeight);
    if (pillar.costHeight > pillar.height) g.loss = new THREE.EdgesGeometry(new THREE.BoxGeometry(w * 1.002, pillar.costHeight - pillar.height, w * 1.002));
    g.cap = new THREE.EdgesGeometry(new THREE.BoxGeometry(w * 1.04, 0.002, w * 1.04));
    return g;
  }, [pillar, footprint, core]);
  useEffect(() => () => Object.values(geos).forEach(g => g.dispose()), [geos]);

  const lift = useRef(null);
  if (!lift.current) lift.current = createSpring(0);
  useFrame((_, dt) => {
    if (!group.current || !place.current) return;
    const at = pillarPosition(pillar, arrange.current.t);
    place.current.position.set(at.x, 0, at.z);
    const selected = state.selected === pillar.key;
    const hovered = state.hovered === pillar.key;
    const s = lift.current;
    s.target = selected ? 0.24 : hovered ? 0.09 : 0;
    if (reduced) s.value = s.target; else stepSpring(s, dt);
    group.current.position.y = s.value;
    if (outline.current) outline.current.visible = selected || hovered;
    if (!springAtRest(s)) invalidate();
  });

  const handlers = {
    onPointerOver: e => { e.stopPropagation(); state.onHover(pillar.key); },
    onPointerOut: () => state.onHover(null),
    onClick: e => { e.stopPropagation(); state.onSelect(pillar.key); },
  };
  return (
    <group ref={place}>
      <mesh geometry={shadow.plane} rotation={[-Math.PI / 2, 0, 0]} position={[shadow.cx, 0.002, shadow.cz]} renderOrder={1}>
        <meshBasicMaterial map={shadow.texture} transparent depthWrite={false} blending={THREE.MultiplyBlending} premultipliedAlpha />
      </mesh>
      <group ref={group}>
        <mesh geometry={geos.core} position={[0, core / 2, 0]} material={materials.core} {...handlers} />
        {geos.gain && <mesh geometry={geos.gain} position={[0, pillar.costHeight + (pillar.height - pillar.costHeight) / 2, 0]} material={materials.gain} {...handlers} />}
        {geos.loss && (
          <lineSegments geometry={geos.loss} position={[0, pillar.height + (pillar.costHeight - pillar.height) / 2, 0]} material={materials.loss} />
        )}
        <lineSegments ref={outline} geometry={geos.cap} position={[0, top + 0.003, 0]} material={materials.focus} visible={false} />
      </group>
    </group>
  );
}

/** Slow, sparse dust inside the light. It drifts only while the scene is
 *  drawn anyway (the loop renders on demand), and never under reduced motion. */
function Dust({ count, bounds, color, reduced }) {
  const points = useRef(null);
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (rnd() - 0.5) * bounds.w * 1.6;
      pos[i * 3 + 1] = rnd() * 4.2 + 0.1;
      pos[i * 3 + 2] = (rnd() - 0.5) * bounds.d * 2.2;
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, [count, bounds.w, bounds.d]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame((_, dt) => { if (points.current && !reduced) points.current.rotation.y += Math.min(dt, 0.05) * 0.012; });
  if (!count) return null;
  return (
    <points ref={points} geometry={geometry}>
      <pointsMaterial color={color} size={0.018} sizeAttenuation transparent opacity={0.32} depthWrite={false} />
    </points>
  );
}

/** Camera: scroll keys blended by cameraPath, then damped toward the goal
 *  with 1 − e^(−λ·dt) so any frame rate gives the same smooth path. */
function CameraRig({ sculpture, progress, state, layout, reduced }) {
  const { camera, size, invalidate } = useThree();
  const current = useRef(null);
  const offset = useRef({ x: 0, y: 0 });
  useLayoutEffect(() => {
    const pose = cameraPose(reduced ? 0 : progress.current, sculpture, state.selected, layout, state.frame);
    current.current = pose;
    camera.fov = FOV[layout] || FOV.side;
  }, [camera, sculpture, layout, reduced]);
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    const goal = cameraPose(reduced ? 0 : progress.current, sculpture, state.selected, layout, state.frame);
    const c = current.current;
    const lambda = reduced ? 60 : 5;
    let moving = false;
    for (const k of ['azimuth', 'polar', 'radius', 'tx', 'ty', 'tz', 'shiftX', 'shiftY']) {
      const next = damp(c[k], goal[k], lambda, dt);
      if (Math.abs(next - goal[k]) > 1e-4) moving = true;
      c[k] = next;
    }
    const sinP = Math.sin(c.polar);
    camera.position.set(c.tx + c.radius * sinP * Math.sin(c.azimuth), c.ty + c.radius * Math.cos(c.polar), c.tz + c.radius * sinP * Math.cos(c.azimuth));
    camera.lookAt(c.tx, c.ty, c.tz);
    // Shift the sculpture beside the copy without moving the camera itself.
    const ox = Math.round(-c.shiftX * size.width), oy = Math.round(-c.shiftY * size.height);
    if (ox !== offset.current.x || oy !== offset.current.y || !camera.view) {
      camera.setViewOffset(size.width, size.height, ox, oy, size.width, size.height);
      offset.current = { x: ox, y: oy };
    }
    camera.updateProjectionMatrix();
    if (moving) invalidate();
  });
  return null;
}

/** Reports the first rendered frame, so the static version can fade out. */
function FirstFrame({ onReady }) {
  const done = useRef(false);
  useFrame(() => {
    if (done.current) return;
    done.current = true;
    requestAnimationFrame(() => onReady?.());
  });
  return null;
}

/** Invalidate on every scroll tick when the loop runs on demand. */
function ScrollInvalidate({ subscribe }) {
  const { invalidate } = useThree();
  useEffect(() => subscribe(invalidate), [subscribe, invalidate]);
  return null;
}

function Scene({ sculpture, progress, state, tier, reduced, layout, subscribe, onReady }) {
  const settings = TIER_SETTINGS[tier] || TIER_SETTINGS.mid;
  const colors = useMemo(() => ({
    stone: token('--sculpt-stone', '#121211'),
    core: token('--sculpt-core', '#2B2A28'),
    gain: token('--sculpt-gain', '#CFC7B6'),
    loss: token('--down', '#F87171'),
    focus: token('--accent', '#F1EBDD'),
    dust: token('--ink-2', '#A9A49C'),
    void: token('--bg-void', '#0A0A09'),
  }), []);
  const plinth = sculpture.plinth;
  const arrange = useRef(null);
  if (!arrange.current) arrange.current = { t: reduced ? 1 : arrangementAt(progress.current) };
  // Clear coat only on strong devices: the physical shader costs several
  // times the standard one to compile and to draw.
  const rich = tier === 'high';
  const materials = useMemo(() => {
    const Metal = rich ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
    const coat = (amount, roughness) => (rich ? { clearcoat: amount, clearcoatRoughness: roughness } : {});
    return {
      core: new Metal({ color: colors.core, roughness: 0.46, metalness: 0.82, envMapIntensity: 1.1, ...coat(0.35, 0.4) }),
      gain: new Metal({ color: colors.gain, roughness: 0.34, metalness: 0.62, envMapIntensity: 0.95, ...coat(0.6, 0.22) }),
    loss: new THREE.LineBasicMaterial({ color: colors.loss, transparent: true, opacity: 0.85 }),
      focus: new THREE.LineBasicMaterial({ color: colors.focus }),
    };
  }, [colors, rich]);
  useEffect(() => () => Object.values(materials).forEach(m => m.dispose()), [materials]);

  return (
    <>
      <color attach="background" args={[colors.void]} />
      <fog attach="fog" args={[colors.void, 22, 48]} />
      <Environment />
      <hemisphereLight args={['#f4efe6', '#0a0a09', 0.35]} />
      <directionalLight position={[-4, 7, 5]} intensity={2.1} color="#fff4e4" />
      <directionalLight position={[5, 3.5, -4]} intensity={0.9} color="#d6dde8" />
      <Arrange progress={progress} arrange={arrange} reduced={reduced} />
      <group position={[0, 0, 0]}>
        <Plinth plinth={plinth} colors={colors} rich={rich} />
        {sculpture.pillars.map(p => (
          <Pillar key={p.key} pillar={p} footprint={sculpture.footprint} materials={materials} state={state} reduced={reduced} arrange={arrange} shadowSize={Math.round(settings.shadowSize / 8)} />
        ))}
      </group>
      <Dust count={reduced ? Math.min(settings.dust, 400) : settings.dust} bounds={plinth} color={colors.dust} reduced={reduced} />
      <CameraRig sculpture={sculpture} progress={progress} state={state} layout={layout} reduced={reduced} />
      <ScrollInvalidate subscribe={subscribe} />
      <FirstFrame onReady={onReady} />
    </>
  );
}

export default function PortfolioSculpture({ sculpture, progress, subscribe, state, tier, reduced, layout, active, onReady, onContextLost }) {
  const settings = TIER_SETTINGS[tier] || TIER_SETTINGS.mid;
  // On demand only: frames are drawn while the camera, a spring or the
  // scroll moves, and the GPU rests while the visitor reads.
  const loop = active ? 'demand' : 'never';
  const cleanup = useRef(null);
  useEffect(() => () => cleanup.current?.(), []);
  return (
    <Canvas
      className="sculpture__canvas"
      dpr={settings.dpr}
      frameloop={loop}
      camera={{ fov: FOV.side, near: 0.1, far: 90, position: [6, 4, 8] }}
      gl={{ antialias: true, powerPreference: 'high-performance', alpha: false }}
      onPointerMissed={() => state.onSelect(null)}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
        const lost = event => { event.preventDefault(); onContextLost?.(); };
        gl.domElement.addEventListener('webglcontextlost', lost);
        cleanup.current = () => gl.domElement.removeEventListener('webglcontextlost', lost);
      }}
      aria-hidden="true"
    >
      <Scene sculpture={sculpture} progress={progress} state={state} tier={tier} reduced={reduced} layout={layout} subscribe={subscribe} onReady={onReady} />
    </Canvas>
  );
}
