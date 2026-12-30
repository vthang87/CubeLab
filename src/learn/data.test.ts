import { describe, expect, it } from 'vitest';
import { CORNER_SHORTCUT, learnCases, learnLessons, SEXY, SUNE } from './data';
import { executeCase, solveSecondLayer, verifyCase } from './engine';
import { firstLayer, frEdgePlaced, isValidCube, secondLayer, targetEdgeExtracted } from './predicates';
import { apply } from '@/core/cube';
import { lessonGoals } from './engine';

describe('learn curriculum data', () => {
  it('keeps every case on a valid cube', () => {
    for (const learnCase of learnCases) {
      expect(isValidCube(learnCase.initial), learnCase.id).toBe(true);
    }
  });

  it('verifies every case formula, earlier layers, and inverse restore', () => {
    const failures: string[] = [];
    for (const learnCase of learnCases) {
      const result = verifyCase(learnCase);
      if (!result.ok) failures.push(`${learnCase.id}:${result.reason}:${result.final}`);
    }
    expect(failures).toEqual([]);
  });

  it('covers every lesson with at least one case', () => {
    for (const lesson of learnLessons) {
      expect(lesson.caseIds.length).toBeGreaterThan(0);
      for (const caseId of lesson.caseIds) {
        expect(learnCases.some(item => item.id === caseId && item.lessonId === lesson.id)).toBe(true);
      }
    }
  });

  it('teaches one repeated corner trigger and Sune-only yellow-face cases', () => {
    const cornerCases = learnCases.filter(item => item.lessonId === '1.3');
    expect(cornerCases.length).toBeGreaterThan(0);
    for (const learnCase of cornerCases) {
      expect(learnCase.formula).toBe(SEXY);
      expect(learnCase.procedure).toBe('repeat-corner');
      expect(learnCase.maxRepeats).toBe(5);
      const result = executeCase(learnCase);
      expect(result.repeats).toBeGreaterThan(0);
      expect(result.repeats).toBeLessThanOrEqual(5);
      expect(firstLayer(result.state)).toBe(true);
    }
    expect(learnCases.find(item => item.id === '1.3-white-front')?.optionalShortcut).toBe(CORNER_SHORTCUT);

    const yellowFaceCases = learnCases.filter(item => item.lessonId === '3.2' && item.procedure === 'sune');
    expect(yellowFaceCases.map(item => item.id).sort()).toEqual(['3.2-none', '3.2-one', '3.2-two']);
    for (const learnCase of yellowFaceCases) {
      expect(learnCase.formula).toBe(SUNE);
    }
    expect(learnLessons.find(item => item.id === '3.3')?.caseIds).toEqual(['3.3-cycle']);
    expect(learnLessons.find(item => item.id === '3.4')?.caseIds).toEqual(['3.4-ua', '3.4-ub']);
  });

  it('starts the trapped corner in the D layer and the four-edge drill with every middle edge unsolved', () => {
    const trapped = learnCases.find(item => item.id === '1.3-trapped')!;
    const whiteRight = learnCases.find(item => item.id === '1.3-white-right')!;
    expect(trapped.initial).not.toBe(whiteRight.initial);
    const dCorners = [
      [trapped.initial[11], trapped.initial[29], trapped.initial[36]],
      [trapped.initial[17], trapped.initial[20], trapped.initial[42]],
      [trapped.initial[9], trapped.initial[27], trapped.initial[45]],
      [trapped.initial[15], trapped.initial[18], trapped.initial[51]],
    ];
    expect(dCorners.some(corner => corner.includes('D') && corner.join('') !== 'DLF' && corner.join('') !== 'DRF' && corner.join('') !== 'DBL' && corner.join('') !== 'DRB')).toBe(true);
    expect(trapped.initial[11] + trapped.initial[29] + trapped.initial[36]).toBe('FRD');
    expect(whiteRight.initial[8] + whiteRight.initial[26] + whiteRight.initial[44]).toBe('RDF');
    expect(firstLayer(trapped.initial)).toBe(false);
    expect(firstLayer(executeCase(trapped).state)).toBe(true);

    const four = learnCases.find(item => item.id === '2.5-four')!;
    expect(firstLayer(four.initial)).toBe(true);
    expect(four.initial[43] === 'F' && four.initial[23] === 'R').toBe(false);
    expect(four.initial[37] === 'F' && four.initial[32] === 'L').toBe(false);
    expect(four.initial[52] === 'B' && four.initial[21] === 'R').toBe(false);
    expect(four.initial[46] === 'B' && four.initial[30] === 'L').toBe(false);
    const solvedRun = solveSecondLayer(four.initial);
    expect(solvedRun.ok).toBe(true);
    expect(secondLayer(solvedRun.state)).toBe(true);
    expect(solvedRun.repeats).toBeGreaterThan(0);
  });

  it('keeps recognition demos separate and starts every practice case before its goal', () => {
    const demo = learnCases.find(item => item.id === '2.1-ready')!;
    const practice = learnCases.find(item => item.id === '2.1-align')!;
    expect(demo.demo).toBe(true);
    expect(practice.demo).toBeFalsy();
    expect(lessonGoals['2.1'](demo.initial)).toBe(true);
    expect(lessonGoals['2.1'](practice.initial)).toBe(false);
    expect(lessonGoals['2.1'](executeCase(practice).state)).toBe(true);
    for (const learnCase of learnCases) {
      if (learnCase.demo) continue;
      expect(lessonGoals[learnCase.lessonId](learnCase.initial), learnCase.id).toBe(false);
    }
  });

  it('requires 2.4 to extract the flipped FR edge and reinsert it, and rejects U2 alone', () => {
    const extractCase = learnCases.find(item => item.id === '2.4-extract')!;
    expect(extractCase.initial[43] + extractCase.initial[23]).toBe('RF');
    expect(firstLayer(extractCase.initial)).toBe(true);
    expect(frEdgePlaced(extractCase.initial)).toBe(false);
    expect(lessonGoals['2.4'](apply(extractCase.initial, 'U2'))).toBe(false);
    const executed = executeCase(extractCase);
    expect(executed.states.some(state => targetEdgeExtracted(state, ['F', 'R']))).toBe(true);
    expect(frEdgePlaced(executed.state)).toBe(true);
    expect(firstLayer(executed.state)).toBe(true);
  });
});
