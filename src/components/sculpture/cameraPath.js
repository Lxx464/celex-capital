import { smoothstep } from '../../lib/spring';
import { largestPillar, pillarPosition, arrangementAt } from '../../lib/sculpture';
import { makeView } from './project';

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
 *
 * `frame` (stack only) describes the free band between the text and the
 * tape, measured by SculptureHero: { aspect, still, bands: [[top, bottom]
 * for the intro, [top, bottom] for the captions] } as shares of the stage
 * height. The stacked keys are fitted into it, so on any phone height the
 * pillars stand below the buttons, never behind them.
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

/** Screen extent of all pillars at arrangement t, as shares of the height. */
function extent(pose, sculpture, t, fov, aspect) {
  const { project } = makeView({ ...pose, shiftX: 0, shiftY: 0 }, fov, aspect, 1);
  const half = sculpture.footprint / 2;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of sculpture.pillars) {
    const at = pillarPosition(p, t);
    const top = Math.max(p.height, p.costHeight);
    for (const dx of [-half, half]) for (const dz of [-half, half]) for (const y of [0, top]) {
      const [sx, sy] = project(at.x + dx, y, at.z + dz);
      x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
    }
  }
  return { x0, x1, y0, y1 };
}

/** Radius and shift so the pillars fill `band` (with a margin), centred. */
function fitKey(key, sculpture, t, band, aspect, fov) {
  const pose = { ...key };
  const room = Math.max(band[1] - band[0], 0.05) * 0.88;
  for (let i = 0; i < 3; i++) {
    const e = extent(pose, sculpture, t, fov, aspect);
    const s = Math.min(room / (e.y1 - e.y0), (aspect * 0.92) / (e.x1 - e.x0));
    pose.radius = Math.min(Math.max(pose.radius / s, key.radius * 0.8), key.radius * 2.5);
  }
  const e = extent(pose, sculpture, t, fov, aspect);
  // Centred in the band; if it still does not fit, hang it from the band's
  // top, so the text stays clear and only the bases slip behind the tape.
  const centred = (band[0] + band[1]) / 2 - (e.y0 + e.y1) / 2;
  pose.shiftY = Math.max(centred, band[0] + 0.01 - e.y0);
  pose.shiftX = (aspect / 2 - (e.x0 + e.x1) / 2) / aspect;
  return pose;
}

let memo = null;
function keysFor(sculpture, layout, frame) {
  if (layout !== 'stack' || !frame) return keys(sculpture, layout);
  if (memo && memo.sculpture === sculpture && memo.frame === frame) return memo.ks;
  const ks = keys(sculpture, layout);
  const { aspect, bands, still } = frame;
  const fov = FOV.stack;
  ks[0] = fitKey(ks[0], sculpture, still ? 1 : arrangementAt(ks[0].at), bands[0], aspect, fov);
  ks[1] = fitKey(ks[1], sculpture, arrangementAt(ks[1].at), bands[1], aspect, fov);
  ks[3] = fitKey(ks[3], sculpture, arrangementAt(ks[3].at), bands[1], aspect, fov);
  // Detail stop: keep the push-in, aim it at the middle of the band.
  ks[2] = { ...ks[2], shiftY: (bands[1][0] + bands[1][1]) / 2 - 0.5 };
  memo = { sculpture, frame, ks };
  return ks;
}

export function cameraPose(progress, sculpture, selectedKey, layout = 'side', frame = null) {
  const ks = keysFor(sculpture, layout, frame);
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
