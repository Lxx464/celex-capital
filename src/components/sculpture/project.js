/**
 * The 3D camera, without three.js: the same spherical pose, look-at, vertical
 * field of view and view offset that `CameraRig` gives the WebGL camera, as
 * plain maths. The SVG version projects its boxes through this, so before
 * and after the 3D scene takes over the pillars stand on the same pixels and
 * only the lighting changes.
 */
export const POSE_KEYS = ['azimuth', 'polar', 'radius', 'tx', 'ty', 'tz', 'shiftX', 'shiftY'];

/** Eye position for a pose (matches CameraRig). */
export function eyeOf(pose) {
  const s = Math.sin(pose.polar);
  return {
    x: pose.tx + pose.radius * s * Math.sin(pose.azimuth),
    y: pose.ty + pose.radius * Math.cos(pose.polar),
    z: pose.tz + pose.radius * s * Math.cos(pose.azimuth),
  };
}

/**
 * Returns project(x, y, z) → [screenX, screenY, depth] in CSS pixels of a
 * width × height view, plus the eye. `fov` is vertical, in degrees, like
 * THREE.PerspectiveCamera. shiftX / shiftY move the image right / down by
 * that share of the view, as setViewOffset(-shiftX·w, -shiftY·h) does.
 */
export function makeView(pose, fov, width, height) {
  const eye = eyeOf(pose);
  let fx = pose.tx - eye.x, fy = pose.ty - eye.y, fz = pose.tz - eye.z;
  const fl = Math.hypot(fx, fy, fz) || 1;
  fx /= fl; fy /= fl; fz /= fl;
  // right = forward × up(0,1,0); up' = right × forward
  let rx = -fz, rz = fx;
  const rl = Math.hypot(rx, rz) || 1;
  rx /= rl; rz /= rl;
  const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;
  const focal = (height / 2) / Math.tan((fov * Math.PI) / 360);
  const cx = width / 2 + pose.shiftX * width, cy = height / 2 + pose.shiftY * height;
  const project = (x, y, z) => {
    const dx = x - eye.x, dy = y - eye.y, dz = z - eye.z;
    const depth = Math.max(dx * fx + dy * fy + dz * fz, 1e-3);
    const sx = (dx * rx + dz * rz) / depth;
    const sy = (dx * ux + dy * uy + dz * uz) / depth;
    return [cx + sx * focal, cy - sy * focal, depth];
  };
  return { eye, project };
}
