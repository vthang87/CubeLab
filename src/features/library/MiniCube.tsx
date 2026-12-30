import { useEffect, useRef } from 'react';
import { drawCubeAnimated } from '@/core/animation';

export function MiniCube({ state, pitch }: { state: string; pitch: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    drawCubeAnimated(canvas, state, 0.65, pitch, null, 0, window.devicePixelRatio || 1);
  }, [state, pitch]);
  return <canvas ref={ref} className="mini" aria-hidden="true" />;
}
