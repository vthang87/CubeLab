/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '@/App';
import { getCase } from '@/learn/data';
import { caseSequence } from '@/learn/engine';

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

async function openLesson(user: ReturnType<typeof userEvent.setup>, lessonId: string) {
  const layerId = lessonId.split('.')[0];
  const layer = document.querySelector(`[data-layer="${layerId}"]`)!;
  await user.click(layer.querySelectorAll('button')[0]);
  await user.click(document.querySelector(`[data-lesson="${lessonId}"]`)!);
}

describe('lesson screen', () => {
  beforeEach(() => {
    mockCanvas();
    Object.defineProperty(window, 'localStorage', { value: memoryStorage(), configurable: true });
    HTMLElement.prototype.hasPointerCapture = vi.fn(() => false);
    HTMLElement.prototype.setPointerCapture = vi.fn();
    HTMLElement.prototype.releasePointerCapture = vi.fn();
    window.history.replaceState({}, '', '/');
  });

  afterEach(() => {
    cleanup();
    window.history.replaceState({}, '', '/');
  });

  it('shows goal, recognition, formula, and simulation in order', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openLesson(user, '1.1');
    expect(screen.getByText('Tầng 1 / Bài 1.1')).toBeTruthy();
    const sections = [...document.querySelectorAll('[data-section]')].map(node => node.getAttribute('data-section'));
    expect(sections.slice(0, 4)).toEqual(['goal', 'recognition', 'formula', 'simulation']);
    expect(screen.getByText('1. Mục tiêu')).toBeTruthy();
    expect(screen.getByText('2. Nhận diện')).toBeTruthy();
    expect(screen.getByText('3. Công thức')).toBeTruthy();
    expect(screen.getByText('4. Mô phỏng 3D')).toBeTruthy();
    expect(screen.queryByText(/F2L|OLL|PLL/)).toBeNull();
  });

  it('reaches the lesson checkpoint after playing a case to the end', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openLesson(user, '1.1');
    await user.click(document.querySelector('[data-case-option="1.1-last"]')!);
    const total = caseSequence(getCase('1.1-last')!).trim().split(/\s+/).length;
    await user.click(screen.getByRole('button', { name: 'Phát' }));
    await vi.waitFor(() => expect(screen.getByText(`${total} / ${total}`, { exact: false })).toBeTruthy(), { timeout: 4000 });
    await vi.waitFor(() => expect(document.querySelector('[data-checkpoint="goal"]')?.getAttribute('data-reached')).toBe('true'), {
      timeout: 4000,
    });
  });

  it('cancels a running turn when switching case without advancing the new case', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openLesson(user, '1.1');
    await user.click(screen.getByRole('button', { name: 'Bước sau' }));
    await user.click(document.querySelector('[data-case-option="1.1-last"]')!);
    expect(document.getElementById('lesson-screen')?.getAttribute('data-case')).toBe('1.1-last');
    expect(screen.getByText(/^Bước 0 \//)).toBeTruthy();
    await new Promise(resolve => setTimeout(resolve, 500));
    expect(screen.getByText(/^Bước 0 \//)).toBeTruthy();
    expect(document.querySelector('[data-demo-state]')?.getAttribute('data-demo-state')).toBe(getCase('1.1-last')!.initial);
  });
});
