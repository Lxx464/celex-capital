import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useInView } from '../hooks/useInView';

function Curve({ values, color }) {
  const geometry = useMemo(() => {
    const low = Math.min(...values);
    const span = Math.max(...values) - low || 1;
    return new THREE.BufferGeometry().setFromPoints(values.map((value, i) => new THREE.Vector3(
      -2.4 + i / (values.length - 1) * 4.8, (value - low) / span * 1.8 - 0.6, 0,
    )));
  }, [values]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <line geometry={geometry}><lineBasicMaterial color={color} /></line>;
}

function Scene({ values, colors, reduced }) {
  const group = useRef(null);
  useFrame(({ pointer }, dt) => {
    if (!group.current || reduced) return;
    group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, pointer.x * 0.3, 5, dt);
    group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, -pointer.y * 0.15, 5, dt);
  });
  return (
    <group ref={group} rotation={[0, -0.12, 0]}>
      <gridHelper args={[6, 12, colors.line, colors.line]} position={[0, -0.65, 0]} />
      <Curve values={values} color={colors.ink} />
      <group position={[0, 0, -0.8]}><Curve values={values} color={colors.line} /></group>
    </group>
  );
}

export default function PortfolioSpace({ values, fallback }) {
  const root = useRef(null);
  const { inView } = useInView(root, '0px');
  const [visible, setVisible] = useState(!document.hidden);
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const colors = useMemo(() => {
    const css = getComputedStyle(document.documentElement);
    return { ink: css.getPropertyValue('--ink-1').trim(), line: css.getPropertyValue('--line-hard').trim() };
  }, []);
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const onMotion = () => setReduced(media.matches);
    const onVisibility = () => setVisible(!document.hidden);
    media.addEventListener('change', onMotion);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      media.removeEventListener('change', onMotion);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);
  return (
    <div className="landing-preview__space" ref={root} aria-hidden="true">
      <Canvas camera={{ position: [0, 2.1, 6.5], fov: 43 }} dpr={[1, 1.5]}
        frameloop={inView && visible && !reduced ? 'always' : 'demand'}
        fallback={<p className="landing-preview__fallback">{fallback}</p>}>
        <Scene values={values} colors={colors} reduced={reduced} />
      </Canvas>
    </div>
  );
}
