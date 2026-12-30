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

describe('practice stage select', () => {
  beforeEach(() => {
    mockCanvas();
    Object.defineProperty(window, 'localStorage', {
      value: { getItem: () => null, setItem() {} },
      configurable: true,
    });
    HTMLElement.prototype.scrollIntoView = vi.fn();
    HTMLElement.prototype.hasPointerCapture = vi.fn(() => false);
    HTMLElement.prototype.setPointerCapture = vi.fn();
    HTMLElement.prototype.releasePointerCapture = vi.fn();
  });

  afterEach(() => {
    cleanup();
  });

  it('picks a case from the stage chosen in the practiceStage select', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('tab', { name: 'Nâng cao' }));
    await user.click(screen.getByRole('tab', { name: 'Luyện tập' }));

    await user.click(document.getElementById('practiceStage')!);
    await user.click(await screen.findByRole('option', { name: 'PLL' }));
    await user.click(screen.getByRole('button', { name: 'Chọn trường hợp' }));

    expect(document.getElementById('caseTag')?.textContent).toBe('PLL');
    expect(document.getElementById('caseTitle')?.textContent).toMatch(/^PLL /);
    expect(document.getElementById('stageTitle')?.textContent).toBe('PLL · Hoán vị tầng cuối');
  });
});
