import { useEffect, useMemo, useRef, useState } from 'react';
import { CubeCanvas } from '@/components/CubeCanvas';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTurnAnimator } from '@/hooks/useTurnAnimator';
import { getCase, getLesson, learnCases, learnLessons, type LearnCase } from '@/learn/data';
import { caseSequence, executeCase } from '@/learn/engine';
import { locateCubie } from '@/learn/cubies';
import type { LearnProgress } from '@/learn/progress';
import { setPwaSolutionPlaying } from '@/pwaBusy';
import { caseCheckpoints } from './checkpoints';
import { describeMove, describePiece, describeSlot, holdingText, repetitionNote } from './copy';
import { createLessonPlayer } from './lessonPlayer';
import { PracticeBoard } from './PracticeBoard';

type Props = {
  lessonId: string;
  progress: LearnProgress;
  onBack: () => void;
  onSelectCase: (caseId: string) => void;
  onPracticeSuccess: () => void;
  onOpenLesson: (lessonId: string) => void;
};

function casesFor(lessonId: string) {
  return learnCases.filter(item => item.lessonId === lessonId);
}

function defaultCase(lessonId: string, progress: LearnProgress) {
  const list = casesFor(lessonId);
  return list.find(item => item.id === progress.currentCaseId) ?? list[0];
}

function layerPitch(layerId: string) {
  return layerId === '1' ? -0.48 : 0.48;
}

