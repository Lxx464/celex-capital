/**
 * Decides how much 3D a device gets. `none` means the static SVG version:
 * no WebGL, Save-Data, or a very weak device. The tier only scales cost
 * (pixel ratio, dust, shadow resolution); the information is the same.
 */
export function webglAvailable() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function renderTier({ webgl = webglAvailable(), nav = globalThis.navigator, width = globalThis.innerWidth } = {}) {
  if (!webgl) return 'none';
  if (nav?.connection?.saveData) return 'none';
  const cores = nav?.hardwareConcurrency || 4;
  const memory = nav?.deviceMemory || 4;
  if (cores <= 2 || memory <= 2) return 'low';
  if (width < 768 || cores <= 4 || memory <= 4) return 'mid';
  return 'high';
}

export const TIER_SETTINGS = {
  low: { dpr: [1, 1.25], dust: 0, shadowSize: 512 },
  mid: { dpr: [1, 1.5], dust: 700, shadowSize: 1024 },
  high: { dpr: [1, 1.75], dust: 1600, shadowSize: 1024 },
};
