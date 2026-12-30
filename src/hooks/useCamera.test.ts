/** @vitest-environment jsdom */
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useCamera } from './useCamera';

type FakeTrack = { stop: ReturnType<typeof vi.fn>; kind: string; readyState: string };

function createStream() {
  const track: FakeTrack = {
    stop: vi.fn(() => {
      track.readyState = 'ended';
    }),
    kind: 'video',
    readyState: 'live',
  };
  const stream = {
    getTracks: () => [track],
  } as unknown as MediaStream;
  return { stream, track };
}

describe('useCamera race handling', () => {
  const getUserMedia = vi.fn();

  beforeEach(() => {
    Object.defineProperty(navigator, 'mediaDevices', {
      value: { getUserMedia },
      configurable: true,
    });
    getUserMedia.mockReset();
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
  });

  afterEach(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
  });

  it('stops tracks when getUserMedia resolves after stop()', async () => {
    let resolveStream: (stream: MediaStream) => void = () => {};
    getUserMedia.mockImplementation(
      () =>
        new Promise<MediaStream>(resolve => {
          resolveStream = resolve;
        }),
    );
    const { result } = renderHook(() => useCamera());
    let pending: Promise<MediaStream | null> = Promise.resolve(null);
    act(() => {
      pending = result.current.start();
    });
    act(() => {
      result.current.stop();
    });
    const late = createStream();
    await act(async () => {
      resolveStream(late.stream);
      await pending;
    });
    expect(late.track.stop).toHaveBeenCalled();
    expect(late.track.readyState).toBe('ended');
    expect(result.current.stream).toBeNull();
  });

  it('stops tracks when getUserMedia resolves after the page becomes hidden', async () => {
    let resolveStream: (stream: MediaStream) => void = () => {};
    getUserMedia.mockImplementation(
      () =>
        new Promise<MediaStream>(resolve => {
          resolveStream = resolve;
        }),
    );
    const { result } = renderHook(() => useCamera());
    let pending: Promise<MediaStream | null> = Promise.resolve(null);
    act(() => {
      pending = result.current.start();
    });
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    const late = createStream();
    await act(async () => {
      resolveStream(late.stream);
      await pending;
    });
    expect(late.track.stop).toHaveBeenCalled();
    expect(result.current.stream).toBeNull();
  });

  it('leaves at most one live stream when start() is called concurrently', async () => {
    const created: Array<ReturnType<typeof createStream>> = [];
    const resolvers: Array<(stream: MediaStream) => void> = [];
    getUserMedia.mockImplementation(
      () =>
        new Promise<MediaStream>(resolve => {
          const next = createStream();
          created.push(next);
          resolvers.push(() => resolve(next.stream));
        }),
    );
    const { result } = renderHook(() => useCamera());
    let p1: Promise<MediaStream | null> = Promise.resolve(null);
    let p2: Promise<MediaStream | null> = Promise.resolve(null);
    act(() => {
      p1 = result.current.start();
      p2 = result.current.start();
    });
    await act(async () => {
      resolvers.forEach(resolve => resolve(created[resolvers.indexOf(resolve)].stream));
      await Promise.all([p1, p2]);
    });
    const live = created.filter(s => s.track.readyState === 'live');
    expect(created.length).toBeGreaterThan(0);
    expect(live.length).toBeLessThanOrEqual(1);
    const active = result.current.stream;
    expect(active).toBeTruthy();
    expect(active?.getTracks().every(t => t.readyState === 'live')).toBe(true);
  });
});
