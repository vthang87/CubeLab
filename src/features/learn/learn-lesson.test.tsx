/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '@/App';
import { apply, seq } from '@/core/cube';
import { getCase } from '@/learn/data';
import { caseSequence } from '@/learn/engine';
import { LEARN_PROGRESS_KEY, parseLearnProgress } from '@/learn/progress';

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
    vi.useRealTimers();
    window.history.replaceState({}, '', '/');
  });

  it('shows goal, recognition, formula, and simulation in order', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openLesson(user, '1.1');
    expect(screen.getByText('Tầng 1 / Bài 1.1')).toBeTruthy();
    const sections = [...document.querySelectorAll('[data-section]')].map(node => node.getAttribute('data-section'));
    expect(sections).toEqual(['goal', 'recognition', 'formula', 'simulation', 'practice']);
    expect(screen.getByText('1. Mục tiêu')).toBeTruthy();
    expect(screen.getByText('2. Nhận diện')).toBeTruthy();
    expect(screen.getByText('3. Công thức')).toBeTruthy();
    expect(screen.getByText('4. Mô phỏng 3D')).toBeTruthy();
    expect(screen.getByText('5. Luyện tập')).toBeTruthy();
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

  it('shows case success for one flower petal without completing lesson 1.1', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openLesson(user, '1.1');
    expect(document.getElementById('lesson-screen')?.getAttribute('data-case')).toBe('1.1-down');
    expect(screen.getByText(/Cạnh trắng–xanh lá đang ở tầng dưới/)).toBeTruthy();
    const learnCase = getCase('1.1-down')!;
    for (const move of seq(caseSequence(learnCase))) {
      const before = document.querySelector('.practice-board')?.getAttribute('data-practice-state');
      await user.click(document.querySelector(`[data-move="${move}"]`)!);
      await vi.waitFor(
        () => expect(document.querySelector('.practice-board')?.getAttribute('data-practice-state')).not.toBe(before),
        { timeout: 4000 },
      );
    }
    await vi.waitFor(() => expect(screen.getByText('Đã đưa cạnh trắng lên, cánh hoa cũ còn nguyên.')).toBeTruthy(), { timeout: 4000 });
    expect(screen.queryByText('Đã đạt mục tiêu bài học.')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Bài tiếp theo' })).toBeNull();
    const stored = parseLearnProgress(JSON.parse(localStorage.getItem(LEARN_PROGRESS_KEY) ?? 'null'));
    expect(stored?.lessons['1.1']?.completed).not.toBe(true);
  });

  it('marks the lesson complete only after practice reaches the goal', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openLesson(user, '1.1');
    await user.click(document.querySelector('[data-case-option="1.1-last"]')!);
    const learnCase = getCase('1.1-last')!;
    for (const move of seq(caseSequence(learnCase))) {
      const before = document.querySelector('.practice-board')?.getAttribute('data-practice-state');
      await user.click(document.querySelector(`[data-move="${move}"]`)!);
      await vi.waitFor(
        () => expect(document.querySelector('.practice-board')?.getAttribute('data-practice-state')).not.toBe(before),
        { timeout: 4000 },
      );
    }
    await vi.waitFor(() => expect(screen.getByText('Đã đạt mục tiêu bài học.')).toBeTruthy(), { timeout: 4000 });
    const stored = parseLearnProgress(JSON.parse(localStorage.getItem(LEARN_PROGRESS_KEY)!));
    expect(stored?.lessons['1.1']?.completed).toBe(true);
  });

  it('does not complete a lesson by watching the demo', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openLesson(user, '1.1');
    await user.click(document.querySelector('[data-case-option="1.1-last"]')!);
    const total = seq(caseSequence(getCase('1.1-last')!)).length;
    await user.click(screen.getByRole('button', { name: 'Phát' }));
    await vi.waitFor(() => expect(document.querySelector('[data-checkpoint="goal"]')?.getAttribute('data-reached')).toBe('true'), {
      timeout: 4000,
    });
    expect(screen.getByText(`Bước ${total} / ${total}`)).toBeTruthy();
    const stored = parseLearnProgress(JSON.parse(localStorage.getItem(LEARN_PROGRESS_KEY) ?? 'null'));
    expect(stored?.lessons['1.1']?.completed).not.toBe(true);
  });

  it('restores the exact practice state after undo and reset', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openLesson(user, '1.1');
    await user.click(document.querySelector('[data-case-option="1.1-last"]')!);
    const initial = getCase('1.1-last')!.initial;
    expect(document.querySelector('.practice-board')?.getAttribute('data-practice-state')).toBe(initial);
    await user.click(document.querySelector('[data-move="R"]')!);
    await vi.waitFor(() => expect(document.querySelector('.practice-board')?.getAttribute('data-practice-state')).toBe(apply(initial, 'R')), {
      timeout: 4000,
    });
    await user.click(screen.getByRole('button', { name: 'Hoàn tác' }));
    expect(document.querySelector('.practice-board')?.getAttribute('data-practice-state')).toBe(initial);
    await user.click(document.querySelector('[data-move="R"]')!);
    await vi.waitFor(() => expect(document.querySelector('.practice-board')?.getAttribute('data-practice-state')).toBe(apply(initial, 'R')), {
      timeout: 4000,
    });
    await user.click(screen.getByRole('button', { name: 'Đặt lại ca' }));
    expect(document.querySelector('.practice-board')?.getAttribute('data-practice-state')).toBe(initial);
  });

  it('keeps demo cases view-only without practice completion', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openLesson(user, '2.1');
    await user.click(document.querySelector('[data-case-option="2.1-ready"]')!);
    expect(screen.getByText('Ca minh họa chỉ để xem, không tính hoàn thành.')).toBeTruthy();
    expect(document.querySelector('[data-move]')).toBeNull();
    const stored = parseLearnProgress(JSON.parse(localStorage.getItem(LEARN_PROGRESS_KEY) ?? 'null'));
    expect(stored?.lessons['2.1']?.completed).not.toBe(true);
  });

  it('hides the success message after reset or switching case, while a progress badge may remain', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openLesson(user, '1.1');
    await user.click(document.querySelector('[data-case-option="1.1-last"]')!);
    const learnCase = getCase('1.1-last')!;
    for (const move of seq(caseSequence(learnCase))) {
      const before = document.querySelector('.practice-board')?.getAttribute('data-practice-state');
      await user.click(document.querySelector(`[data-move="${move}"]`)!);
      await vi.waitFor(
        () => expect(document.querySelector('.practice-board')?.getAttribute('data-practice-state')).not.toBe(before),
        { timeout: 4000 },
      );
    }
    await vi.waitFor(() => expect(screen.getByText('Đã đạt mục tiêu bài học.')).toBeTruthy(), { timeout: 4000 });
    expect(screen.getByRole('button', { name: 'Bài tiếp theo' })).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Đặt lại ca' }));
    expect(screen.queryByText('Đã đạt mục tiêu bài học.')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Bài tiếp theo' })).toBeNull();
    expect(document.querySelector('.practice-board')?.getAttribute('data-practice-state')).toBe(learnCase.initial);

    await user.click(document.querySelector('[data-case-option="1.1-down"]')!);
    expect(document.getElementById('lesson-screen')?.getAttribute('data-case')).toBe('1.1-down');
    expect(screen.queryByText('Đã đạt mục tiêu bài học.')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Bài tiếp theo' })).toBeNull();
    expect(screen.getByText('Đã hoàn thành trước đó')).toBeTruthy();
  });

  it('cancels a practice turn on pagehide and keeps the last committed state', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openLesson(user, '1.1');
    await user.click(document.querySelector('[data-case-option="1.1-last"]')!);
    const initial = getCase('1.1-last')!.initial;
    vi.useFakeTimers();
    fireEvent.click(document.querySelector('[data-move="R"]')!);
    fireEvent(window, new Event('pagehide'));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    expect(document.querySelector('.practice-board')?.getAttribute('data-practice-state')).toBe(initial);
  });
});


