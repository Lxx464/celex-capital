/**
 * Guards the chart palette against silent regression.
 *
 * Reads the categorical slots and the page ground straight out of
 * src/styles/02-tokens.css and re-runs the checks the palette was
 * designed against: an OKLCH lightness band, a chroma floor, CVD
 * separation over ALL pairs (donut segments are not ordered), and
 * contrast against the surface.
 *
 *   node scripts/validate-palette.mjs
 *
 * Exits non-zero when a check fails, so it can gate a release.
 */
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/styles/02-tokens.css', import.meta.url), 'utf8');
const token = (name, seen = new Set()) => {
  if (seen.has(name)) throw new Error(`circular token --${name}`);
  const m = css.match(new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6}|var\\(--[\\w-]+\\))`));
  if (!m) throw new Error(`token --${name} not found in 02-tokens.css`);
  if (m[1][0] === '#') return m[1];
  seen.add(name);
  return token(m[1].slice(6, -1), seen);
};

const SURFACE = token('bg-void');
const CATS = Array.from({ length: 5 }, (_, i) => token(`cat-${i + 1}`));
const SIGNALS = { up: token('up'), down: token('down'), flat: token('flat'), warning: token('warning'), signal: token('signal') };
const INKS = { 'ink-1': token('ink-1'), 'ink-2': token('ink-2'), 'ink-3': token('ink-3') };

// ── colour maths ────────────────────────────────────────────────
const srgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
const lin = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const relLum = hex => { const [r, g, b] = srgb(hex).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [hi, lo] = [relLum(a), relLum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };

function oklab(hex) {
  const [r, g, b] = srgb(hex).map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
  ];
}
const chroma = hex => { const [, a, b] = oklab(hex); return Math.hypot(a, b); };
const lightness = hex => oklab(hex)[0];
const deltaE = (x, y) => {
  const [l1, a1, b1] = oklab(x), [l2, a2, b2] = oklab(y);
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2) * 100;
};

// ── checks ──────────────────────────────────────────────────────
const BAND = [0.48, 0.67];   // dark mode
const CHROMA_FLOOR = 0.10;
const DE_FLOOR = 15;         // normal vision, all pairs
const CONTRAST_FLOOR = 3;    // non-text marks
const TEXT_CONTRAST = 4.5;   // WCAG AA body text

let failed = 0;
const report = (ok, name, detail) => {
  if (!ok) failed++;
  console.log(`  [${ok ? 'PASS' : 'FAIL'}] ${name.padEnd(24)} ${detail}`);
};

console.log(`Celex chart palette — surface ${SURFACE}, ${CATS.length} categorical slots\n`);

const outOfBand = CATS.filter(c => lightness(c) < BAND[0] || lightness(c) > BAND[1]);
report(!outOfBand.length, 'Lightness band', outOfBand.length ? outOfBand.join(', ') : `all inside L ${BAND[0]}–${BAND[1]}`);

const lowChroma = CATS.filter(c => chroma(c) < CHROMA_FLOOR);
report(!lowChroma.length, 'Chroma floor', lowChroma.length ? lowChroma.join(', ') : `all >= ${CHROMA_FLOOR}`);

let worst = { d: Infinity, pair: '' };
for (let i = 0; i < CATS.length; i++) {
  for (let j = i + 1; j < CATS.length; j++) {
    const d = deltaE(CATS[i], CATS[j]);
    if (d < worst.d) worst = { d, pair: `${CATS[i]} ↔ ${CATS[j]}` };
  }
}
report(worst.d >= DE_FLOOR, 'Separation (all pairs)', `worst ${worst.pair} ΔE ${worst.d.toFixed(1)}`);

const lowContrast = CATS.filter(c => contrast(c, SURFACE) < CONTRAST_FLOOR);
report(!lowContrast.length, 'Contrast vs surface', lowContrast.length ? lowContrast.join(', ') : `all >= ${CONTRAST_FLOOR}:1`);

// Direction colours must never be mistakable for a category: green and red
// mean gain and loss here, not "series 3". Only the ones that are painted as
// MARKS are compared. `--signal` (focus/selection chrome) and `--flat` (the
// text colour of an exact 0.00) never appear as a mark, so a category may sit
// near them without ambiguity.
const DIRECTIONAL = [SIGNALS.up, SIGNALS.down, SIGNALS.warning];
let worstSig = { d: Infinity, pair: '' };
for (const c of CATS) {
  for (const s of DIRECTIONAL) {
    const d = deltaE(c, s);
    if (d < worstSig.d) worstSig = { d, pair: `${c} ↔ ${s}` };
  }
}
report(worstSig.d >= DE_FLOOR, 'Direction stays reserved', `closest ${worstSig.pair} ΔE ${worstSig.d.toFixed(1)}`);

// ── sequential ramp ─────────────────────────────────────────────
const SUNKEN = token('bg-sunken');
const SEQ = Array.from({ length: 5 }, (_, i) => token(`seq-${i}`));
const monotone = SEQ.every((c, i) => i === 0 || lightness(c) > lightness(SEQ[i - 1]));
report(monotone, 'Ramp is monotone', SEQ.map(c => lightness(c).toFixed(2)).join(' < '));

// seq-0 is the "no data" base; seq-1 is the faintest step that carries a value
// and must stay visible against the surface it is painted on.
const faint = contrast(SEQ[1], SUNKEN);
report(faint >= 2, 'Ramp faintest step', `${SEQ[1]} ${faint.toFixed(2)}:1 on ${SUNKEN}`);

console.log('');
for (const [name, hex] of Object.entries({ ...SIGNALS, ...INKS })) {
  const c = contrast(hex, SURFACE);
  report(c >= TEXT_CONTRAST, `Text AA · ${name}`, `${hex} ${c.toFixed(2)}:1`);
}

console.log(failed ? `\n${failed} check(s) FAILED` : '\nAll checks pass');
process.exit(failed ? 1 : 0);
