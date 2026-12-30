import { useCallback, useEffect, useRef, useState } from 'react';

export function useCamera() {
  const streamRef = useRef<MediaStream | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const requestedRef = useRef(false);

  const stop = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setStream(null);
  }, []);

  const start = useCallback(async () => {
    requestedRef.current = true;
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera không khả dụng. Hãy mở liên kết HTTPS trong Safari/Chrome hoặc chọn ảnh.');
      return null;
    }
    try {
      const next = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 1280 } },
        audio: false,
      });
      streamRef.current = next;
      setStream(next);
      setError(null);
      return next;
    } catch {
      stop();
      setError('Không mở được camera. Kiểm tra quyền camera trên trình duyệt hoặc dùng Chọn ảnh.');
      return null;
    }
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
