import { test, expect } from '@playwright/test';
import { buildSculpture, largestPillar, pillarPosition, arrangementAt, MAX_HEIGHT } from '../src/lib/sculpture.js';
import { createSpring, stepSpring, springAtRest, damp, smoothstep } from '../src/lib/spring.js';
import { renderTier } from '../src/lib/renderTier.js';
import * as THREE from 'three';
import { makeView } from '../src/components/sculpture/project.js';
import { phaseAt } from '../src/hooks/useScrollProgress.js';
import { cameraPose, FOV } from '../src/components/sculpture/cameraPath.js';
import { DEMO_HOLDINGS } from '../src/data/demoData.js';

test.describe('portfolio sculpture data', () => {
  const s = buildSculpture(DEMO_HOLDINGS);

  test('one pillar per sample position, totals match the demo portfolio', () => {
    expect(s.pillars).toHaveLength(DEMO_HOLDINGS.length);
    const total = DEMO_HOLDINGS.reduce((sum, h) => sum + h.value, 0);
    const invested = DEMO_HOLDINGS.reduce((sum, h) => sum + h.buyCost, 0);
    expect(s.total).toBeCloseTo(total, 6);
    expect(s.invested).toBeCloseTo(invested, 6);
    expect(s.gain).toBeCloseTo(total - invested, 6);
    expect(s.pillars.reduce((sum, p) => sum + p.weight, 0)).toBeCloseTo(100, 6);
  });

  test('heights are proportional to value and cost on one shared scale', () => {
    const max = largestPillar(s);
    expect(max.name).toBe('iShares Core € Corp Bond ETF');
    for (const p of s.pillars) {
      expect(p.height / p.value).toBeCloseTo(s.pillars[0].height / s.pillars[0].value, 9);
      expect(p.costHeight / p.cost).toBeCloseTo(p.height / p.value, 9);
      expect(p.height).toBeLessThanOrEqual(MAX_HEIGHT + 1e-9);
    }
    // The bond ETF lost money: its value is below what was invested.
    const bond = s.pillars.find(p => p.isin === 'IE00B3F81R35');
    expect(bond.gain).toBeCloseTo(-310, 6);
    expect(bond.costHeight).toBeGreaterThan(bond.height);
    // The only cost that exceeds every value sets the scale top.
    expect(Math.max(...s.pillars.map(p => Math.max(p.height, p.costHeight)))).toBeCloseTo(MAX_HEIGHT, 9);
  });

  test('gain percentages match the demo data', () => {
    for (const h of DEMO_HOLDINGS) {
      const p = s.pillars.find(x => x.isin === h.isin);
      expect(p.gainPct).toBeCloseTo(h.gainPct, 1);
    }
  });

  test('rows group asset classes and pillars never overlap', () => {
    expect(s.rows.map(r => r.assetClass)).toEqual(['asset_etf', 'asset_stock']);
    for (const row of s.rows) {
      const xs = row.keys.map(k => s.pillars.find(p => p.key === k).x).sort((a, b) => a - b);
      for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBeGreaterThanOrEqual(s.footprint);
    }
  });

  test('the rank line is sorted by value and regroups into rows without collisions', () => {
    const byRank = [...s.pillars].sort((a, b) => a.rank.x - b.rank.x);
    for (let i = 1; i < byRank.length; i++) expect(byRank[i - 1].value).toBeGreaterThanOrEqual(byRank[i].value);
    for (const p of s.pillars) {
      expect(pillarPosition(p, 0)).toEqual({ x: p.rank.x, z: p.rank.z });
      expect(pillarPosition(p, 1).x).toBeCloseTo(p.group.x, 9);
      expect(pillarPosition(p, 1).z).toBeCloseTo(p.group.z, 9);
    }
    // Footprints are axis-aligned squares: two never overlap while they are
    // a footprint apart on either axis.
    for (let k = 0; k <= 40; k++) {
      const at = s.pillars.map(p => pillarPosition(p, k / 40));
      for (let i = 0; i < at.length; i++) {
        for (let j = i + 1; j < at.length; j++) {
          const apart = Math.max(Math.abs(at[i].x - at[j].x), Math.abs(at[i].z - at[j].z));
          expect(apart).toBeGreaterThanOrEqual(s.footprint - 1e-9);
        }
      }
    }
    // The plinth holds both arrangements.
    for (const p of s.pillars) {
      for (const spot of [p.rank, p.group]) {
        expect(Math.abs(spot.x) + s.footprint / 2).toBeLessThanOrEqual(s.plinth.w / 2);
        expect(Math.abs(spot.z) + s.footprint / 2).toBeLessThanOrEqual(s.plinth.d / 2);
      }
    }
  });

  test('arrangement follows the scroll and is clamped', () => {
    expect(arrangementAt(-1)).toBe(0);
    expect(arrangementAt(0.1)).toBe(0);
    expect(arrangementAt(0.29)).toBeCloseTo(0.5, 9);
    expect(arrangementAt(0.5)).toBe(1);
    expect(arrangementAt(2)).toBe(1);
  });

  test('empty or invalid input yields an empty sculpture', () => {
    expect(buildSculpture([]).pillars).toEqual([]);
    expect(buildSculpture(null).total).toBe(0);
    expect(buildSculpture([{ name: 'x', value: 0 }]).pillars).toEqual([]);
  });
});

