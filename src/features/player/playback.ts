import { apply, inverse, seq } from '@/core/cube';
import { createTurnAnimator, type TurnAnimator, type TurnDraw } from '@/core/animator';

export type LibraryCase = { id: string; name: string; alg: string; state: string; stage: string };

export type LibrarySnapshot = {
  current: LibraryCase;
  step: number;
  playing: boolean;
  yaw: number;
  pitch: number;
  custom: boolean;
  activeMove: { move: string; index: number } | null;
  animatorActive: boolean;
};

export function createLibraryPlayer(opts: {
  draw: TurnDraw;
  getSpeed: () => number;
  onChange: () => void;
  animator?: TurnAnimator;
}) {
  let current: LibraryCase = { id: '', name: '', alg: '', state: '', stage: 'cross' };
  let step = 0,
    playing = false,
    timer: ReturnType<typeof setTimeout> | null = null,
    yaw = 0.65,
    pitch = 0.48,
    custom = false,
    libraryActiveMove: { move: string; index: number } | null = null;
  const libraryAnimator = opts.animator ?? createTurnAnimator({ draw: opts.draw });

  const snapshot = (): LibrarySnapshot => ({
    current,
    step,
    playing,
    yaw,
    pitch,
    custom,
    activeMove: libraryActiveMove,
    animatorActive: libraryAnimator.active,
  });

  function stop() {
    playing = false;
    if (timer) clearTimeout(timer);
    timer = null;
    libraryAnimator.cancel();
    libraryActiveMove = null;
    opts.onChange();
  }

  function select(c: LibraryCase) {
    stop();
    current = c;
    custom = c.stage === 'custom';
    step = 0;
    yaw = 0.65;
    pitch = c.stage === 'cross' ? -0.48 : 0.48;
    opts.onChange();
  }

  function scheduleLibrary() {
    if (playing) timer = setTimeout(tick, Math.max(70, opts.getSpeed() * 0.22));
  }

  function tick() {
    if (!playing) return;
    if (step >= seq(current.alg).length) {
      stop();
      return;
    }
    libraryStep(1);
  }

  function libraryStep(dir: number) {
    if (libraryAnimator.active) return;
    const a = seq(current.alg),
      n = step + dir;
    if (n < 0 || n > a.length) return;
    const m = dir === 1 ? a[step] : inverse([a[step - 1]])[0],
      s = apply(current.state, a.slice(0, step));
    const dur = opts.getSpeed() * (m.endsWith('2') ? 1.25 : 1) * 0.78;
    libraryActiveMove = { move: m, index: dir > 0 ? step : step - 1 };
    libraryAnimator.start(s, m, dur, () => {
      step = n;
      libraryActiveMove = null;
      if (step === a.length) playing = false;
      opts.onChange();
      scheduleLibrary();
    });
    opts.onChange();
  }

  function go(n: number) {
    stop();
    step = Math.max(0, Math.min(seq(current.alg).length, n));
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
    if (!libraryAnimator.active && step === seq(current.alg).length) {
      step = 0;
    }
    playing = true;
    opts.onChange();
    if (!libraryAnimator.active) tick();
  }

  function prev() {
    if (libraryAnimator.active) return;
    stop();
    libraryStep(-1);
  }

  function next() {
    if (libraryAnimator.active) return;
    stop();
    libraryStep(1);
  }

  function setView(nextYaw: number, nextPitch: number) {
    yaw = nextYaw;
    pitch = nextPitch;
  }

  function resetView(stage: string) {
    yaw = 0.65;
    pitch = stage === 'cross' ? -0.48 : 0.48;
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
    end: () => go(seq(current.alg).length),
    libraryStep,
    setView,
    resetView,
    get animator(): TurnAnimator {
      return libraryAnimator;
    },
    committedState() {
      return apply(current.state, seq(current.alg).slice(0, step));
    },
  };
}

export type SolutionMove = { move: string; stage: string };
export type SolutionSnapshot = {
  scanInitial: string;
  solutionSwap: boolean;
  solutionParts: { name: string; alg: string; state: string }[];
  solutionMoves: SolutionMove[];
  solutionStates: string[];
  solutionStep: number;
  solutionYaw: number;
  solutionPitch: number;
  solutionPlaying: boolean;
  activeSolutionMove: { move: string; stage: string; index: number } | null;
  animatorActive: boolean;
};

