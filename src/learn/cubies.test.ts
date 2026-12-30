import { describe, expect, it } from 'vitest';
import { apply, solved, turn } from '@/core/cube';
import { cubieAt, cubieSlots, locateCubie, trackCubie } from './cubies';

describe('cubie tracking', () => {
  it('identifies the DFR corner by color on the solved cube', () => {
    const located = locateCubie(solved, ['D', 'F', 'R']);
    expect(located?.id).toBe('DFR');
    expect(located?.slot.id).toBe('1,-1,1');
  });

  it('follows a cubie by color identity after turns', () => {
    const after = turn(solved, 'R');
    const located = locateCubie(after, ['D', 'F', 'R']);
    expect(located?.slot.id).not.toBe('1,-1,1');
    expect(located?.id).toBe('DFR');
    const restored = locateCubie(turn(after, "R'"), ['D', 'R', 'F']);
    expect(restored?.slot.id).toBe('1,-1,1');
  });

  it('tracks a target cubie across a sequence of states', () => {
    const states = [solved, apply(solved, 'R'), apply(solved, "R U")];
    const track = trackCubie(states, ['F', 'R']);
    expect(track.every(item => item?.id === 'FR')).toBe(true);
    expect(track[0]?.slot.id).toBe('1,0,1');
    expect(cubieAt(solved, '0,1,0')?.id).toBe('U');
    expect(cubieSlots.filter(slot => slot.kind === 'corner')).toHaveLength(8);
  });
});
