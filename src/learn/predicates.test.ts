import { describe, expect, it } from 'vitest';
import { apply, solved } from '@/core/cube';
import {
  classifyYellowCross,
  firstLayer,
  isValidCube,
  solvedCube,
  whiteCross,
  whiteDaisy,
  yellowCross,
  yellowFace,
} from './predicates';

describe('learn predicates', () => {
  it('accepts solved and scrambled cubes', () => {
    expect(isValidCube(solved)).toBe(true);
    expect(isValidCube(apply(solved, "R U F2 L' B R2 D U2"))).toBe(true);
    expect(isValidCube(apply(solved, 'R'))).toBe(true);
    expect(isValidCube(apply(solved, "R U' R'"))).toBe(true);
  });

  it('rejects invalid cubes', () => {
    expect(isValidCube('U'.repeat(54))).toBe(false);
    expect(isValidCube(solved.slice(0, 53))).toBe(false);
    const swapped = solved.split('');
    [swapped[8], swapped[26]] = [swapped[26], swapped[8]];
    expect(isValidCube(swapped.join(''))).toBe(false);
    const twisted = solved.split('');
    [twisted[8], twisted[26], twisted[44]] = [twisted[26], twisted[44], twisted[8]];
    expect(isValidCube(twisted.join(''))).toBe(false);
  });

  it('fails firstLayer when the white face is uniform but side colors are wrong', () => {
    const twisted = apply(solved, 'D');
    expect(twisted.slice(9, 18)).toBe('DDDDDDDDD');
    expect(firstLayer(twisted)).toBe(false);
    expect(whiteCross(twisted)).toBe(false);
  });

  it('fails yellowFace when only the yellow cross is done', () => {
    const crossOnly = apply(solved, "R U R' U R U2 R'");
    expect(yellowCross(crossOnly)).toBe(true);
    expect(yellowFace(crossOnly)).toBe(false);
  });

  it('fails solved when the yellow face is complete but pieces are permuted', () => {
    const permuted = apply(solved, "R U' R U R U R U' R' U' R2");
    expect(yellowFace(permuted)).toBe(true);
    expect(firstLayer(permuted)).toBe(true);
    expect(solvedCube(permuted)).toBe(false);
  });

  it('classifies yellow-cross fixtures including every L rotation and both lines', () => {
    const CROSS = "F R U R' U' F'";
    const line = apply(solved, "F U R U' R' F'");
    const ell = apply(solved, CROSS);
    const dot = apply(solved, `${CROSS} ${CROSS} U ${CROSS}`);
    expect(classifyYellowCross(solved)).toBe('cross');
    expect(classifyYellowCross(dot)).toBe('dot');
    expect(classifyYellowCross(line)).toBe('line');
    expect(classifyYellowCross(apply(line, 'U'))).toBe('line');
    for (const auf of ['', 'U', 'U2', "U'"]) {
      expect(classifyYellowCross(apply(ell, auf))).toBe('L');
    }
  });

  it('treats daisy as four white edges around the yellow center', () => {
    expect(whiteDaisy(solved)).toBe(false);
    expect(whiteDaisy(apply(solved, 'F2 R2 B2 L2'))).toBe(true);
  });
});