export function createSolutionPlayer(opts: {
  draw: TurnDraw;
  getSpeed: () => number;
  onChange: () => void;
  animator?: TurnAnimator;
}) {
  let scanInitial = '',
    solutionSwap = false,
    solutionParts: { name: string; alg: string; state: string }[] = [],
    solutionMoves: SolutionMove[] = [],
    solutionStates: string[] = [],
    solutionStep = 0,
    solutionYaw = 0.65,
    solutionPitch = 0.48,
    solutionPlaying = false,
    solutionTimer: ReturnType<typeof setTimeout> | null = null,
    activeSolutionMove: { move: string; stage: string; index: number } | null = null;
  const solutionAnimator = opts.animator ?? createTurnAnimator({ draw: opts.draw });

  const snapshot = (): SolutionSnapshot => ({
    scanInitial,
    solutionSwap,
    solutionParts,
    solutionMoves,
    solutionStates,
    solutionStep,
    solutionYaw,
    solutionPitch,
    solutionPlaying,
    activeSolutionMove,
    animatorActive: solutionAnimator.active,
  });

  function stopSolution(cancel = true) {
    solutionPlaying = false;
    if (solutionTimer) clearTimeout(solutionTimer);
    solutionTimer = null;
    if (cancel) {
      solutionAnimator.cancel();
      activeSolutionMove = null;
    }
    opts.onChange();
  }

  function openSolution(c: { state: string; parts: { name: string; alg: string; state: string }[]; swap: boolean; rot: number[] }) {
    stopSolution();
    scanInitial = c.state;
    solutionSwap = c.swap;
    solutionParts = c.parts;
    solutionMoves = solutionParts.flatMap(p => seq(p.alg).map(m => ({ move: m, stage: p.name })));
    solutionStep = 0;
    solutionYaw = 0.65;
    solutionPitch = 0.48;
    solutionStates = [scanInitial];
    for (const item of solutionMoves) solutionStates.push(apply(solutionStates.at(-1)!, [item.move]));
    opts.onChange();
  }

  function scheduleSolution() {
    if (solutionPlaying && solutionStep < solutionMoves.length)
      solutionTimer = setTimeout(() => {
        solutionTimer = null;
        tickSolution();
      }, Math.max(80, 420 / opts.getSpeed()));
  }

  function animateSolutionStep(direction: number, onDone?: () => void) {
    if (solutionAnimator.active || !solutionStates.length) return false;
    const next = solutionStep + direction;
    if (next < 0 || next > solutionMoves.length) return false;
    const index = direction > 0 ? solutionStep : solutionStep - 1,
      item = solutionMoves[index],
      m = direction > 0 ? item.move : inverse([item.move])[0];
    activeSolutionMove = { move: m, stage: item.stage, index };
    const duration = (540 * (m.endsWith('2') ? 1.35 : 1)) / opts.getSpeed();
    solutionAnimator.start(solutionStates[solutionStep], m, duration, () => {
      solutionStep = next;
      activeSolutionMove = null;
      if (solutionStep === solutionMoves.length) stopSolution(false);
      opts.onChange();
      onDone?.();
    });
    opts.onChange();
    return true;
  }

  function tickSolution() {
    if (!solutionPlaying) return;
    if (solutionStep === solutionMoves.length) {
      stopSolution(false);
      return;
    }
    animateSolutionStep(1, scheduleSolution);
  }

  function playToggle() {
    if (solutionPlaying) {
      stopSolution(false);
      return;
    }
    if (solutionStep === solutionMoves.length) {
      solutionStep = 0;
    }
    solutionPlaying = true;
    opts.onChange();
    if (!solutionAnimator.active) tickSolution();
  }

  function next() {
    if (solutionAnimator.active) return;
    stopSolution(false);
    animateSolutionStep(1, scheduleSolution);
  }

  function prev() {
    if (solutionAnimator.active) return;
    stopSolution(false);
    animateSolutionStep(-1, scheduleSolution);
  }

  function reset() {
    stopSolution();
    solutionStep = 0;
    opts.onChange();
  }

  function jump(index: number) {
    stopSolution();
    solutionStep = index;
    opts.onChange();
  }

  function setView(yaw: number, pitch: number) {
    solutionYaw = yaw;
    solutionPitch = pitch;
  }

  function resetView() {
    solutionYaw = 0.65;
    solutionPitch = 0.48;
    opts.onChange();
  }

  return {
    snapshot,
    openSolution,
    stopSolution,
    playToggle,
    next,
    prev,
    reset,
    jump,
    setView,
    resetView,
    get animator() {
      return solutionAnimator;
    },
  };
}
