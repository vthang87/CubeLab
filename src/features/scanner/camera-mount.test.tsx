/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import App from '@/App';

describe('camera permission', () => {
  const getUserMedia = vi.fn();

  beforeEach(() => {
    HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
      setTransform() {},
      clearRect() {},
      beginPath() {},
      moveTo() {},
      lineTo() {},
      closePath() {},
      fill() {},
    })) as unknown as typeof HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(window, 'localStorage', {
      value: { getItem: () => null, setItem() {} },
      configurable: true,
    });
    Object.defineProperty(navigator, 'mediaDevices', {
      value: { getUserMedia },
      configurable: true,
    });
    getUserMedia.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it('does not request the camera on mount', () => {
    render(<App />);
    expect(getUserMedia).not.toHaveBeenCalled();
  });
});
