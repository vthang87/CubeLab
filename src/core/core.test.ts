import { describe, expect, it } from 'vitest';
import { apply, id, idx, inverse, moves, seq, solved, stickers } from './cube';
import { cubieGeometry, rotateAngle, turnTransform } from './animation';
import { createTurnAnimator } from './animator';
import { solveCFOP } from './solver';
import { installFakeClock } from '@/test/clock';
import legacyMovesJson from './__fixtures__/legacy-moves.json';

const legacyMoves = legacyMovesJson as Record<string, number[]>;

describe('legacy animation.test.js parity', () => {
  it('matches all 18 turn geometries (972 sticker mappings)', () => {
    expect(Object.keys(legacyMoves).sort()).toEqual(Object.keys(moves).sort());
    for (const m of Object.keys(legacyMoves)) {
      expect(moves[m], m + ' permutation').toEqual(legacyMoves[m]);
      const t = turnTransform(m, 1)!;
      for (let i = 0; i < stickers.length; i++) {
        const { p, n } = stickers[i];
        let dest = i;
        if (p[t.axis] === t.sign) {
          const r = (v: number[]) => rotateAngle(v, t.axis, t.angle).map(Math.round);
          dest = idx.get(id(r(p), r(n)))!;
        }
        expect(dest, m + ' sticker ' + i).toBe(legacyMoves[m][i]);
      }
    }
    expect(cubieGeometry.filter(f => f.colorIndex !== undefined).length).toBe(54);
  });

  it('eases, cancels, and completes a turn without double-commit', () => {
    const clock = installFakeClock();
    try {
      let calls = 0;
      const seen: number[] = [];
      const aa = createTurnAnimator({ draw: (_s, _m, p) => seen.push(p) });
      aa.start(solved, 'R', 100, () => calls++);
      clock.advance(50);
      expect(aa.active).toBe(true);
      expect(seen.at(-1)!).toBeGreaterThan(0.49);
      expect(seen.at(-1)!).toBeLessThan(0.51);
      aa.cancel();
      clock.advance(100);
      expect(calls).toBe(0);
      aa.start(solved, 'R2', 100, () => calls++);
      clock.advance(100);
      expect(calls).toBe(1);
      expect(aa.active).toBe(false);
      clock.advance(1000);
      expect(calls).toBe(1);
    } finally {
      clock.restore();
    }
  });

  it('solves the legacy scramble to the exact solved state', () => {
    const testAlg = "R U F2 L' B R2 D U2";
    const scanState = apply(solved, seq(testAlg));
    const parts = solveCFOP(scanState);
    expect(parts.at(-1)!.state).toBe(solved);
    const initial = apply(solved, seq("U R2 F' D L B"));
    expect(solveCFOP(initial).at(-1)!.state).toBe(solved);
  });
});

describe('added core acceptance tests', () => {
  it('solveCFOP restores at least 20 random scrambles from the exact initial state', () => {
    const faces = Object.keys(moves);
    for (let n = 0; n < 20; n++) {
      const scramble: string[] = [];
      for (let i = 0; i < 20; i++) scramble.push(faces[Math.floor(Math.random() * faces.length)]);
      const initial = apply(solved, scramble);
      const parts = solveCFOP(initial);
      let state = initial;
      for (const part of parts) state = apply(state, part.alg);
      expect(state).toBe(solved);
      expect(parts.at(-1)!.state).toBe(solved);
    }
  });

  it('animation.ts turn direction matches cube.ts permutation for all 18 moves', () => {
    for (const m of Object.keys(legacyMoves)) {
      const t = turnTransform(m, 1)!;
      const mapped = stickers.map(({ p, n }, i) => {
        if (p[t.axis] !== t.sign) return i;
        const r = (v: number[]) => rotateAngle(v, t.axis, t.angle).map(Math.round);
        return idx.get(id(r(p), r(n)))!;
      });
      expect(mapped).toEqual(legacyMoves[m]);
      expect(mapped).toEqual(moves[m]);
      const turned = apply(solved, [m]);
      const visual = stickers.map((_, i) => solved[mapped.indexOf(i)]);
      expect(visual.join('')).toBe(turned);
    }
  });

  it('inverse restores a scramble', () => {
    const alg = "R U F2 L'";
    expect(apply(apply(solved, alg), inverse(alg))).toBe(solved);
  });
});
