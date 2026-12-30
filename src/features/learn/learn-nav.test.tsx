/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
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

describe('learn-first navigation', () => {
  beforeEach(() => {
    mockCanvas();
    Object.defineProperty(window, 'localStorage', { value: memoryStorage(), configurable: true });
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: vi.fn() }, configurable: true });
    HTMLElement.prototype.scrollIntoView = vi.fn();
    HTMLElement.prototype.hasPointerCapture = vi.fn(() => false);
    HTMLElement.prototype.setPointerCapture = vi.fn();
    HTMLElement.prototype.releasePointerCapture = vi.fn();
    window.history.replaceState({}, '', '/');
  });

  afterEach(() => {
    cleanup();
    window.history.replaceState({}, '', '/');
  });

  it('opens Nâng cao → Giải tự động with a ?scan= value loaded', () => {
    window.history.replaceState({}, '', '/?scan=' + UNIQUE_SCAN);
    render(<App />);
    expect(screen.getByRole('tab', { name: 'Nâng cao' }).getAttribute('data-state')).toBe('active');
    expect(screen.getByRole('tab', { name: 'Giải tự động' }).getAttribute('data-state')).toBe('active');
    expect(screen.getByText('6 / 6 mặt đã lưu')).toBeTruthy();
  });

  it('renders v6 content on every Nâng cao sub-tab', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('tab', { name: 'Nâng cao' }));

    await user.click(screen.getByRole('tab', { name: 'Giải tự động' }));
    expect(screen.getByRole('button', { name: 'Sao chép mã' })).toBeTruthy();

    await user.click(screen.getByRole('tab', { name: 'Thư viện CFOP' }));
    expect(document.getElementById('viewer')).toBeTruthy();
    expect(document.querySelector('[data-stage="cross"]')).toBeTruthy();

    await user.click(screen.getByRole('tab', { name: 'Luyện tập' }));
    expect(document.getElementById('practiceStage')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Chọn trường hợp' })).toBeTruthy();

    await user.click(screen.getByRole('tab', { name: 'Ký hiệu' }));
    expect(screen.getByText('Ký hiệu xoay')).toBeTruthy();
  });
});
