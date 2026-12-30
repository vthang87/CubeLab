/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '@/App';

const UNIQUE_SCAN = 'FFDFFUFFFRRUBRRURRBRRBBBBBBBLLLLLLLLUULUUFUUFDDRDDDDDD';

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

describe('opening a solution stops the camera', () => {
  const track = { stop: vi.fn(), kind: 'video', readyState: 'live' };
  const stream = { getTracks: () => [track] } as unknown as MediaStream;
  const getUserMedia = vi.fn(async () => stream);

  beforeEach(() => {
    mockCanvas();
    track.stop.mockReset();
    track.readyState = 'live';
    track.stop.mockImplementation(() => {
      track.readyState = 'ended';
    });
    HTMLMediaElement.prototype.play = vi.fn(() => Promise.resolve()) as unknown as typeof HTMLMediaElement.prototype.play;
    Object.defineProperty(window, 'localStorage', {
      value: { getItem: () => null, setItem() {} },
      configurable: true,
    });
    Object.defineProperty(navigator, 'mediaDevices', {
      value: { getUserMedia },
      configurable: true,
    });
    getUserMedia.mockClear();
    window.history.replaceState({}, '', '/?scan=' + UNIQUE_SCAN);
  });

  afterEach(() => {
    cleanup();
    window.history.replaceState({}, '', '/');
  });

  it('stops all camera tracks when the solution view opens', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Bật camera' }));
    await waitFor(() => expect((screen.getByRole('button', { name: 'Tắt camera' }) as HTMLButtonElement).disabled).toBe(false));
    expect(track.readyState).toBe('live');
    await user.click(screen.getByRole('button', { name: 'Tính lời giải CFOP' }));
    await waitFor(() => expect(screen.getByText('LỜI GIẢI CFOP')).toBeTruthy());
    expect(track.stop).toHaveBeenCalled();
    expect(track.readyState).toBe('ended');
  });
});
