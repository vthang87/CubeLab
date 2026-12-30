import { useEffect, useRef, useState } from 'react';
import { apply } from '@/core/cube';
import { CubeCanvas } from '@/components/CubeCanvas';
import { Button } from '@/components/ui/button';
import { useTurnAnimator } from '@/hooks/useTurnAnimator';
import { flowerCaseReached } from '@/learn/predicates';
import { lessonGoalReached } from './checkpoints';
import { prefersReducedMotion } from './copy';

const QUARTER_TURNS = ['R', "R'", 'U', "U'", 'F', "F'", 'L', "L'", 'D', "D'", 'B', "B'"] as const;
const HALF_TURNS = ['R2', 'U2', 'F2', 'L2', 'D2', 'B2'] as const;

type Props = {
  lessonId: string;
  initial: string;
  targetCubie?: string[];
  demo?: boolean;
  pitch: number;
  completed: boolean;
  hasNext: boolean;
  onSuccess: () => void;
  onNext: () => void;
};

export function PracticeBoard({ lessonId, initial, targetCubie, demo, pitch, completed, hasNext, onSuccess, onNext }: Props) {
  const [state, setState] = useState(initial);
  const [history, setHistory] = useState<string[]>([]);
  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;
  const stateRef = useRef(state);
  const historyRef = useRef(history);
  const busyRef = useRef(false);
  stateRef.current = state;
  historyRef.current = history;
  const [, bump] = useState(0);
  const animRef = useRef<{ state: string; move: string | null; fraction: number } | null>(null);
  const animator = useTurnAnimator((drawState, move, fraction) => {
    animRef.current = { state: drawState, move, fraction };
    bump(n => n + 1);
  });

  useEffect(() => {
    animator.cancel();
    busyRef.current = false;
    animRef.current = null;
    setState(initial);
    setHistory([]);
  }, [animator, demo, initial, lessonId]);

  useEffect(() => {
    const cancelPractice = () => {
      animator.cancel();
      busyRef.current = false;
      animRef.current = null;
      bump(n => n + 1);
    };
    const onHide = () => cancelPractice();
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') cancelPractice();
    };
    window.addEventListener('pagehide', onHide);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', onHide);
      document.removeEventListener('visibilitychange', onVisibility);
      animator.cancel();
    };
  }, [animator]);

  const caseReached = (next: string) =>
    lessonId === '1.1' && targetCubie ? flowerCaseReached(next, targetCubie, initial) : lessonGoalReached(lessonId, next);
  const lessonReached = lessonGoalReached(lessonId, state);

  const commitTurn = (move: string) => {
    if (demo || busyRef.current || animator.active) return;
    const start = stateRef.current;
    busyRef.current = true;
    const duration = prefersReducedMotion() ? 1 : 280 * (move.endsWith('2') ? 1.25 : 1);
    animator.start(start, move, duration, () => {
      const next = apply(start, move);
      const reached = lessonGoalReached(lessonId, next);
      setHistory(prev => [...prev, start]);
      setState(next);
      busyRef.current = false;
      animRef.current = null;
      if (reached) onSuccessRef.current();
    });
  };

  const undo = () => {
    if (demo || busyRef.current || animator.active) return;
    const previous = historyRef.current.at(-1);
    if (!previous) return;
    animator.cancel();
    animRef.current = null;
    setHistory(prev => prev.slice(0, -1));
    setState(previous);
  };

  const resetCase = () => {
    animator.cancel();
    busyRef.current = false;
    animRef.current = null;
    setHistory([]);
    setState(initial);
  };

  const anim = animator.active ? animRef.current : null;
  const showCaseSuccess = !demo && caseReached(state);
  const showLessonSuccess = !demo && lessonReached;

  return (
    <div className="practice-board" data-practice-state={state}>
      {demo ? (
        <p>Ca minh họa chỉ để xem, không tính hoàn thành.</p>
      ) : (
        <>
          <div className="learn-practice-wrap">
            <CubeCanvas
              id="practiceCube"
              className="learn-practice-cube"
              state={anim?.state ?? state}
              pitch={pitch}
              move={anim?.move ?? null}
              fraction={anim?.fraction ?? 0}
              ariaLabel="Luyện tập tự làm"
            />
          </div>
          <div className="practice-turns">
            {QUARTER_TURNS.map(move => (
              <Button key={move} className="min-h-11 min-w-11" variant="outline" data-move={move} aria-label={`Xoay ${move}`} onClick={() => commitTurn(move)}>
                {move}
              </Button>
            ))}
          </div>
          <div className="practice-turns">
            {HALF_TURNS.map(move => (
              <Button key={move} className="min-h-11 min-w-11" variant="outline" data-move={move} aria-label={`Xoay ${move}`} onClick={() => commitTurn(move)}>
                {move}
              </Button>
            ))}
          </div>
          <div className="practice-actions">
            <Button className="min-h-11" variant="outline" onClick={undo} disabled={!history.length}>
              Hoàn tác
            </Button>
            <Button className="min-h-11" variant="outline" onClick={resetCase}>
              Đặt lại ca
            </Button>
          </div>
          {completed && (
            <p className="practice-badge" data-progress-badge>
              Đã hoàn thành trước đó
            </p>
          )}
          {showLessonSuccess && (
            <div className="practice-success" role="status">
              <span aria-hidden="true">✓</span>
              <span>Đã đạt mục tiêu bài học.</span>
              {hasNext && (
                <Button className="min-h-11" variant="primary" onClick={onNext}>
                  Bài tiếp theo
                </Button>
              )}
            </div>
          )}
          {showCaseSuccess && !showLessonSuccess && (
            <div className="practice-success" role="status">
              <span aria-hidden="true">✓</span>
              <span>Đã đưa cạnh trắng lên, cánh hoa cũ còn nguyên.</span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
