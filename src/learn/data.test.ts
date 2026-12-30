import { describe, expect, it } from 'vitest';
import { learnCases, learnLessons } from './data';
import { verifyCase } from './engine';
import { isValidCube } from './predicates';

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
});
