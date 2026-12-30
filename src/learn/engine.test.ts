import { describe, expect, it } from 'vitest';
import { apply, solved } from '@/core/cube';
import { getCase } from './data';
import {
  classify,
  enumerateF2lStates,
  enumerateMiddlePlacementStates,
  enumerateMiddleSlotStates,
  hint,
  RIGHT_INSERT,
  solveOcll,
  solvePll,
  solveSecondLayer,
  solveYellowCross,
  SUNE,
} from './engine';
import { classifyOcll, firstLayer, secondLayer, yellowCross, yellowFace } from './predicates';

describe('learn engine', () => {
  it('classifies yellow-cross fixtures', () => {
    const CROSS = "F R U R' U' F'";
    expect(classify(solved)).toBe('cross');
    expect(classify(apply(solved, `${CROSS} ${CROSS} U ${CROSS}`))).toBe('dot');
    const line = apply(solved, "F U R U' R' F'");
    expect(classify(line)).toBe('line');
    expect(classify(apply(line, 'U'))).toBe('line');
    const ell = apply(solved, CROSS);
    for (const auf of ['', 'U', 'U2', "U'"]) expect(classify(apply(ell, auf))).toBe('L');
  });

  it('gives a verified next-move hint only from the case start', () => {
    const learnCase = getCase('2.2-right')!;
    expect(hint(learnCase.initial, learnCase, 1).cubie).toEqual(['F', 'R']);
    expect(hint(learnCase.initial, learnCase, 3).move).toBe('U');
    expect(hint(solved, learnCase, 3).move).toBeNull();
  });

  it('solves every yellow-cross F2L state with the beginner OCLL procedure', () => {
    const states = enumerateF2lStates().filter(state => secondLayer(state) && yellowCross(state));
    const byCase = new Map<string, number>();
    let solvedCount = 0;
    let maxRepeats = 0;
    for (const state of states) {
      const kind = classifyOcll(state) ?? 'unknown';
      byCase.set(kind, (byCase.get(kind) ?? 0) + 1);
      const result = solveOcll(state);
      expect(result.ok, kind + ' ' + state.slice(0, 9)).toBe(true);
      expect(yellowFace(result.state)).toBe(true);
      expect(result.moves.every(move => move === SUNE || ['U', 'U2', "U'"].includes(move))).toBe(true);
      solvedCount++;
      maxRepeats = Math.max(maxRepeats, result.repeats);
    }
    expect(states.length).toBe(7776);
    expect(solvedCount).toBe(7776);
    expect([...byCase.keys()].sort()).toEqual(['antisune', 'h', 'l', 'oriented', 'pi', 'sune', 't', 'u']);
    console.log('OCLL coverage', Object.fromEntries(byCase), 'total', states.length, 'maxRepeats', maxRepeats);
  }, 60_000);

  it('solves every last-layer permutation reachable after the yellow face', () => {
    const states = enumerateF2lStates().filter(state => secondLayer(state) && yellowFace(state));
    let solvedCount = 0;
    for (const state of states) {
      const result = solvePll(state);
      expect(result.ok, state).toBe(true);
      expect(result.state).toBe(solved);
      solvedCount++;
    }
    expect(states.length).toBe(288);
    expect(solvedCount).toBe(288);
    console.log('PLL coverage', states.length);
  }, 60_000);

  it('extracts a flipped middle edge and finishes the second layer', () => {
    const flipped = apply(solved, `${RIGHT_INSERT} U2 ${RIGHT_INSERT}`);
    expect(flipped[43] + flipped[23]).toBe('RF');
    const result = solveSecondLayer(flipped);
    expect(result.ok).toBe(true);
    expect(firstLayer(result.state)).toBe(true);
    expect(secondLayer(result.state)).toBe(true);
  });

  it('solves every middle-edge slot placement and orientation with layer 1 intact', () => {
    const states = enumerateMiddleSlotStates();
    let solvedCount = 0;
    let maxRepeats = 0;
    for (const state of states) {
      expect(firstLayer(state)).toBe(true);
      const result = solveSecondLayer(state);
      expect(result.ok, state).toBe(true);
      expect(firstLayer(result.state)).toBe(true);
      expect(secondLayer(result.state)).toBe(true);
      solvedCount++;
      maxRepeats = Math.max(maxRepeats, result.repeats);
    }
    expect(states.length).toBe(384);
    expect(solvedCount).toBe(384);
    console.log('middle slot coverage', states.length, 'maxRepeats', maxRepeats);
  }, 60_000);

  it('solves every middle-edge placement across U and middle slots', () => {
    const states = enumerateMiddlePlacementStates();
    let solvedCount = 0;
    let maxRepeats = 0;
    for (const state of states) {
      expect(firstLayer(state)).toBe(true);
      const result = solveSecondLayer(state);
      expect(result.ok, state).toBe(true);
      expect(firstLayer(result.state)).toBe(true);
      expect(secondLayer(result.state)).toBe(true);
      solvedCount++;
      maxRepeats = Math.max(maxRepeats, result.repeats);
    }
    expect(states.length).toBe(26880);
    expect(solvedCount).toBe(26880);
    console.log('middle placement coverage', states.length, 'maxRepeats', maxRepeats);
  }, 60_000);

  it('builds the yellow cross from dot, L, and line', () => {
    const CROSS = "F R U R' U' F'";
    const samples = [
      apply(solved, `${CROSS} ${CROSS} U ${CROSS}`),
      apply(solved, CROSS),
      apply(solved, "F U R U' R' F'"),
    ];
    for (const state of samples) {
      const result = solveYellowCross(state);
      expect(result.ok).toBe(true);
    }
  });
});
