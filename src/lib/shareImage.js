import { safe } from './utils.js';
import { classifyAsset } from './assetClass.js';

/**
 * "Share as image": the portfolio mix as a picture, drawn on a canvas in the
 * browser. Only percentages go in: no amounts, no prices, no portfolio
 * names. Nothing is uploaded; the PNG is made and saved on the device.
 *
 * The data step is pure (testable in Node), the drawing step needs a 2D
 * canvas context.
 */

export const SHARE_W = 1080;
export const SHARE_H = 1350;
export const TOP_N = 5;

const CLASS_ORDER = ['asset_etf', 'asset_stock', 'asset_crypto'];

/**
 * Rounds shares to one decimal so that they add up to exactly 100.0
 * (largest remainder). Input: non-negative numbers. Output: numbers in %.
 */
export function roundedPercents(values) {
  const total = values.reduce((s, v) => s + Math.max(0, safe(v)), 0);
  if (!(total > 0)) return values.map(() => 0);
  const raw = values.map(v => (Math.max(0, safe(v)) / total) * 1000);
  const floors = raw.map(Math.floor);
  let left = 1000 - floors.reduce((s, v) => s + v, 0);
  const order = raw
    .map((v, i) => ({ i, rest: v - floors[i] }))
    .sort((a, b) => b.rest - a.rest || a.i - b.i);
  for (let k = 0; k < order.length && left > 0; k++, left--) floors[order[k].i] += 1;
  return floors.map(v => v / 10);
}

/**
 * Percent-only view of the holdings: asset classes and the largest
 * positions. Holdings without a positive value are left out.
 */
export function buildShareData(holdings, { topN = TOP_N } = {}) {
  const list = (holdings || []).filter(h => safe(h?.value) > 0);
  const byClass = new Map();
  for (const h of list) {
    const key = classifyAsset(h);
    byClass.set(key, (byClass.get(key) || 0) + safe(h.value));
  }
  const classKeys = CLASS_ORDER.filter(k => byClass.has(k))
    .sort((a, b) => byClass.get(b) - byClass.get(a));
  const classPct = roundedPercents(classKeys.map(k => byClass.get(k)));
  const classes = classKeys.map((key, i) => ({ key, pct: classPct[i] }));

  const sorted = list.slice().sort((a, b) => safe(b.value) - safe(a.value));
  const top = sorted.slice(0, topN);
  const restValue = sorted.slice(topN).reduce((s, h) => s + safe(h.value), 0);
  const posPct = roundedPercents([...top.map(h => h.value), restValue]);
  const positions = top.map((h, i) => ({ name: String(h.name || h.isin || '—'), pct: posPct[i] }));
  const restPct = restValue > 0 ? posPct[top.length] : 0;

  return { count: list.length, classes, positions, restPct, restCount: Math.max(0, list.length - top.length) };
}

/** "12,5 %" / "12.5%" style number for the image. */
export function formatPct(pct, lang = 'de') {
  const locale = lang === 'de' ? 'de-DE' : lang === 'zh' ? 'zh-CN' : 'en-US';
  const n = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(pct);
  return lang === 'de' ? `${n} %` : `${n}%`;
}

export function shareFileName(date = new Date()) {
  return `celex-aufteilung-${date.toISOString().slice(0, 10)}.png`;
}

/* ── Drawing ─────────────────────────────────────────────────────────── */

const C = {
  bg: '#101010',
  ink: '#F8F7F2',
  stone: '#A9A49C',
  dim: '#6E6A63',
  line: '#262524',
  track: '#1A1A18',
  bronze: '#B98C5A',
  logo: '#E1FF24',
};
/** Warm monochrome ramp for the segments, light to dark. */
export const SEGMENT_COLORS = ['#F8F7F2', '#A9A49C', '#6E6A63', '#45423E'];

const SANS = '"Inter", "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';
const MONO = '"Martian Mono", ui-monospace, monospace';

/** Makes sure the brand fonts are ready before drawing (canvas does not wait). */
export async function loadShareFonts(doc = typeof document !== 'undefined' ? document : null) {
  if (!doc?.fonts?.load) return;
  try {
    await Promise.all([
      doc.fonts.load(`700 40px ${SANS}`),
      doc.fonts.load(`500 24px ${SANS}`),
      doc.fonts.load(`400 24px ${MONO}`),
    ]);
  } catch { /* fall back to system fonts */ }
}

function fit(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  let s = text;
  while (s.length > 1 && ctx.measureText(`${s}…`).width > maxW) s = s.slice(0, -1);
  return `${s.trimEnd()}…`;
}

/** Largest font size (down to `min`) at which the text fits; sets the font. */
function fitSize(ctx, text, maxW, size, min, weight = 700) {
  let px = size;
  ctx.font = `${weight} ${px}px ${SANS}`;
  while (px > min && ctx.measureText(text).width > maxW) {
    px -= 2;
    ctx.font = `${weight} ${px}px ${SANS}`;
  }
  return px;
}

/** Celex v1.0 signet: nine circles in an X, in its untiled variant. */
function drawMark(ctx, x, y, size, color) {
  const u = size / 100;
  const cells = [[10, 10], [10, 90], [30, 30], [30, 70], [50, 50], [70, 30], [70, 70], [90, 10], [90, 90]];
  ctx.fillStyle = color;
  for (const [cx, cy] of cells) {
    ctx.beginPath();
    ctx.arc(x + cx * u, y + cy * u, 10 * u, 0, Math.PI * 2);
    ctx.fill();
  }
}

function tracked(ctx, text, x, y, spacing) {
  // letterSpacing is not in every canvas yet; draw letter by letter.
  let cx = x;
  for (const ch of text) {
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + spacing;
  }
  return cx - spacing;
}

