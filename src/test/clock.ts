export function installFakeClock() {
  let now = 0,
    id = 0;
  const raf = new Map<number, FrameRequestCallback>();
  const timers = new Map<number, { fn: () => void; at: number }>();
  const original = {
    raf: globalThis.requestAnimationFrame,
    caf: globalThis.cancelAnimationFrame,
    sto: globalThis.setTimeout,
    cto: globalThis.clearTimeout,
    perf: globalThis.performance,
  };

  globalThis.requestAnimationFrame = ((fn: FrameRequestCallback) => {
    raf.set(++id, fn);
    return id;
  }) as typeof requestAnimationFrame;
  globalThis.cancelAnimationFrame = ((i: number) => {
    raf.delete(i);
  }) as typeof cancelAnimationFrame;
  globalThis.setTimeout = ((fn: TimerHandler, delay?: number) => {
    const handle = ++id;
    timers.set(handle, { fn: fn as () => void, at: now + (delay ?? 0) });
    return handle as unknown as ReturnType<typeof setTimeout>;
  }) as typeof setTimeout;
  globalThis.clearTimeout = ((i: number) => {
    timers.delete(i);
  }) as typeof clearTimeout;
  Object.defineProperty(globalThis, 'performance', { value: { now: () => now }, configurable: true });

  return {
    advance(ms = 16) {
      now += ms;
      const pending = [...raf.values()];
      raf.clear();
      for (const f of pending) f(now);
      for (const [i, t] of [...timers]) if (t.at <= now && timers.delete(i)) t.fn();
    },
    restore() {
      globalThis.requestAnimationFrame = original.raf;
      globalThis.cancelAnimationFrame = original.caf;
      globalThis.setTimeout = original.sto;
      globalThis.clearTimeout = original.cto;
      Object.defineProperty(globalThis, 'performance', { value: original.perf, configurable: true });
    },
  };
}