export function LessonScreen({ lessonId, progress, onBack, onSelectCase, onPracticeSuccess, onOpenLesson }: Props) {
  const lesson = getLesson(lessonId);
  const cases = casesFor(lessonId);
  const [caseId, setCaseId] = useState(() => defaultCase(lessonId, progress)?.id ?? '');
  const learnCase = getCase(caseId) ?? cases[0];
  const sequence = learnCase ? caseSequence(learnCase) : '';
  const goalState = learnCase ? executeCase(learnCase).state : '';
  const pitch = layerPitch(lesson?.layerId ?? '1');

  const speedRef = useRef(450);
  const [speed, setSpeed] = useState('450');
  const [, bump] = useState(0);
  const onSelectCaseRef = useRef(onSelectCase);
  onSelectCaseRef.current = onSelectCase;
  const animRef = useRef<{ state: string; move: string | null; fraction: number } | null>(null);
  const animator = useTurnAnimator((state, move, fraction) => {
    animRef.current = { state, move, fraction };
    bump(n => n + 1);
  });
  const player = useMemo(
    () =>
      createLessonPlayer({
        draw: (state, move, fraction) => {
          animRef.current = { state, move, fraction };
          bump(n => n + 1);
        },
        getSpeed: () => speedRef.current,
        onChange: () => bump(n => n + 1),
        animator,
        defaultPitch: pitch,
      }),
    [animator, pitch],
  );

  useEffect(() => {
    if (!learnCase) return;
    player.select(learnCase.initial, sequence, pitch);
    animRef.current = null;
    onSelectCaseRef.current(learnCase.id);
  }, [learnCase, sequence, pitch, player]);

  useEffect(() => {
    const onHide = () => player.stop();
    window.addEventListener('pagehide', onHide);
    return () => {
      window.removeEventListener('pagehide', onHide);
      player.stop();
    };
  }, [player]);

  const snap = player.snapshot();
  useEffect(() => {
    setPwaSolutionPlaying(!!snap.playing);
    return () => setPwaSolutionPlaying(false);
  }, [snap.playing]);

  if (!lesson || !learnCase) {
    return (
      <section className="page">
        <Button className="min-h-11" variant="outline" onClick={onBack}>
          Về trang học
        </Button>
        <p>Không tìm thấy bài học.</p>
      </section>
    );
  }

  const committed = player.committedState() || learnCase.initial;
  const anim = snap.animatorActive ? animRef.current : null;
  const currentMove = snap.activeMove ? snap.alg[snap.activeMove.index] : snap.step < snap.alg.length ? snap.alg[snap.step] : snap.alg[snap.step - 1];
  const checkpoints = caseCheckpoints(learnCase);
  const located = learnCase.targetCubie ? locateCubie(learnCase.initial, learnCase.targetCubie) : null;
  const drag = useRef<[number, number] | null>(null);
  const completed = progress.lessons[lesson.id]?.completed ? 1 : 0;
  const note = repetitionNote(learnCase);
  const lessonIndex = learnLessons.findIndex(item => item.id === lesson.id) + 1;

  const chooseCase = (next: LearnCase) => {
    player.stop();
    setCaseId(next.id);
  };

  return (
    <section className="page lesson-screen" id="lesson-screen" data-lesson={lesson.id} data-case={learnCase.id}>
      <div className="lesson-top">
        <Button className="min-h-11" variant="outline" onClick={() => { player.stop(); onBack(); }}>
          Về trang học
        </Button>
        <p className="lesson-breadcrumb" data-breadcrumb>
          Tầng {lesson.layerId} / Bài {lesson.id}
        </p>
        <p className="learn-progress" data-progress={`${completed}/1`}>
          Tiến độ bài {completed} / 1 · {lessonIndex} / {learnLessons.length} bài
        </p>
      </div>
      <h1>{lesson.title}</h1>
      <p>{lesson.goal}</p>

      <Card className="lesson-section" data-section="goal">
        <h2>1. Mục tiêu</h2>
        <div className="lesson-goal">
          <div className="learn-goal-wrap">
            <CubeCanvas className="learn-goal-cube" state={goalState} pitch={pitch} ariaLabel={`Mục tiêu bài ${lesson.id}`} />
          </div>
          <p>{lesson.goal}</p>
        </div>
      </Card>

      <Card className="lesson-section" data-section="recognition">
        <h2>2. Nhận diện</h2>
        <p>{holdingText()}</p>
        <p>Mặt trên: vàng. Mặt trước: xanh lá.</p>
        <p>{describePiece(learnCase.targetCubie)}</p>
        <p>Khe đích: {describeSlot(learnCase.targetSlot)}</p>
        {located && <p>Viên đang ở vị trí {located.slot.id}.</p>}
        <p>Tình huống: {learnCase.title}</p>
        {learnCase.recognition && <p data-recognition>{learnCase.recognition}</p>}
        <div className="lesson-cases" role="list">
          {cases.map(item => (
            <Button
              key={item.id}
              variant={item.id === learnCase.id ? 'primary' : 'outline'}
              className="min-h-11"
              data-case-option={item.id}
              aria-pressed={item.id === learnCase.id}
              onClick={() => chooseCase(item)}
            >
              {item.title}
              {item.demo ? ' · minh họa' : ''}
            </Button>
          ))}
        </div>
      </Card>

      <Card className="lesson-section" data-section="formula">
        <h2>3. Công thức</h2>
        <div className="tokens" id="learnTokens">
          {snap.alg.map((move, index) => (
            <Button
              key={`${move}-${index}`}
              variant="outline"
              className={'token h-auto min-h-11 min-w-[44px] px-[7px] py-[10px] font-bold ' + (index === (snap.activeMove?.index ?? snap.step - 1) ? 'current' : index < snap.step ? 'passed' : '')}
              data-step={index + 1}
              aria-label={'Xem nước ' + (index + 1) + ': ' + move}
              onClick={() => player.go(index + 1)}
            >
              {move}
            </Button>
          ))}
        </div>
        <p data-step-index>
          Bước {snap.step} / {snap.alg.length}
        </p>
        <p data-move-desc>{currentMove ? describeMove(currentMove) : 'Chưa có nước xoay.'}</p>
        {note && <p className="note">{note}</p>}
        {learnCase.setupMoves && <p>Đưa viên lên trước: {learnCase.setupMoves}</p>}
      </Card>

      <Card className="lesson-section" data-section="simulation">
        <h2>4. Mô phỏng 3D</h2>
        <div className="canvas-wrap learn-canvas-wrap">
          <CubeCanvas
            id="learnCube"
            className="learn-sim-cube"
            state={anim?.state ?? committed}
            yaw={snap.yaw}
            pitch={snap.pitch}
            move={anim?.move ?? null}
            fraction={anim?.fraction ?? 0}
            ariaLabel="Mô phỏng bài học"
            onPointerDown={e => {
              drag.current = [e.clientX, e.clientY];
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={e => {
              if (!drag.current) return;
              const yaw = snap.yaw - (e.clientX - drag.current[0]) * 0.012;
              const nextPitch = Math.max(-1.5, Math.min(1.5, snap.pitch + (e.clientY - drag.current[1]) * 0.012));
              drag.current = [e.clientX, e.clientY];
              player.setView(yaw, nextPitch);
              bump(n => n + 1);
            }}
            onPointerUp={() => {
              drag.current = null;
            }}
            onPointerCancel={() => {
              drag.current = null;
            }}
          />
          <Button
            id="learnViewReset"
            className="view-reset min-h-11"
            title="Đặt lại góc nhìn"
            aria-label="Đặt lại góc nhìn"
            onClick={() => player.resetView(pitch)}
          >
            ↻ Góc nhìn
          </Button>
        </div>
        <p data-demo-state={committed} className="sr-only">
          Trạng thái mô phỏng
        </p>
        <div className="controls flex flex-wrap items-center gap-2">
          <Button className="h-11 min-h-11" id="learnReset" title="Về đầu" aria-label="Về đầu" disabled={snap.step === 0 && !snap.animatorActive} onClick={() => player.reset()}>
            Về đầu
          </Button>
          <Button className="h-11 min-h-11" id="learnPrev" title="Bước trước" aria-label="Bước trước" disabled={snap.animatorActive || snap.step === 0} onClick={() => player.prev()}>
            Bước trước
          </Button>
          <Button className="primary h-11 min-h-11" variant="primary" id="learnPlay" onClick={() => player.playToggle()}>
            {snap.playing ? 'Tạm dừng' : 'Phát'}
          </Button>
          <Button className="h-11 min-h-11" id="learnNext" title="Bước sau" aria-label="Bước sau" disabled={snap.animatorActive || snap.step === snap.alg.length} onClick={() => player.next()}>
            Bước sau
          </Button>
          <Select
            value={speed}
            onValueChange={value => {
              setSpeed(value);
              speedRef.current = Number(value);
            }}
          >
            <SelectTrigger id="learnSpeed" className="h-11 w-24" aria-label="Tốc độ">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="900">0.5×</SelectItem>
              <SelectItem value="450">1×</SelectItem>
              <SelectItem value="230">2×</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <ul className="lesson-checkpoints">
          {checkpoints.map(checkpoint => {
            const reached = checkpoint.reached(committed);
            return (
              <li key={checkpoint.id} data-checkpoint={checkpoint.id} data-reached={reached ? 'true' : 'false'}>
                {reached ? '✓ ' : ''}
                {checkpoint.label}
                {reached ? ' — đã đạt' : ''}
              </li>
            );
          })}
        </ul>
        {learnCase.demo && <p>Ca minh họa chỉ để xem.</p>}
      </Card>

      <Card className="lesson-section" data-section="practice">
        <h2>5. Luyện tập</h2>
        <p>Tự làm trên mô hình. Hoàn thành chỉ được ghi khi mục tiêu đạt trong phần này.</p>
        <PracticeBoard
          key={learnCase.id}
          lessonId={lesson.id}
          initial={learnCase.initial}
          targetCubie={learnCase.targetCubie}
          demo={learnCase.demo}
          pitch={pitch}
          completed={Boolean(progress.lessons[lesson.id]?.completed)}
          hasNext={lessonIndex < learnLessons.length}
          onSuccess={onPracticeSuccess}
          onNext={() => {
            const next = learnLessons[lessonIndex];
            if (next) onOpenLesson(next.id);
          }}
        />
      </Card>
    </section>
  );
}
