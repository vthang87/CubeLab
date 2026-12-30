import { faces, id, idx, palette, type Face } from '@/core/cube';
import { solveCFOP, validateColors, type SolutionPart } from '@/core/solver';

export const scanNames: Record<Face, string> = { F: 'Xanh lá', R: 'Đỏ', B: 'Xanh dương', L: 'Cam', U: 'Vàng', D: 'Trắng' };
export const scanLabels: Record<Face, string> = { F: 'Mặt trước', R: 'Mặt phải', B: 'Mặt sau', L: 'Mặt trái', U: 'Mặt trên', D: 'Mặt dưới' };
export const scanOrder: Face[] = ['F', 'R', 'B', 'L', 'U', 'D'];
export const upNeighbor: Record<Face, Face> = { F: 'U', R: 'U', B: 'U', L: 'U', U: 'B', D: 'F' };
export const faceRight: Record<Face, [number, number, number]> = {
  F: [1, 0, 0],
  R: [0, 0, -1],
  B: [-1, 0, 0],
  L: [0, 0, 1],
  U: [1, 0, 0],
  D: [1, 0, 0],
};
export const faceUp: Record<Face, [number, number, number]> = {
  F: [0, 1, 0],
  R: [0, 1, 0],
  B: [0, 1, 0],
  L: [0, 1, 0],
  U: [0, 0, -1],
  D: [0, 0, 1],
};

export type ScanGrid = (Face | null)[];
export type ScanColors = Record<Face, ScanGrid>;
export type ScanCandidate = { state: string; swap: boolean; rot: number[]; parts: SolutionPart[] };

export function gridIndices(f: Face) {
  const [axis, sign] = faces[f],
    n = [0, 0, 0];
  n[axis] = sign;
  return Array.from({ length: 9 }, (_, i) => {
    const r = Math.floor(i / 3),
      c = i % 3,
      p = n.map((x, j) => x + (c - 1) * faceRight[f][j] + (1 - r) * faceUp[f][j]);
    return idx.get(id(p, n))!;
  });
}

export function emptyScanColors(): ScanColors {
  return Object.fromEntries(scanOrder.map(f => [f, Array.from({ length: 9 }, (_, i) => (i === 4 ? f : null))])) as ScanColors;
}

export const scanColor = (c: Face | null) => (c ? palette[c] : '#8c9aa1');

export function swapSide(c: string, swap: boolean) {
  return swap ? (c === 'R' ? 'L' : c === 'L' ? 'R' : c) : c;
}

export function rotateGrid<T>(g: T[]) {
  return [6, 3, 0, 7, 4, 1, 8, 5, 2].map(i => g[i]);
}

export function fullScanState(scanColors: ScanColors, swap = false, rotationSteps = [0, 0, 0, 0, 0, 0]) {
  const s = Array(54).fill('?');
  scanOrder.forEach((f, i) => {
    const physical = swapSide(f, swap) as Face;
    let g = scanColors[physical].map(c => swapSide(c || '', swap));
    for (let n = 0; n < rotationSteps[i]; n++) g = rotateGrid(g);
    gridIndices(f).forEach((k, j) => {
      s[k] = g[j] || '?';
    });
  });
  return s.join('');
}

export function colorCountsOK(scanColors: ScanColors) {
  const flat = Object.values(scanColors).flat();
  return scanOrder.every(f => flat.filter(x => x === f).length === 9);
}

export function findScanSolutions(scanColors: ScanColors) {
  if (!colorCountsOK(scanColors)) throw Error('Mỗi màu cần đúng 9 ô. Hãy sửa màu nhận diện bị sai.');
  const found: ScanCandidate[] = [],
    seen = new Set<string>();
  const check = (swap: boolean, rot: number[]) => {
    const s = fullScanState(scanColors, swap, rot);
    const key = swap + ':' + s;
    if (seen.has(key)) return;
    seen.add(key);
    try {
      validateColors(s);
      const parts = solveCFOP(s);
      found.push({ state: s, swap, rot, parts });
    } catch {
      /* invalid orientation */
    }
  };
  // If the face directions provided by the user work, prefer that exact arrangement.
  check(false, [0, 0, 0, 0, 0, 0]);
  check(true, [0, 0, 0, 0, 0, 0]);
  if (found.length) return found;
  // Scans may have been taken at any of the four in-plane rotations. Test all rotations
  // in both red/orange conventions, and only keep states the solver actually solves.
  for (const swap of [false, true])
    for (let n = 1; n < 4096; n++) {
      const rot = scanOrder.map((_, i) => (n >> (i * 2)) & 3);
      check(swap, rot);
      if (found.length >= 10) return found;
    }
  return found;
}

export function shouldAutoOpen(candidates: ScanCandidate[]) {
  return candidates.length === 1 && !candidates[0].swap && !candidates[0].rot.some(Boolean);
}

export function correctionSummary(c: ScanCandidate) {
  const corrected = c.rot
    .map((r, i) => (r ? scanNames[swapSide(scanOrder[i], c.swap) as Face] + ': ' + (r === 3 ? '90° ngược chiều' : r === 2 ? '180°' : '90° thuận chiều') : null))
    .filter(Boolean);
  return [c.swap ? 'Sơ đồ tâm: cam bên phải, đỏ bên trái.' : 'Sơ đồ tâm: đỏ bên phải, cam bên trái.', corrected.length ? 'Đã hiệu chỉnh hướng ảnh: ' + corrected.join(', ') + '.' : 'Không cần xoay ảnh.'].join(' ');
}

export function parseScanParam(search: string) {
  const importedScan = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search).get('scan');
  if (!importedScan || !/^[FRBLUD]{54}$/.test(importedScan) || !scanOrder.every((f, i) => importedScan[i * 9 + 4] === f)) return null;
  const scanColors = emptyScanColors();
  scanOrder.forEach((f, i) => {
    scanColors[f] = [...importedScan.slice(i * 9, i * 9 + 9)] as Face[];
  });
  return { scan: importedScan, scanColors, savedFaces: new Set(scanOrder) };
}

export function resolveImportedScan(search: string) {
  const parsed = parseScanParam(search);
  if (!parsed) return { ok: false as const, reason: 'invalid' as const };
  try {
    const candidates = findScanSolutions(parsed.scanColors);
    if (!candidates.length) return { ok: true as const, parsed, candidates, ambiguous: false, autoOpen: false };
    const autoOpen = shouldAutoOpen(candidates);
    return { ok: true as const, parsed, candidates, ambiguous: !autoOpen, autoOpen };
  } catch (e) {
    return { ok: true as const, parsed, candidates: [] as ScanCandidate[], ambiguous: false, autoOpen: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export function displaySolutionState(s: string, solutionSwap: boolean) {
  return [...s].map(c => swapSide(c, solutionSwap)).join('');
}

export const moveFace: Record<string, string> = { U: 'mặt trên', D: 'mặt dưới', R: 'mặt phải', L: 'mặt trái', F: 'mặt trước', B: 'mặt sau' };

export function describeTurn(m: string) {
  return 'Xoay ' + moveFace[m[0]] + (m.endsWith('2') ? ' 180°' : m.endsWith("'") ? ' 90° ngược chiều kim đồng hồ' : ' 90° theo chiều kim đồng hồ') + ' (nhìn thẳng vào mặt đó).';
}
