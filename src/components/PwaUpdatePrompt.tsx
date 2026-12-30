import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { isPwaReloadBlocked, subscribePwaBusy } from '@/pwaBusy';

type Props = {
  needRefresh: boolean;
  onReload: () => void;
};

export function PwaUpdatePrompt({ needRefresh, onReload }: Props) {
  const [blocked, setBlocked] = useState(isPwaReloadBlocked);
  const [hint, setHint] = useState('');

  useEffect(() => subscribePwaBusy(() => setBlocked(isPwaReloadBlocked())), []);

  if (!needRefresh) return null;

  return (
    <Card className="pwa-update" role="status">
      <b>Có phiên bản mới</b>
      <Button
        className="primary"
        variant="primary"
        aria-label="Tải lại phiên bản mới"
        onClick={() => {
          if (blocked || isPwaReloadBlocked()) {
            setHint('Hãy tắt camera hoặc dừng lời giải trước khi tải lại.');
            return;
          }
          onReload();
        }}
      >
        Tải lại
      </Button>
      {hint ? <small>{hint}</small> : null}
    </Card>
  );
}
