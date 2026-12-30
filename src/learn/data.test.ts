import { describe, expect, it } from 'vitest';
import { CORNER_SHORTCUT, learnCases, learnLessons, SEXY, SUNE } from './data';
import { executeCase, verifyCase } from './engine';
import { firstLayer, isValidCube } from './predicates';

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
});
