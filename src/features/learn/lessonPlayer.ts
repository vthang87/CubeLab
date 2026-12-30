import { apply, inverse, seq } from '@/core/cube';
import { createTurnAnimator, type TurnAnimator, type TurnDraw } from '@/core/animator';
import { prefersReducedMotion } from './copy';

export type LessonSnapshot = {
  initial: string;
  alg: string[];
  step: number;
  playing: boolean;
  yaw: number;
  pitch: number;
  activeMove: { move: string; index: number } | null;
  animatorActive: boolean;
};

export function createLessonPlayer(opts: {
  draw: TurnDraw;
  getSpeed: () => number;
  onChange: () => void;
  animator?: TurnAnimator;
  defaultPitch?: number;
}) {
  let initial = '';
  let alg: string[] = [];
  let step = 0;
  let playing = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let yaw = 0.65;
  let pitch = opts.defaultPitch ?? 0.48;
  let activeMove: { move: string; index: number } | null = null;
  const animator = opts.animator ?? createTurnAnimator({ draw: opts.draw });

  const snapshot = (): LessonSnapshot => ({
    initial,
    alg,
    step,
    playing,
    yaw,
    pitch,
    activeMove,
    animatorActive: animator.active,
  });

  function stop() {
    playing = false;
    if (timer) clearTimeout(timer);
    timer = null;
    animator.cancel();
    activeMove = null;
    opts.onChange();
  }

  function select(nextInitial: string, sequence: string, nextPitch = opts.defaultPitch ?? 0.48) {
    stop();
    initial = nextInitial;
    alg = seq(sequence);
    step = 0;
    yaw = 0.65;
    pitch = nextPitch;
    opts.onChange();
  }

  function durationFor(move: string) {
    if (prefersReducedMotion()) return 1;
    return opts.getSpeed() * (move.endsWith('2') ? 1.25 : 1) * 0.78;
  }

  function schedule() {
    if (playing) timer = setTimeout(tick, Math.max(70, opts.getSpeed() * 0.22));
  }

  function tick() {
    if (!playing) return;
    if (step >= alg.length) {
      stop();
      return;
    }
    stepBy(1);
  }

  function stepBy(dir: number) {
    if (animator.active) return;
    const next = step + dir;
    if (next < 0 || next > alg.length) return;
    const move = dir === 1 ? alg[step] : inverse([alg[step - 1]])[0];
    const state = apply(initial, alg.slice(0, step));
    activeMove = { move, index: dir > 0 ? step : step - 1 };
    animator.start(state, move, durationFor(move), () => {
      step = next;
      activeMove = null;
      if (step === alg.length) playing = false;
      opts.onChange();
      schedule();
    });
    opts.onChange();
  }

  function go(n: number) {
    stop();
    step = Math.max(0, Math.min(alg.length, n));
    opts.onChange();
  }

  function playToggle() {
    if (playing) {
      playing = false;
      if (timer) clearTimeout(timer);
      timer = null;
      opts.onChange();
      return;
    }
    if (!animator.active && step === alg.length) step = 0;
    playing = true;
    opts.onChange();
    if (!animator.active) tick();
  }

  function prev() {
    if (animator.active) return;
    stop();
    stepBy(-1);
  }

  function next() {
    if (animator.active) return;
    stop();
    stepBy(1);
  }

  function setView(nextYaw: number, nextPitch: number) {
    yaw = nextYaw;
    pitch = nextPitch;
  }

  function resetView(nextPitch = opts.defaultPitch ?? 0.48) {
    yaw = 0.65;
    pitch = nextPitch;
    opts.onChange();
  }

  return {
    snapshot,
    select,
    stop,
    go,
    playToggle,
    prev,
    next,
    reset: () => go(0),
    end: () => go(alg.length),
    setView,
    resetView,
    get animator() {
      return animator;
    },
    committedState() {
      return initial ? apply(initial, alg.slice(0, step)) : initial;
    },
  };
}
