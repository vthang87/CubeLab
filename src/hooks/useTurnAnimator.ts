import { useEffect, useRef } from 'react';
import { createTurnAnimator, type TurnAnimator, type TurnDraw } from '@/core/animator';

export function useTurnAnimator(draw: TurnDraw) {
  const drawRef = useRef(draw);
  drawRef.current = draw;
  const animatorRef = useRef<TurnAnimator | null>(null);
  if (!animatorRef.current) {
    animatorRef.current = createTurnAnimator({
      draw: (state, move, progress) => drawRef.current(state, move, progress),
    });
  }
  useEffect(() => {
    return () => animatorRef.current?.cancel();
  }, []);
  return animatorRef.current;
}
