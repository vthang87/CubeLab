/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  LEARN_PROGRESS_KEY,
  emptyProgress,
  loadLearnProgress,
  markLessonPractice,
  parseLearnProgress,
  saveLearnProgress,
} from './progress';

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

describe('learn progress storage', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'localStorage', { value: memoryStorage(), configurable: true });
  });

  afterEach(() => {
    localStorage.removeItem(LEARN_PROGRESS_KEY);
  });

  it('round-trips lesson progress', () => {
    const progress = markLessonPractice(
      { ...emptyProgress(), currentCaseId: '1.1-all' },
      '1.1',
      true,
      1700000000000,
    );
    saveLearnProgress(progress);
    expect(loadLearnProgress()).toEqual(progress);
    expect(parseLearnProgress(progress)).toEqual(progress);
  });

  it('ignores corrupt or wrong-version payloads', () => {
    localStorage.setItem(LEARN_PROGRESS_KEY, '{not json');
    expect(loadLearnProgress()).toEqual(emptyProgress());
    localStorage.setItem(LEARN_PROGRESS_KEY, JSON.stringify({ version: 2, lessons: {} }));
    expect(loadLearnProgress()).toEqual(emptyProgress());
    localStorage.setItem(LEARN_PROGRESS_KEY, JSON.stringify({ version: 1, currentLessonId: null, currentCaseId: null, lessons: { '1.1': { completed: true } } }));
    expect(loadLearnProgress()).toEqual(emptyProgress());
  });

  it('leaves other localStorage keys untouched', () => {
    localStorage.setItem('cubelab-learned', '["cross-1"]');
    localStorage.setItem('cubelab-scan-v1', '{"version":1}');
    saveLearnProgress(markLessonPractice(emptyProgress(), '2.2', false, 1));
    expect(localStorage.getItem('cubelab-learned')).toBe('["cross-1"]');
    expect(localStorage.getItem('cubelab-scan-v1')).toBe('{"version":1}');
    loadLearnProgress();
    expect(localStorage.getItem('cubelab-learned')).toBe('["cross-1"]');
    expect(localStorage.getItem('cubelab-scan-v1')).toBe('{"version":1}');
  });
});
