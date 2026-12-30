import type { Face } from '@/core/cube';
import type { RGB } from './recognition';
import { emptyScanColors, scanOrder, type ScanColors, type ScanGrid } from './scanLogic';

export const SCAN_STORAGE_KEY = 'cubelab-scan-v1';

export type StoredScan = {
  version: 1;
  scanColors: ScanColors;
  savedFaces: Face[];
  scanFace: Face;
  manualEdits: Partial<Record<Face, number[]>>;
  scanRaw: Partial<Record<Face, RGB[]>>;
};

const FACE_SET = new Set<string>(scanOrder);

function isFace(value: unknown): value is Face {
  return typeof value === 'string' && FACE_SET.has(value);
}

function isRgb(value: unknown): value is RGB {
  return Array.isArray(value) && value.length === 3 && value.every(n => typeof n === 'number' && Number.isFinite(n));
}

function parseGrid(value: unknown): ScanGrid | null {
  if (!Array.isArray(value) || value.length !== 9) return null;
  const grid: ScanGrid = [];
  for (const cell of value) {
    if (cell === null) grid.push(null);
    else if (isFace(cell)) grid.push(cell);
    else return null;
  }
  return grid;
}

export function serializeScanState(input: {
  scanColors: ScanColors;
  savedFaces: Set<Face>;
  scanFace: Face;
  manualEdits: Partial<Record<Face, Set<number>>>;
  scanRaw: Partial<Record<Face, RGB[]>>;
}): StoredScan {
  const manualEdits: Partial<Record<Face, number[]>> = {};
  const scanRaw: Partial<Record<Face, RGB[]>> = {};
  for (const face of scanOrder) {
    if (input.manualEdits[face]) manualEdits[face] = [...input.manualEdits[face]!];
    if (input.scanRaw[face]) scanRaw[face] = input.scanRaw[face]!.map(rgb => [rgb[0], rgb[1], rgb[2]]);
  }
  return {
    version: 1,
    scanColors: Object.fromEntries(scanOrder.map(face => [face, input.scanColors[face].slice()])) as ScanColors,
    savedFaces: scanOrder.filter(face => input.savedFaces.has(face)),
    scanFace: input.scanFace,
    manualEdits,
    scanRaw,
  };
}

export function parseStoredScan(raw: unknown): StoredScan | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;
  if (data.version !== 1) return null;
  if (!data.scanColors || typeof data.scanColors !== 'object') return null;
  const colors = data.scanColors as Record<string, unknown>;
  const scanColors = emptyScanColors();
  for (const face of scanOrder) {
    const grid = parseGrid(colors[face]);
    if (!grid) return null;
    scanColors[face] = grid;
  }
  if (!Array.isArray(data.savedFaces) || !data.savedFaces.every(isFace)) return null;
  if (!isFace(data.scanFace)) return null;
  if (!data.manualEdits || typeof data.manualEdits !== 'object') return null;
  if (!data.scanRaw || typeof data.scanRaw !== 'object') return null;

  const manualEdits: Partial<Record<Face, number[]>> = {};
  for (const [key, value] of Object.entries(data.manualEdits as Record<string, unknown>)) {
    if (!isFace(key) || !Array.isArray(value) || !value.every(n => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < 9)) return null;
    manualEdits[key] = value.slice();
  }

  const scanRaw: Partial<Record<Face, RGB[]>> = {};
  for (const [key, value] of Object.entries(data.scanRaw as Record<string, unknown>)) {
    if (!isFace(key) || !Array.isArray(value) || value.length !== 9 || !value.every(isRgb)) return null;
    scanRaw[key] = value.map(rgb => [rgb[0], rgb[1], rgb[2]]);
  }

  return {
    version: 1,
    scanColors,
    savedFaces: [...new Set(data.savedFaces as Face[])],
    scanFace: data.scanFace,
    manualEdits,
    scanRaw,
  };
}

export function loadScanState(): StoredScan | null {
  try {
    const raw = localStorage.getItem(SCAN_STORAGE_KEY);
    if (!raw) return null;
    return parseStoredScan(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveScanState(state: StoredScan): void {
  try {
    const json = JSON.stringify(state);
    if (/data:|image\/|blob:/i.test(json)) return;
    localStorage.setItem(SCAN_STORAGE_KEY, json);
  } catch {
    /* private mode or quota */
  }
}

export function clearScanState(): void {
  try {
    localStorage.removeItem(SCAN_STORAGE_KEY);
  } catch {
    /* private mode */
  }
}

export function isBlankScan(input: {
  scanColors: ScanColors;
  savedFaces: Set<Face> | Face[];
  scanRaw: Partial<Record<Face, RGB[]>>;
  manualEdits: Partial<Record<Face, Set<number> | number[]>>;
}) {
  const saved = input.savedFaces instanceof Set ? input.savedFaces.size : input.savedFaces.length;
  if (saved > 0) return false;
  if (Object.keys(input.scanRaw).length > 0) return false;
  if (Object.values(input.manualEdits).some(v => (v instanceof Set ? v.size : v.length) > 0)) return false;
  const empty = emptyScanColors();
  return scanOrder.every(face => input.scanColors[face].every((cell, i) => cell === empty[face][i]));
}

export function storedToRuntime(stored: StoredScan) {
  const manualEdits: Partial<Record<Face, Set<number>>> = {};
  for (const face of scanOrder) {
    if (stored.manualEdits[face]) manualEdits[face] = new Set(stored.manualEdits[face]);
  }
  return {
    scanColors: stored.scanColors,
    savedFaces: new Set(stored.savedFaces),
    scanFace: stored.scanFace,
    manualEdits,
    scanRaw: stored.scanRaw,
  };
}
