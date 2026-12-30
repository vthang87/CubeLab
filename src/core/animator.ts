export type TurnDraw = (state: string, move: string | null, progress: number) => void;

export type TurnAnimator = {
  start: (state: string, move: string, duration: number, done?: () => void) => void;
  cancel: () => void;
  redraw: () => void;
  readonly active: boolean;
};

type Frame = { state: string; move: string; progress: number };

// Animation engine: state is committed exactly once after a completed turn.
// Cancellation invalidates any scheduled callback and returns to the last committed state.
export function createTurnAnimator({ draw, onComplete }: { draw: TurnDraw; onComplete?: () => void }): TurnAnimator {
  let raf = 0,
    run = 0,
    frame: Frame | null = null;
  const cancel = () => {
    run++;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    frame = null;
  };
  const redraw = () => {
    if (frame) draw(frame.state, frame.move, frame.progress);
  };
  function start(state: string, move: string, duration: number, done?: () => void) {
    cancel();
    const generation = run;
    const begin = performance.now();
    frame = { state, move, progress: 0 };
    const render = (t: number) => {
      if (generation !== run) return;
      const raw = Math.min(1, Math.max(0, (t - begin) / Math.max(1, duration))),
        p = raw * raw * (3 - 2 * raw);
      frame!.progress = p;
      draw(state, move, p);
      if (raw < 1) raf = requestAnimationFrame(render);
      else {
        raf = 0;
        frame = null;
        onComplete?.();
        done?.();
      }
    };
    draw(state, move, 0);
    raf = requestAnimationFrame(render);
  }
  return {
    start,
    cancel,
    redraw,
    get active() {
      return !!frame;
    },
  };
}
