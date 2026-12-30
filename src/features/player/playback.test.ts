import { describe, expect, it } from 'vitest';
import { apply, seq, solved } from '@/core/cube';
import { solveCFOP } from '@/core/solver';
import { installFakeClock } from '@/test/clock';
import { createLibraryPlayer, createSolutionPlayer } from './playback';

describe('solver playback parity', () => {
  it('covers manual forward/reverse, pause, resume, reset, autoplay, and back cancellation', () => {
    const clock = installFakeClock();
    try {
      const testAlg = "R U F2 L' B R2 D U2";
      const scanState = apply(solved, seq(testAlg));
      const parts = solveCFOP(scanState);
      expect(parts.at(-1)!.state).toBe(solved);
      const player = createSolutionPlayer({ draw: () => {}, getSpeed: () => 1, onChange: () => {} });
      player.openSolution({ state: scanState, parts, swap: false, rot: [0, 0, 0, 0, 0, 0] });
      expect(player.snapshot().solutionStates.at(-1)).toBe(solved);

      player.next();
      expect(player.snapshot().solutionStep).toBe(0);
      clock.advance(1000);
      expect(player.snapshot().solutionStep).toBe(1);

      player.prev();
      clock.advance(1000);
      expect(player.snapshot().solutionStep).toBe(0);
      expect(player.snapshot().solutionStates[player.snapshot().solutionStep]).toBe(scanState);

      player.playToggle();
      clock.advance(200);
      player.playToggle();
      clock.advance(1000);
      expect(player.snapshot().solutionStep).toBe(1);
      clock.advance(1000);
      expect(player.snapshot().solutionStep).toBe(1);

      player.playToggle();
      clock.advance(100);
      player.playToggle();
      player.playToggle();
      clock.advance(1000);
      expect(player.snapshot().solutionPlaying).toBe(true);
      expect(player.snapshot().solutionStep).toBeGreaterThanOrEqual(2);

      player.reset();
      clock.advance(10000);
      expect(player.snapshot().solutionStep).toBe(0);
      expect(player.snapshot().solutionPlaying).toBe(false);
      expect(player.animator.active).toBe(false);

      player.playToggle();
      for (let i = 0; i < 4000 && player.snapshot().solutionPlaying; i++) clock.advance(100);
      expect(player.snapshot().solutionStep).toBe(player.snapshot().solutionMoves.length);
      expect(player.snapshot().solutionPlaying).toBe(false);
      expect(player.snapshot().solutionStates[player.snapshot().solutionStep]).toBe(solved);

      player.playToggle();
      clock.advance(100);
      player.stopSolution();
      clock.advance(10000);
      expect(player.snapshot().solutionStep).toBe(0);
      expect(player.animator.active).toBe(false);
    } finally {
      clock.restore();
    }
  });
});

describe('library playback parity', () => {
  it('plays, pauses, resumes, steps back, and resets', () => {
    const clock = installFakeClock();
    try {
      const player = createLibraryPlayer({ draw: () => {}, getSpeed: () => 450, onChange: () => {} });
      player.select({ id: 'test', state: apply(solved, ['R', 'U']), alg: "U' R'", stage: 'custom', name: 'Test' });
      player.playToggle();
      clock.advance(100);
      player.playToggle();
      clock.advance(1000);
      expect(player.snapshot().step).toBe(1);
      clock.advance(1000);
      expect(player.snapshot().step).toBe(1);
      player.playToggle();
      clock.advance(1000);
      expect(player.snapshot().step).toBe(2);
      expect(player.snapshot().playing).toBe(false);
      player.prev();
      clock.advance(1000);
      expect(player.snapshot().step).toBe(1);
      player.reset();
      expect(player.snapshot().step).toBe(0);
    } finally {
      clock.restore();
    }
  });
});
