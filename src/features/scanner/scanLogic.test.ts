import { describe, expect, it } from 'vitest';
import { apply, faces, solved, stickers, type Face } from '@/core/cube';
import { emptyScanColors, findScanSolutions, gridIndices, parseScanParam, resolveImportedScan, rotateGrid, scanOrder, shouldAutoOpen, type ScanColors } from './scanLogic';

function colorsFromState(state: string): ScanColors {
  const scanColors = emptyScanColors();
  for (const f of scanOrder) {
    scanColors[f] = gridIndices(f).map(i => state[i] as Face);
  }
  return scanColors;
}

function encodeScan(scanColors: ScanColors) {
  return scanOrder.map(f => scanColors[f].join('')).join('');
}

describe('scan import parser', () => {
  it('accepts a valid 54-symbol ?scan= string', () => {
    const scan = 'F'.repeat(9) + 'R'.repeat(9) + 'B'.repeat(9) + 'L'.repeat(9) + 'U'.repeat(9) + 'D'.repeat(9);
    const parsed = parseScanParam('?scan=' + scan);
    expect(parsed).not.toBeNull();
    expect(parsed!.scan).toBe(scan);
    expect(parsed!.savedFaces.size).toBe(6);
    const resolved = resolveImportedScan('scan=' + scan);
    expect(resolved.ok).toBe(true);
    if (resolved.ok) {
      expect(resolved.parsed.scan).toBe(scan);
      expect(resolved.candidates.length).toBeGreaterThan(0);
    }
  });

  it('reports ambiguity instead of auto-picking when several candidates remain', () => {
    const scrambled = apply(solved, "R U F2 L' B");
    const scanColors = colorsFromState(scrambled);
    scanColors.F = rotateGrid(scanColors.F) as Face[];
    const scan = encodeScan(scanColors);
    expect(scan).toMatch(/^[FRBLUD]{54}$/);
    const resolved = resolveImportedScan('?scan=' + scan);
    expect(resolved.ok).toBe(true);
    if (!resolved.ok) return;
    expect(resolved.candidates.length).toBeGreaterThan(0);
    expect(resolved.ambiguous).toBe(true);
    expect(resolved.autoOpen).toBe(false);
    expect(shouldAutoOpen(resolved.candidates)).toBe(false);
    const found = findScanSolutions(scanColors);
    expect(found.length).toBeGreaterThan(0);
    expect(shouldAutoOpen(found)).toBe(false);
  });

  it('rejects an invalid scan string', () => {
    expect(parseScanParam('?scan=ABC')).toBeNull();
    expect(parseScanParam('?scan=' + 'F'.repeat(54))).toBeNull();
  });
});

describe('scan geometry helpers', () => {
  it('maps each face grid onto 9 unique stickers', () => {
    const seen = new Set<number>();
    for (const f of Object.keys(faces) as Face[]) {
      const ids = gridIndices(f);
      expect(ids).toHaveLength(9);
      ids.forEach(i => seen.add(i));
    }
    expect(seen.size).toBe(54);
    expect(stickers).toHaveLength(54);
  });
});
