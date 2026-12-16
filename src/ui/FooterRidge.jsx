import { useMemo } from 'react';

/**
 * Footer line-art: a low ridge of stacked curves that sits *below* the
 * wordmark, never behind it, so type and lines stay apart. Plain SVG
 * (no WebGL chunk): back rows are narrower, higher and fainter, which
 * reads as depth without a 3D scene. Lines draw in once from left to
 * right when the footer first shows (CSS, `is-drawn`); with reduced motion
 * they are simply there. Texture, not data: aria-hidden.
 */
const ROWS = 9;
const POINTS = 120;
const W = 1000;
const H = 120;

function ridgeY(x, r) {
  const env = Math.exp(-(x * x) / 18); // ridge peaks in the middle
  return env * (
    0.55 * Math.sin(x * 0.8 + r * 0.45) +
    0.25 * Math.sin(x * 2.1 + r * 0.9) +
    0.12 * Math.sin(x * 4.7 + r * 1.7)
  ) + 0.08 * Math.sin(x * 0.4);
}

export default function FooterRidge({ className, drawn }) {
  const paths = useMemo(() => Array.from({ length: ROWS }, (_, r) => {
    const depth = r / (ROWS - 1);              // 0 = back, 1 = front
    const span = 0.62 + 0.38 * depth;          // back rows narrower
    const base = 18 + depth * 82;              // and higher up
    const amp = 10 + depth * 14;
    let d = '';
    for (let i = 0; i < POINTS; i++) {
      const u = i / (POINTS - 1);
      const x = -8 + u * 16;
      const px = W / 2 + (u - 0.5) * W * span;
      const py = base - ridgeY(x, r) * amp;
      d += `${i ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`;
    }
    return { d, opacity: r === ROWS - 1 ? 0.8 : 0.12 + 0.4 * depth, delay: (1 - depth) * 0.3 };
  }), []);

  return (
    <svg className={`${className}${drawn ? ' is-drawn' : ''}`} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
      {paths.map((p, i) => (
        <path key={i} d={p.d} pathLength="1" style={{ opacity: p.opacity, animationDelay: `${p.delay}s` }} />
      ))}
    </svg>
  );
}
