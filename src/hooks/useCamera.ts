import { useCallback, useEffect, useRef, useState } from 'react';

export function useCamera() {
  const streamRef = useRef<MediaStream | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const requestedRef = useRef(false);
  const generationRef = useRef(0);
  const pendingRef = useRef<Promise<MediaStream | null> | null>(null);

  const stopTracks = (media: MediaStream) => {
    media.getTracks().forEach(t => t.stop());
  };

  const stop = useCallback(() => {
    generationRef.current += 1;
    pendingRef.current = null;
    if (streamRef.current) {
      stopTracks(streamRef.current);
      streamRef.current = null;
    }
    setStream(null);
  }, []);

  const start = useCallback(async () => {
    requestedRef.current = true;
    if (pendingRef.current) return pendingRef.current;
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera không khả dụng. Hãy mở liên kết HTTPS trong Safari/Chrome hoặc chọn ảnh.');
      return null;
    }
    const generation = generationRef.current;
    let pending: Promise<MediaStream | null> | undefined;
    pending = (async () => {
      try {
        const next = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 1280 } },
          audio: false,
        });
        if (generation !== generationRef.current) {
          stopTracks(next);
          return null;
        }
        if (streamRef.current && streamRef.current !== next) stopTracks(streamRef.current);
        streamRef.current = next;
        setStream(next);
        setError(null);
        return next;
      } catch {
        if (generation !== generationRef.current) return null;
        stop();
        setError('Không mở được camera. Kiểm tra quyền camera trên trình duyệt hoặc dùng Chọn ảnh.');
        return null;
      } finally {
        if (pending && pendingRef.current === pending) pendingRef.current = null;
      }
    })();
    pendingRef.current = pending;
    return pending;
  }, [stop]);

  useEffect(() => {
    const onLeave = () => stop();
    const onVisibility = () => {
      if (document.hidden) stop();
    };
    window.addEventListener('pagehide', onLeave);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', onLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      stop();
    };
  }, [stop]);

  return { stream, error, start, stop, requested: requestedRef };
}
