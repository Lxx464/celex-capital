import { smoothstep } from '../../lib/spring';
import { largestPillar, pillarPosition, arrangementAt } from '../../lib/sculpture';

/**
 * Camera poses along the hero's scroll progress (0 → 1). Spherical around a
 * target: azimuth (around the vertical axis), polar (from straight above),
 * radius. shiftX / shiftY move the sculpture on screen through the camera's
 * view offset (+x right, +y down), so it can sit beside or under the copy.
 *
 *   0.00  overview     near-frontal view of the rank line (largest left)
 *   0.42  allocation   the line has regrouped into asset-class rows; the
 *                      camera rises a little so the back row stays visible
 *   0.78  detail       push in on the largest position
 *   1.00  hand-over    lift up and back, the product section follows
 *
 * A narrow field of view (see FOV) keeps perspective from shrinking the
 * back row: at these distances it is drawn about 7 % smaller, not 15 %.
 *
 * `layout` is 'side' (copy left, sculpture right) or 'stack' (phones and
 * narrow tablets: copy on top, sculpture below).
 */
const lerp = (a, b, t) => a + (b - a) * t;

export const FOV = { side: 24, stack: 30 };

function keys(sculpture, layout) {
  const stack = layout === 'stack';
  const focus = largestPillar(sculpture);
  const top = focus ? Math.max(focus.height, focus.costHeight) : 2;
  return [
    { at: 0, azimuth: stack ? 0.62 : 0.3, polar: 1.2, radius: stack ? 34 : 23.5, tx: 0, ty: 1.2, tz: 0, shiftX: stack ? 0 : 0.21, shiftY: stack ? 0.25 : 0.03 },
    { at: 0.42, azimuth: stack ? 0.55 : 0.5, polar: 1.06, radius: stack ? 27 : 18.5, tx: 0, ty: 1.15, tz: 0, shiftX: stack ? 0 : 0.08, shiftY: stack ? 0.27 : 0.01 },
    { at: 0.78, azimuth: 0.28, polar: 1.0, radius: stack ? 15 : 12.5, tx: focus ? focus.group.x : 0, ty: top * 0.5, tz: focus ? focus.group.z : 0, shiftX: stack ? 0 : 0.12, shiftY: stack ? 0.1 : 0.03 },
    { at: 1, azimuth: 0.12, polar: 1.0, radius: stack ? 25 : 18.5, tx: 0, ty: 0.9, tz: 0, shiftX: stack ? 0 : 0.24, shiftY: stack ? 0.26 : 0.02 },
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
    const at = pillarPosition(chosen, arrangementAt(p));
    pose.tx = at.x;
    pose.tz = at.z;
    pose.ty = Math.max(chosen.height, chosen.costHeight) * 0.55;
    pose.radius = Math.min(pose.radius, layout === 'stack' ? 15 : 11);
    pose.polar = Math.min(Math.max(pose.polar, 0.98), 1.12);
  }
  return pose;
}
