import { getLesson, type LearnCase } from '@/learn/data';
import { lessonGoals } from '@/learn/engine';
import { earlierLayerPredicates, frEdgePlaced, targetEdgeExtracted } from '@/learn/predicates';

export type LessonCheckpoint = {
  id: string;
  label: string;
  reached: (state: string) => boolean;
};

export function lessonGoalReached(lessonId: string, state: string) {
  const goal = lessonGoals[lessonId];
  if (!goal || !goal(state)) return false;
  return earlierLayerPredicates(lessonId).every(predicate => predicate(state));
}

export function caseCheckpoints(learnCase: LearnCase): LessonCheckpoint[] {
  if (learnCase.lessonId === '2.4') {
    const colors = learnCase.targetCubie ?? ['F', 'R'];
    return [
      {
        id: 'extract',
        label: 'Cạnh cần sửa đã lên tầng trên',
        reached: state => targetEdgeExtracted(state, colors),
      },
      {
        id: 'insert',
        label: 'Cạnh trước phải đúng khe, tầng trắng còn nguyên',
        reached: state => frEdgePlaced(state),
      },
    ];
  }
  const lesson = getLesson(learnCase.lessonId);
  return [
    {
      id: 'goal',
      label: lesson?.goal ?? 'Đạt mục tiêu bài học',
      reached: state => lessonGoalReached(learnCase.lessonId, state),
    },
  ];
}
