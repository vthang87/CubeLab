import { useEffect, useRef, type PointerEvent } from 'react';
import { drawCubeAnimated } from '@/core/animation';

type CubeCanvasProps = {
  id?: string;
  state: string;
  yaw?: number;
  pitch?: number;
  move?: string | null;
  fraction?: number;
  ariaLabel?: string;
  className?: string;
  onPointerDown?: (e: PointerEvent<HTMLCanvasElement>) => void;
  onPointerMove?: (e: PointerEvent<HTMLCanvasElement>) => void;
  onPointerUp?: (e: PointerEvent<HTMLCanvasElement>) => void;
  onPointerCancel?: (e: PointerEvent<HTMLCanvasElement>) => void;
};

export function CubeCanvas({
  id,
  state,
  yaw = 0.65,
  pitch = 0.48,
  move = null,
  fraction = 0,
  ariaLabel = 'Mô hình Rubik 3D',
  className,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
}: CubeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef({ state, yaw, pitch, move, fraction });
  frameRef.current = { state, yaw, pitch, move, fraction };

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const frame = frameRef.current;
        drawCubeAnimated(canvas, frame.state, frame.yaw, frame.pitch, frame.move, frame.fraction, window.devicePixelRatio || 1);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      id={id}
      ref={canvasRef}
      className={className}
      aria-label={ariaLabel}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
    />
  );
}
