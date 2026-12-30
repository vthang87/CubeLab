/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '@/App';
import { emptyScanColors } from './scanLogic';
import { SCAN_STORAGE_KEY, serializeScanState } from './scanStorage';

const STORED_SCAN_COLORS = (() => {
  const colors = emptyScanColors();
  colors.F = ['F', 'F', 'F', 'F', 'F', 'F', 'F', 'F', 'F'];
  colors.R = ['R', 'R', 'R', 'R', 'R', 'R', 'R', 'R', 'R'];
  return colors;
})();

const URL_SCAN = 'FFDFFUFFFRRUBRRURRBRRBBBBBBBLLLLLLLLUULUUFUUFDDRDDDDDD';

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

function memoryStorage(initial: Record<string, string> = {}) {
  const store = new Map<string, string>(Object.entries(initial));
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

describe('scan persistence UI', () => {
  beforeEach(() => {
    mockCanvas();
    Object.defineProperty(navigator, 'mediaDevices', {
      value: { getUserMedia: vi.fn() },
      configurable: true,
    });
    window.history.replaceState({}, '', '/');
  });

  afterEach(() => {
    cleanup();
    window.history.replaceState({}, '', '/');
  });

  it('restores stored scan state on mount', async () => {
    const stored = serializeScanState({
      scanColors: STORED_SCAN_COLORS,
      savedFaces: new Set(['F']),
      scanFace: 'R',
      manualEdits: {},
      scanRaw: {},
    });
    Object.defineProperty(window, 'localStorage', {
      value: memoryStorage({ [SCAN_STORAGE_KEY]: JSON.stringify(stored) }),
      configurable: true,
    });
    render(<App />);
    await userEvent.setup().click(screen.getByRole('tab', { name: 'Nâng cao' }));
    await userEvent.setup().click(screen.getByRole('tab', { name: 'Giải tự động' }));
    expect(screen.getByText('1 / 6 mặt đã lưu')).toBeTruthy();
    expect(document.getElementById('scanFaceTitle')?.textContent).toBe('Mặt đỏ');
    expect(screen.getByText('Đã khôi phục dữ liệu quét đã lưu trên thiết bị.')).toBeTruthy();
  });

  it('ignores corrupt stored JSON without crashing', async () => {
    Object.defineProperty(window, 'localStorage', {
      value: memoryStorage({ [SCAN_STORAGE_KEY]: '{broken' }),
      configurable: true,
    });
    render(<App />);
    await userEvent.setup().click(screen.getByRole('tab', { name: 'Nâng cao' }));
    await userEvent.setup().click(screen.getByRole('tab', { name: 'Giải tự động' }));
    expect(screen.getByText('0 / 6 mặt đã lưu')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Giải khối Rubik của bạn' })).toBeTruthy();
  });

  it('lets ?scan= override stored state and rewrite storage', async () => {
    const stored = serializeScanState({
      scanColors: STORED_SCAN_COLORS,
      savedFaces: new Set(['F']),
      scanFace: 'R',
      manualEdits: {},
      scanRaw: {},
    });
    const storage = memoryStorage({ [SCAN_STORAGE_KEY]: JSON.stringify(stored) });
    Object.defineProperty(window, 'localStorage', { value: storage, configurable: true });
    window.history.replaceState({}, '', '/?scan=' + URL_SCAN);
    render(<App />);
    expect(screen.getByText('6 / 6 mặt đã lưu')).toBeTruthy();
    expect(screen.getByText('Đã nạp dữ liệu 6 mặt từ liên kết. Kiểm tra rồi tính lời giải.')).toBeTruthy();
    await waitFor(() => {
      const raw = storage.getItem(SCAN_STORAGE_KEY);
      expect(raw).toBeTruthy();
      const parsed = JSON.parse(raw!);
      expect(parsed.savedFaces).toHaveLength(6);
      expect(parsed.scanColors.F.join('')).toBe(URL_SCAN.slice(0, 9));
    });
  });

  it('clears storage from the dedicated button', async () => {
    const stored = serializeScanState({
      scanColors: STORED_SCAN_COLORS,
      savedFaces: new Set(['F']),
      scanFace: 'F',
      manualEdits: {},
      scanRaw: {},
    });
    const storage = memoryStorage({ [SCAN_STORAGE_KEY]: JSON.stringify(stored) });
    Object.defineProperty(window, 'localStorage', { value: storage, configurable: true });
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('tab', { name: 'Nâng cao' }));
    await user.click(screen.getByRole('tab', { name: 'Giải tự động' }));
    await user.click(screen.getByRole('button', { name: 'Xoá dữ liệu quét' }));
    expect(screen.getByText('0 / 6 mặt đã lưu')).toBeTruthy();
    await waitFor(() => expect(storage.getItem(SCAN_STORAGE_KEY)).toBeNull(), { timeout: 1000 });
  });
});