/**
 * Draws the share image at SHARE_W × SHARE_H (logical px).
 * labels: { title, classesHead, positionsHead, rest, demo, footnote, date, classNames: {key: text}, positionsCount }
 */
export function drawShareImage(ctx, data, labels, { lang = 'de', showPositions = true, isDemo = false } = {}) {
  const W = SHARE_W, H = SHARE_H, P = 96, inner = W - 2 * P;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);

  // Header: mark + wordmark, date on the right
  drawMark(ctx, P, 92, 46, C.logo);
  ctx.fillStyle = C.ink;
  ctx.font = `500 26px ${MONO}`;
  tracked(ctx, 'CELEX', P + 64, 126, 6);
  ctx.fillStyle = C.stone;
  ctx.font = `400 22px ${MONO}`;
  ctx.textAlign = 'right';
  ctx.fillText(labels.date || '', W - P, 126);
  ctx.textAlign = 'left';

  let y = 176;
  if (isDemo) {
    ctx.font = `500 20px ${MONO}`;
    const txt = (labels.demo || '').toUpperCase();
    const w = ctx.measureText(txt).width + 36;
    ctx.strokeStyle = C.bronze;
    ctx.lineWidth = 2;
    ctx.strokeRect(P + 1, y + 1, w, 44);
    ctx.fillStyle = C.bronze;
    ctx.fillText(txt, P + 19, y + 30);
  }

  // Title
  y = 330;
  ctx.fillStyle = C.ink;
  fitSize(ctx, labels.title || '', inner, 96, 56);
  ctx.fillText(fit(ctx, labels.title || '', inner), P, y);
  ctx.fillStyle = C.stone;
  ctx.font = `400 26px ${SANS}`;
  ctx.fillText(fit(ctx, labels.positionsCount || '', inner), P, y + 56);

  // Asset classes: one stacked bar + legend
  y = 470;
  ctx.fillStyle = C.stone;
  ctx.font = `400 20px ${MONO}`;
  tracked(ctx, (labels.classesHead || '').toUpperCase(), P, y, 3);
  y += 30;
  const barH = 36;
  ctx.fillStyle = C.track;
  ctx.fillRect(P, y, inner, barH);
  let bx = P;
  data.classes.forEach((c, i) => {
    const w = i === data.classes.length - 1 ? P + inner - bx : (c.pct / 100) * inner;
    ctx.fillStyle = SEGMENT_COLORS[i % SEGMENT_COLORS.length];
    ctx.fillRect(bx, y, Math.max(0, w - (i < data.classes.length - 1 ? 3 : 0)), barH);
    bx += w;
  });
  y += barH + 56;
  data.classes.forEach((c, i) => {
    ctx.fillStyle = SEGMENT_COLORS[i % SEGMENT_COLORS.length];
    ctx.fillRect(P, y - 20, 20, 20);
    ctx.fillStyle = C.ink;
    ctx.font = `500 32px ${SANS}`;
    ctx.fillText(labels.classNames?.[c.key] || c.key, P + 40, y);
    ctx.font = `400 30px ${MONO}`;
    ctx.textAlign = 'right';
    ctx.fillText(formatPct(c.pct, lang), W - P, y);
    ctx.textAlign = 'left';
    y += 54;
  });

  // Largest positions
  if (showPositions && data.positions.length) {
    y += 34;
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(P, y); ctx.lineTo(W - P, y); ctx.stroke();
    y += 66;
    ctx.fillStyle = C.stone;
    ctx.font = `400 20px ${MONO}`;
    tracked(ctx, (labels.positionsHead || '').toUpperCase(), P, y, 3);
    y += 58;
    const maxPct = Math.max(...data.positions.map(p => p.pct), data.restPct, 1);
    const rows = data.positions.map(p => ({ ...p, rest: false }));
    if (data.restPct > 0) rows.push({ name: labels.rest || '', pct: data.restPct, rest: true });
    const nameW = inner - 190;
    // Three asset classes push the list down: tighten the rows so that the
    // last bar still ends clear of the footer rule.
    const lastBar = H - 130 - 28 - 20;
    const step = Math.min(64, rows.length > 1 ? (lastBar - y) / (rows.length - 1) : 64);
    for (const r of rows) {
      ctx.fillStyle = r.rest ? C.stone : C.ink;
      ctx.font = `400 28px ${SANS}`;
      ctx.fillText(fit(ctx, r.name, nameW), P, y);
      ctx.fillStyle = r.rest ? C.stone : C.ink;
      ctx.font = `400 26px ${MONO}`;
      ctx.textAlign = 'right';
      ctx.fillText(formatPct(r.pct, lang), W - P, y);
      ctx.textAlign = 'left';
      ctx.fillStyle = C.track;
      ctx.fillRect(P, y + 14, inner, 6);
      ctx.fillStyle = r.rest ? C.dim : C.stone;
      ctx.fillRect(P, y + 14, Math.max(4, (r.pct / maxPct) * inner), 6);
      y += step;
    }
  }

  // Footer
  ctx.strokeStyle = C.line;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(P, H - 130); ctx.lineTo(W - P, H - 130); ctx.stroke();
  ctx.fillStyle = C.stone;
  ctx.font = `400 22px ${SANS}`;
  ctx.fillText(fit(ctx, labels.footnote || '', inner - 330), P, H - 78);
  ctx.fillStyle = C.ink;
  ctx.font = `400 22px ${MONO}`;
  ctx.textAlign = 'right';
  ctx.fillText('celexstrategy.com', W - P, H - 78);
  ctx.textAlign = 'left';
}
