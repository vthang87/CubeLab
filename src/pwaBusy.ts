type Listener = () => void;

let cameraOn = false;
let solutionPlaying = false;
const listeners = new Set<Listener>();

function emit() {
  listeners.forEach(fn => fn());
}

export function setPwaCameraOn(on: boolean) {
  if (cameraOn === on) return;
  cameraOn = on;
  emit();
}

export function setPwaSolutionPlaying(on: boolean) {
  if (solutionPlaying === on) return;
  solutionPlaying = on;
  emit();
}

export function isPwaReloadBlocked() {
  return cameraOn || solutionPlaying;
}

export function subscribePwaBusy(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
