/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { apply, solved } from '@/core/cube';
import { LibraryViewer } from './LibraryViewer';

function mockCanvas() {
  HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
    setTransform() {},
    clearRect() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    closePath() {},
    fill() {},
  })) as unknown as typeof HTMLCanvasElement.prototype.getContext;
}

describe('player controls', () => {
  beforeEach(() => {
    mockCanvas();
  });
  afterEach(() => {
    cleanup();
  });

  it('exposes play/pause/step/reset controls', async () => {
    const user = userEvent.setup();
    render(
      <LibraryViewer
        current={{ id: 'test', name: 'Test', alg: "U' R'", state: apply(solved, ['R', 'U']), stage: 'custom' }}
        learned={new Set()}
        onMark={() => {}}
      />,
    );
    const play = screen.getByRole('button', { name: '▶ Chạy' });
    const next = screen.getByTitle('Bước sau');
    const prev = screen.getByTitle('Bước trước');
    const reset = screen.getByTitle('Về đầu');
    expect(play).toBeTruthy();
    expect(next).toBeTruthy();
    expect(prev).toBeTruthy();
    expect(reset).toBeTruthy();
    expect(screen.getByText('0 / 2 nước')).toBeTruthy();

    await user.click(next);
    await vi.waitFor(() => expect(screen.getByText('1 / 2 nước')).toBeTruthy(), { timeout: 2000 });

    await user.click(play);
    expect(screen.getByRole('button', { name: '⏸ Tạm dừng' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: '⏸ Tạm dừng' }));
    expect(screen.getByRole('button', { name: '▶ Chạy' })).toBeTruthy();

    await user.click(reset);
    expect(screen.getByText('0 / 2 nước')).toBeTruthy();
  });
});
