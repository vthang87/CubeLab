/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { apply, seq, solved } from '@/core/cube';
import { solveCFOP } from '@/core/solver';
import { emptyScanColors, gridIndices, scanOrder, type ScanColors } from '@/features/scanner/scanLogic';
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

function scanFromState(state: string) {
  const scanColors: ScanColors = emptyScanColors();
  for (const f of scanOrder) scanColors[f] = gridIndices(f).map(i => state[i] as typeof f);
  return scanOrder.map(f => scanColors[f].join('')).join('');
}

function stepText() {
  return document.getElementById('solveStep')?.textContent ?? '';
}

async function advance(ms: number) {
  await act(async () => {
    vi.advanceTimersByTime(ms);
  });
}

describe('leaving the scan page during solution autoplay', () => {
  beforeEach(() => {
    mockCanvas();
    Object.defineProperty(window, 'localStorage', {
      value: { getItem: () => null, setItem() {} },
      configurable: true,
    });
    const scramble = "R U R' U'";
    const state = apply(solved, seq(scramble));
    expect(solveCFOP(state).at(-1)!.state).toBe(solved);
    window.history.replaceState({}, '', '/?scan=' + scanFromState(state));
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    window.history.replaceState({}, '', '/');
  });

  it('stops playback and keeps the step index after switching tabs', async () => {
    vi.useFakeTimers();
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Tính lời giải CFOP' }));
    await advance(50);
    expect(screen.getByText('LỜI GIẢI CFOP')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '▶ Tự chạy' }));
    await advance(120);
    const before = stepText();
    fireEvent.click(screen.getByRole('tab', { name: 'Thư viện CFOP' }));
    const afterSwitch = stepText();
    await advance(10000);
    expect(stepText()).toBe(afterSwitch);
    expect(afterSwitch).toBe(before);
    expect(screen.getByRole('button', { name: '▶ Tự chạy' })).toBeTruthy();
  });
});