test.describe('spring and easing helpers', () => {
  test('a spring settles on its target without exploding on long frames', () => {
    const spring = createSpring(0);
    spring.target = 1;
    let max = 0;
    for (let i = 0; i < 120; i++) max = Math.max(max, stepSpring(spring, 1 / 30));
    expect(springAtRest(spring)).toBe(true);
    expect(max).toBeLessThan(1.3);
    // One huge frame (tab was in the background) is clamped, not integrated whole.
    const s2 = createSpring(0); s2.target = 1;
    stepSpring(s2, 5);
    expect(Number.isFinite(s2.value)).toBe(true);
    expect(s2.value).toBeLessThan(1.3);
  });

  test('the same motion at 30 and 144 fps ends in the same place', () => {
    const a = createSpring(0), b = createSpring(0);
    a.target = b.target = 2;
    for (let t = 0; t < 0.5; t += 1 / 30) stepSpring(a, 1 / 30);
    for (let t = 0; t < 0.5; t += 1 / 144) stepSpring(b, 1 / 144);
    expect(Math.abs(a.value - b.value)).toBeLessThan(0.05);
  });

  test('damp is frame-rate independent and smoothstep is clamped', () => {
    let x = 0, y = 0;
    for (let i = 0; i < 30; i++) x = damp(x, 1, 5, 1 / 30);
    for (let i = 0; i < 120; i++) y = damp(y, 1, 5, 1 / 120);
    expect(Math.abs(x - y)).toBeLessThan(1e-9);
    expect(smoothstep(0, 1, -1)).toBe(0);
    expect(smoothstep(0, 1, 2)).toBe(1);
    expect(smoothstep(0, 1, 0.5)).toBe(0.5);
  });
});

test('render tier falls back to the static version without WebGL or with Save-Data', () => {
  expect(renderTier({ webgl: false, nav: {}, width: 1440 })).toBe('none');
  expect(renderTier({ webgl: true, nav: { connection: { saveData: true } }, width: 1440 })).toBe('none');
  expect(renderTier({ webgl: true, nav: { hardwareConcurrency: 2, deviceMemory: 8 }, width: 1440 })).toBe('low');
  expect(renderTier({ webgl: true, nav: { hardwareConcurrency: 8, deviceMemory: 8 }, width: 390 })).toBe('mid');
  expect(renderTier({ webgl: true, nav: { hardwareConcurrency: 8, deviceMemory: 8 }, width: 1440 })).toBe('high');
});

test('the SVG projection lands on the same pixels as the WebGL camera', () => {
  const s = buildSculpture(DEMO_HOLDINGS);
  for (const [layout, w, h] of [['side', 1440, 832], ['stack', 390, 740]]) {
    for (const p of [0, 0.3, 0.55, 0.8, 1]) {
      const pose = cameraPose(p, s, null, layout);
      // CameraRig, step by step
      const cam = new THREE.PerspectiveCamera(FOV[layout], w / h, 0.1, 90);
      const sinP = Math.sin(pose.polar);
      cam.position.set(pose.tx + pose.radius * sinP * Math.sin(pose.azimuth), pose.ty + pose.radius * Math.cos(pose.polar), pose.tz + pose.radius * sinP * Math.cos(pose.azimuth));
      cam.lookAt(pose.tx, pose.ty, pose.tz);
      cam.setViewOffset(w, h, Math.round(-pose.shiftX * w), Math.round(-pose.shiftY * h), w, h);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      const view = makeView(pose, FOV[layout], w, h);
      for (const pt of [[0, 0, 0], [2.5, 3, -1.2], [-3, 0.4, 1.1]]) {
        const v = new THREE.Vector3(...pt).project(cam);
        const [sx, sy] = view.project(...pt);
        expect(Math.abs(sx - (v.x + 1) / 2 * w)).toBeLessThan(1);
        expect(Math.abs(sy - (1 - v.y) / 2 * h)).toBeLessThan(1);
      }
    }
  }
});

test('stacked camera fits the pillars into the free band under the text', () => {
  const s = buildSculpture(DEMO_HOLDINGS);
  const [w, h] = [360, 636];
  const frame = { aspect: w / h, still: false, bands: [[0.66, 0.93], [0.5, 0.93]] };
  for (const [p, band] of [[0, frame.bands[0]], [0.42, frame.bands[1]]]) {
    const pose = cameraPose(p, s, null, 'stack', frame);
    const view = makeView(pose, FOV.stack, w, h);
    const t = arrangementAt(p);
    for (const pl of s.pillars) {
      const at = pillarPosition(pl, t);
      for (const y of [0, Math.max(pl.height, pl.costHeight)]) {
        const [sx, sy] = view.project(at.x, y, at.z);
        expect(sy).toBeGreaterThan(band[0] * h - 1);
        expect(sy).toBeLessThan(band[1] * h + 1);
        expect(sx).toBeGreaterThan(0);
        expect(sx).toBeLessThan(w);
      }
    }
  }
});

test('phases change only past a small dead band around each threshold', () => {
  const T = [0.18, 0.55, 0.85];
  expect(phaseAt(0, T, 0)).toBe(0);
  expect(phaseAt(0.182, T, 0)).toBe(0);      // just over: stays
  expect(phaseAt(0.19, T, 0)).toBe(1);
  expect(phaseAt(0.178, T, 1)).toBe(1);      // just under: stays
  expect(phaseAt(0.17, T, 1)).toBe(0);
  expect(phaseAt(0.95, T, 0)).toBe(3);       // a jump crosses every phase
  expect(phaseAt(0.05, T, 3)).toBe(0);
});
