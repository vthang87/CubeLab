export const LEARN_PROGRESS_KEY = 'cubelab-learn-v1';

export type LessonProgress = {
  completed: boolean;
  practiceCount: number;
  updatedAt: number;
};

export type LearnProgress = {
  version: 1;
  currentLessonId: string | null;
  currentCaseId: string | null;
  lessons: Record<string, LessonProgress>;
};

export function emptyProgress(): LearnProgress {
  return {
    version: 1,
    currentLessonId: null,
    currentCaseId: null,
    lessons: {},
  };
}

function isLessonProgress(value: unknown): value is LessonProgress {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.completed === 'boolean' &&
    typeof item.practiceCount === 'number' &&
    Number.isFinite(item.practiceCount) &&
    item.practiceCount >= 0 &&
    typeof item.updatedAt === 'number' &&
    Number.isFinite(item.updatedAt)
  );
}

export function parseLearnProgress(raw: unknown): LearnProgress | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;
  if (data.version !== 1) return null;
  if (data.currentLessonId !== null && typeof data.currentLessonId !== 'string') return null;
  if (data.currentCaseId !== null && typeof data.currentCaseId !== 'string') return null;
  if (!data.lessons || typeof data.lessons !== 'object' || Array.isArray(data.lessons)) return null;
  const lessons: Record<string, LessonProgress> = {};
  for (const [id, value] of Object.entries(data.lessons as Record<string, unknown>)) {
    if (!isLessonProgress(value)) return null;
    lessons[id] = {
      completed: value.completed,
      practiceCount: value.practiceCount,
      updatedAt: value.updatedAt,
    };
  }
  return {
    version: 1,
    currentLessonId: data.currentLessonId,
    currentCaseId: data.currentCaseId,
    lessons,
  };
}

export function loadLearnProgress(): LearnProgress {
  try {
    const raw = localStorage.getItem(LEARN_PROGRESS_KEY);
    if (!raw) return emptyProgress();
    return parseLearnProgress(JSON.parse(raw)) ?? emptyProgress();
  } catch {
    return emptyProgress();
  }
}

export function saveLearnProgress(progress: LearnProgress) {
  localStorage.setItem(LEARN_PROGRESS_KEY, JSON.stringify(progress));
}

export function markLessonPractice(progress: LearnProgress, lessonId: string, completed: boolean, now = Date.now()): LearnProgress {
  const previous = progress.lessons[lessonId] ?? { completed: false, practiceCount: 0, updatedAt: 0 };
  return {
    ...progress,
    currentLessonId: lessonId,
    lessons: {
      ...progress.lessons,
      [lessonId]: {
        completed: previous.completed || completed,
        practiceCount: previous.practiceCount + 1,
        updatedAt: now,
      },
    },
  };
}
