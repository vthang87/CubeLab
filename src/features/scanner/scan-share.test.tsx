/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '@/App';
import { encodeScan } from './scanCodec';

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

describe('scan copy and paste', () => {
  beforeEach(() => {
    mockCanvas();
    Object.defineProperty(window, 'localStorage', { value: memoryStorage(), configurable: true });
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: vi.fn() }, configurable: true });
    window.history.replaceState({}, '', '/');
  });

  afterEach(() => {
    cleanup();
    window.history.replaceState({}, '', '/');
  });

  it('disables copy buttons until all 6 faces are complete', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('tab', { name: 'Nâng cao' }));
    await user.click(screen.getByRole('tab', { name: 'Giải tự động' }));
    expect((screen.getByRole('button', { name: 'Sao chép mã' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'Sao chép liên kết' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('Cần quét đủ 6 mặt')).toBeTruthy();
  });

  it('opens a manual-copy dialog when the clipboard write fails', async () => {
    window.history.replaceState({}, '', '/?scan=' + UNIQUE_SCAN);
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn(async () => Promise.reject(new Error('denied'))) },
      configurable: true,
    });
    render(<App />);
    expect(screen.getByText('6 / 6 mặt đã lưu')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Sao chép mã' }));
    expect(await screen.findByRole('dialog')).toBeTruthy();
    expect(screen.getByText('Sao chép thủ công')).toBeTruthy();
    expect((document.getElementById('manualCopyScan') as HTMLTextAreaElement).value).toBe(UNIQUE_SCAN);
  });

  it('loads a pasted base64url scan through the same parser', async () => {
    const encoded = encodeScan(UNIQUE_SCAN);
    expect(encoded.ok).toBe(true);
    if (!encoded.ok) return;
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('tab', { name: 'Nâng cao' }));
    await user.click(screen.getByRole('tab', { name: 'Giải tự động' }));
    await user.type(screen.getByLabelText('Dán mã hoặc liên kết quét'), encoded.code);
    await user.click(screen.getByRole('button', { name: 'Nạp mã' }));
    await waitFor(() => expect(screen.getByText('6 / 6 mặt đã lưu')).toBeTruthy());
    expect(screen.getByText('Đã nạp dữ liệu 6 mặt từ liên kết. Kiểm tra rồi tính lời giải.')).toBeTruthy();
  });
});
