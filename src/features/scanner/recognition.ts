import type { Face } from '@/core/cube';
import { scanOrder } from './scanLogic';

export type RGB = [number, number, number];
export type PreviewQuality = { uniform: number; grid: boolean };

export function hsv(rgb: RGB) {
  const [r, g, b] = rgb.map(x => x / 255);
  const v = Math.max(r, g, b),
    d = v - Math.min(r, g, b),
    s = v ? d / v : 0;
  let h = 0;
  if (d) {
    h = v === r ? (g - b) / d : v === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  return { h, s, v };
}

export const nominal: Record<Face, RGB> = { R: [230, 45, 40], L: [255, 135, 30], U: [240, 215, 40], D: [230, 230, 230], F: [20, 160, 85], B: [30, 100, 215] };

export function colorDistance(a: RGB, b: RGB) {
  const x = hsv(a),
    y = hsv(b),
    dh = Math.min(Math.abs(x.h - y.h), 360 - Math.abs(x.h - y.h)) / 180;
  return Math.abs(x.s - y.s) * 1.15 + dh * Math.min(x.s, y.s) * 3 + Math.abs(x.v - y.v) * 0.15;
}

export function classify(rgb: RGB, scanFace: Face, scanRaw: Partial<Record<Face, RGB[]>>, center: RGB | null = null) {
  const h = hsv(rgb);
  if (h.s < 0.19) return 'D' as Face;
  const ref = (f: Face) => (f === scanFace && center ? center : scanRaw[f]?.[4] || nominal[f]);
  return scanOrder.reduce((best, f) => (colorDistance(rgb, ref(f)) < colorDistance(rgb, ref(best)) ? f : best), 'D' as Face);
}

export function rankColor(rgb: RGB, scanRaw: Partial<Record<Face, RGB[]>>) {
  return scanOrder.map(f => ({ f, d: colorDistance(rgb, scanRaw[f]?.[4] || nominal[f]) })).sort((a, b) => a.d - b.d);
}

export function centerMatches(rgb: RGB, f: Face, scanRaw: Partial<Record<Face, RGB[]>>) {
  const h = hsv(rgb),
    rank = rankColor(rgb, scanRaw);
  if (h.v < 0.2) return false;
  if (f === 'D') return h.s < 0.25 && h.v > 0.35;
  if (h.s < 0.28) return false;
  return rank[0].f === f && rank[0].d < 0.58;
}

export const AUTO_HOLD_MS = 1250,
  AUTO_COOLDOWN_MS = 1000;

export type LiveState = {
  lastLive: string;
  lastRaw: RGB[] | null;
  stableFrames: number;
  stableSince: number;
  waitUntil: number;
};

export function resetLive(now = 0): LiveState {
  return { lastLive: '', lastRaw: null, stableFrames: 0, stableSince: 0, waitUntil: now };
}

export function frameRecognition(raw: RGB[], quality: PreviewQuality | null, now: number, scanFace: Face, scanRaw: Partial<Record<Face, RGB[]>>, live: LiveState) {
  const center = raw[4],
    match = centerMatches(center, scanFace, scanRaw),
    colors = raw.map((rgb, i) => (i === 4 ? (match ? scanFace : rankColor(rgb, scanRaw)[0].f) : classify(rgb, scanFace, scanRaw, match ? center : null)));
  const plausible = raw.every((rgb, i) => {
    const h = hsv(rgb),
      f = colors[i];
    return h.v > 0.17 && (f === 'D' ? h.s < 0.38 && h.v > 0.32 : h.s > 0.23) && colorDistance(rgb, i === 4 && match ? center : f === scanFace && match ? center : scanRaw[f]?.[4] || nominal[f]) < 0.65;
  });
  const valid = !!(match && plausible && quality && quality.uniform >= 8 && quality.grid);
  const key = scanFace + colors.join('');
  const unchanged = live.lastRaw && raw.every((v, i) => v.every((x, j) => Math.abs(x - live.lastRaw![i][j]) < 25));
  const next = { ...live };
  if (!valid || now < next.waitUntil) {
    next.lastLive = '';
    next.lastRaw = null;
    next.stableFrames = 0;
    next.stableSince = 0;
  } else if (key !== next.lastLive || !unchanged) {
    next.lastLive = key;
    next.lastRaw = raw;
    next.stableFrames = 1;
    next.stableSince = now;
  } else {
    next.stableFrames++;
    next.lastRaw = raw;
  }
  const elapsed = next.stableSince ? now - next.stableSince : 0,
    ready = valid && next.stableFrames >= 6 && elapsed >= AUTO_HOLD_MS && now >= next.waitUntil;
  return { colors, match, valid, ready, elapsed, live: next };
}

export function sampleFace(
  source: CanvasImageSource,
  w: number,
  h: number,
  photo: boolean,
  sampleCanvas: HTMLCanvasElement,
  cameraBox: HTMLElement | null,
  _scanFace: Face,
  scanRaw: Partial<Record<Face, RGB[]>>,
): { raw: RGB[]; quality: PreviewQuality } {
  if (!w || !h) throw Error('Chưa có ảnh camera.');
  const c = sampleCanvas;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw Error('Chưa có ảnh camera.');
  const box = photo ? null : cameraBox?.getBoundingClientRect(),
    ratio = photo || !box ? 1 : box.width / box.height;
  const sw = Math.min(w, h * ratio),
    sh = Math.min(h, w / ratio);
  ctx.drawImage(source, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, 300, 300);
  const inset = photo ? 0 : 24,
    span = 300 - 2 * inset;
  const pixels = ctx.getImageData(0, 0, 300, 300).data;
  const pixel = (x: number, y: number): RGB => {
    const p = (Math.max(0, Math.min(299, Math.round(y))) * 300 + Math.max(0, Math.min(299, Math.round(x)))) * 4;
    return [pixels[p], pixels[p + 1], pixels[p + 2]];
  };
  let uniform = 0;
  const raw = Array.from({ length: 9 }, (_, i) => {
    const x = inset + ((i % 3) + 0.5) * (span / 3),
      y = inset + (Math.floor(i / 3) + 0.5) * (span / 3),
      values: RGB[] = [];
    for (let dy = -9; dy <= 9; dy += 3) for (let dx = -9; dx <= 9; dx += 3) values.push(pixel(x + dx, y + dy));
    const med = [0, 1, 2].map(k => values.map(v => v[k]).sort((a, b) => a - b)[Math.floor(values.length / 2)]) as RGB;
    if (values.filter(v => v.every((q, k) => Math.abs(q - med[k]) < 34)).length >= values.length * 0.8) uniform++;
    return med;
  });
  const delta = (a: RGB, b: RGB) => Math.max(...a.map((q, i) => Math.abs(q - b[i])));
  let edges = 0;
  for (const vertical of [true, false])
    for (let line = 1; line <= 2; line++) {
      const at = inset + (span * line) / 3;
      let evidence = 0;
      for (let k = 0; k < 9; k++) {
        const along = inset + (span * (k + 0.5)) / 9;
        let peak = 0;
        for (let offset = -8; offset <= 8; offset += 2) {
          const q = at + offset;
          const a = vertical ? pixel(q - 3, along) : pixel(along, q - 3),
            b = vertical ? pixel(q + 3, along) : pixel(along, q + 3);
          peak = Math.max(peak, delta(a, b));
        }
        if (peak > 22) evidence++;
      }
      if (evidence >= 4) edges++;
    }
  const distinct = new Set(raw.map(x => rankColor(x, scanRaw)[0].f)).size;
  return { raw, quality: { uniform, grid: edges >= 2 || (edges >= 1 && distinct >= 3) } };
}
