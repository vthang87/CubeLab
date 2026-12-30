/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '@/App';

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

function memoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
  };
}

describe('learn home', () => {
  beforeEach(() => {
    mockCanvas();
    Object.defineProperty(window, 'localStorage', { value: memoryStorage(), configurable: true });
    window.history.replaceState({}, '', '/');
  });

  afterEach(() => {
    cleanup();
    window.history.replaceState({}, '', '/');
  });

  it('shows exactly three layer cards on the default route', () => {
    render(<App />);
    expect(screen.getByRole('tab', { name: 'Học Rubik' }).getAttribute('data-state')).toBe('active');
    const cards = document.querySelectorAll('[data-layer]');
    expect(cards).toHaveLength(3);
    expect(screen.getByText('Tầng 1 trắng')).toBeTruthy();
    expect(screen.getByText('Tầng 2 hai tầng dưới')).toBeTruthy();
    expect(screen.getByText('Tầng 3 hoàn thiện — bắt đầu bằng chữ thập vàng')).toBeTruthy();
    expect(screen.queryByText(/F2L|OLL|PLL/)).toBeNull();
  });

  it('opens any lesson from a layer list', async () => {
    const user = userEvent.setup();
    render(<App />);
    const layer = document.querySelector('[data-layer="1"]')!;
    await user.click(layer.querySelector('button')!);
    expect(document.querySelector('[data-lesson="1.1"]')).toBeTruthy();
    expect(document.querySelector('[data-lesson="1.3"]')).toBeTruthy();
  });
});
