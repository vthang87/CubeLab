/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { emptyScanColors, scanOrder } from './scanLogic';
import { SCAN_STORAGE_KEY, clearScanState, loadScanState, parseStoredScan, saveScanState, serializeScanState } from './scanStorage';

function memoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
  };
}

describe('scan persistence', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'localStorage', { value: memoryStorage(), configurable: true });
  });

  afterEach(() => {
    clearScanState();
  });

  it('round-trips scan colors, faces, edits and RGB samples', () => {
    const scanColors = emptyScanColors();
    scanColors.F = ['F', 'R', 'F', 'U', 'F', 'D', 'F', 'L', 'F'];
    const stored = serializeScanState({
      scanColors,
      savedFaces: new Set(['F', 'R']),
      scanFace: 'B',
      manualEdits: { F: new Set([1, 3]) },
      scanRaw: { F: Array.from({ length: 9 }, (_, i) => [i, i + 1, i + 2] as [number, number, number]) },
    });
    saveScanState(stored);
    const loaded = loadScanState();
    expect(loaded).toEqual(stored);
    const json = localStorage.getItem(SCAN_STORAGE_KEY) ?? '';
    expect(json).not.toMatch(/data:|image\/|blob:/i);
    expect(json).toContain('"version":1');
  });

  it('ignores corrupt JSON, wrong version and wrong shape without throwing', () => {
    localStorage.setItem(SCAN_STORAGE_KEY, '{not json');
    expect(loadScanState()).toBeNull();
    localStorage.setItem(SCAN_STORAGE_KEY, JSON.stringify({ version: 2, scanColors: {} }));
    expect(loadScanState()).toBeNull();
    localStorage.setItem(SCAN_STORAGE_KEY, JSON.stringify({ version: 1, scanColors: { F: ['F'] } }));
    expect(loadScanState()).toBeNull();
    expect(parseStoredScan(null)).toBeNull();
    expect(parseStoredScan({ version: 1 })).toBeNull();
  });

  it('does not persist image or data URL payloads', () => {
    const stored = serializeScanState({
      scanColors: emptyScanColors(),
      savedFaces: new Set(scanOrder),
      scanFace: 'F',
      manualEdits: {},
      scanRaw: {},
    });
    saveScanState({ ...stored, scanRaw: { F: [['data:image/png;base64,abc' as unknown as number, 0, 0], ...Array.from({ length: 8 }, () => [0, 0, 0] as [number, number, number])] } });
    expect(localStorage.getItem(SCAN_STORAGE_KEY)).toBeNull();
  });
});
