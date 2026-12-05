import { smoothstep } from '../../lib/spring';
import { largestPillar } from '../../lib/sculpture';

/**
 * Camera poses along the hero's scroll progress (0 → 1). Spherical around a
 * target: azimuth (around the vertical axis), polar (from straight above),
 * radius. shiftX / shiftY move the sculpture on screen through the camera's
 * view offset (+x right, +y down), so it can sit beside or under the copy.
 *
 *   0.00  overview     three-quarter view, the whole portfolio
 *   0.42  perspective  orbit ~80°: rows, heights and outlines from the side
 *   0.78  detail       push in on the largest position
 *   1.00  hand-over    lift up and back, the product section follows
 *
 * `layout` is 'side' (copy left, sculpture right) or 'stack' (phones and
 * narrow tablets: copy on top, sculpture below).
 */
const lerp = (a, b, t) => a + (b - a) * t;

function keys(sculpture, layout) {
  const stack = layout === 'stack';
  const base = stack ? 17 : 12.8;
  const focus = largestPillar(sculpture);
  const top = focus ? Math.max(focus.height, focus.costHeight) : 2;
  return [
    { at: 0, azimuth: 0.6, polar: 1.1, radius: base, tx: 0, ty: 1.05, tz: 0, shiftX: stack ? 0 : 0.25, shiftY: stack ? 0.3 : 0.03 },
    { at: 0.42, azimuth: -0.82, polar: 1.17, radius: base * 0.86, tx: 0, ty: 1.1, tz: 0, shiftX: stack ? 0 : 0.06, shiftY: stack ? 0.24 : 0.01 },
    { at: 0.78, azimuth: -0.3, polar: 1.04, radius: stack ? 11 : 9.2, tx: focus ? focus.x : 0, ty: top * 0.45, tz: focus ? focus.z : 0, shiftX: stack ? 0 : 0.12, shiftY: stack ? 0.04 : 0.03 },
    { at: 1, azimuth: -0.1, polar: 0.95, radius: base, tx: 0, ty: 0.9, tz: 0, shiftX: stack ? 0 : 0.24, shiftY: stack ? 0.26 : 0.02 },
  ];
}

export function cameraPose(progress, sculpture, selectedKey, layout = 'side') {
  const ks = keys(sculpture, layout);
  const p = Math.min(Math.max(Number(progress) || 0, 0), 1);
  let i = 0;
  while (i < ks.length - 2 && p > ks[i + 1].at) i++;
  const a = ks[i], b = ks[i + 1];
  const t = smoothstep(a.at, b.at, p);
  const pose = {};
  for (const k of ['azimuth', 'polar', 'radius', 'tx', 'ty', 'tz', 'shiftX', 'shiftY']) pose[k] = lerp(a[k], b[k], t);

  // A position chosen by the visitor wins over the scroll path's target.
  const chosen = selectedKey && sculpture.pillars.find(x => x.key === selectedKey);
  if (chosen) {
    pose.tx = chosen.x;
    pose.tz = chosen.z;
    pose.ty = Math.max(chosen.height, chosen.costHeight) * 0.55;
    pose.radius = Math.min(pose.radius, layout === 'stack' ? 11 : 8);
    pose.polar = Math.min(Math.max(pose.polar, 0.98), 1.12);
  }
  return pose;
}
