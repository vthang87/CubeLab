import { useEffect, useMemo, useRef, useState } from 'react';
import { inverse, seq } from '@/core/cube';
import { CubeCanvas } from '@/components/CubeCanvas';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { createLibraryPlayer, type LibraryCase } from './playback';
import { meta, type LibraryStage } from '@/features/library/libraryData';
import { useTurnAnimator } from '@/hooks/useTurnAnimator';
import { setPwaSolutionPlaying } from '@/pwaBusy';

type Props = {
  current: LibraryCase;
  learned: Set<string>;
  hideTokens?: boolean;
  caseDescOverride?: string | null;
  onMark: () => void;
};

export function LibraryViewer({ current, learned, hideTokens, caseDescOverride, onMark }: Props) {
  const speedRef = useRef(450);
  const [speed, setSpeed] = useState('450');
  const [copyLabel, setCopyLabel] = useState('Sao chép');
  const [, bump] = useState(0);
  const animRef = useRef<{ state: string; move: string | null; fraction: number } | null>(null);
  const animator = useTurnAnimator((state, move, fraction) => {
    animRef.current = { state, move, fraction };
    bump(n => n + 1);
  });
  const player = useMemo(
    () =>
      createLibraryPlayer({
        draw: (state, move, fraction) => {
          animRef.current = { state, move, fraction };
          bump(n => n + 1);
        },
        getSpeed: () => speedRef.current,
        onChange: () => bump(n => n + 1),
        animator,
      }),
    [animator],
  );

  useEffect(() => {
    player.select(current);
    animRef.current = null;
  }, [current, player]);

  useEffect(() => {
    const onHide = () => player.stop();
    window.addEventListener('pagehide', onHide);
    return () => {
      window.removeEventListener('pagehide', onHide);
      player.stop();
    };
  }, [player]);

  const snap = player.snapshot();
  useEffect(() => {
    setPwaSolutionPlaying(!!snap.playing);
    return () => setPwaSolutionPlaying(false);
  }, [snap.playing]);
  const alg = seq(snap.current.alg || current.alg);
  const committed = snap.current.state ? player.committedState() : current.state;
  const anim = snap.animatorActive ? animRef.current : null;
  const drag = useRef<[number, number] | null>(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(snap.current.alg);
      setCopyLabel('Đã sao chép');
      setTimeout(() => setCopyLabel('Sao chép'), 1200);
    } catch {
      setCopyLabel('Không thể sao chép');
    }
  };

  return (
    <article className="viewer" id="viewer">
      <div className="viewer-top">
        <div>
          <span id="caseTag" className="case-tag">
            {snap.custom ? 'MÔ PHỎNG' : snap.current.stage.toUpperCase()}
          </span>
          <h3 id="caseTitle">{snap.current.name}</h3>
          <p id="caseDesc">
            {caseDescOverride ??
              alg.length + ' nước xoay · ' + (snap.custom ? 'Giải chuỗi xáo trộn' : meta[snap.current.stage as LibraryStage]?.short ?? '')}
          </p>
        </div>
        {!snap.custom && (
          <Button id="mark" variant="outline" className={'outline' + (learned.has(snap.current.id) ? ' done' : '')} onClick={onMark}>
            {learned.has(snap.current.id) ? '✓ Đã thuộc' : '✓ Đánh dấu thuộc'}
          </Button>
        )}
      </div>
      <div className="canvas-wrap">
        <CubeCanvas
          id="cube"
          state={anim?.state ?? committed}
          yaw={snap.yaw}
          pitch={snap.pitch}
          move={anim?.move ?? null}
          fraction={anim?.fraction ?? 0}
          ariaLabel="Mô hình Rubik 3D"
          onPointerDown={e => {
            drag.current = [e.clientX, e.clientY];
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={e => {
            if (!drag.current) return;
            const yaw = snap.yaw - (e.clientX - drag.current[0]) * 0.012;
            const pitch = Math.max(-1.5, Math.min(1.5, snap.pitch + (e.clientY - drag.current[1]) * 0.012));
            drag.current = [e.clientX, e.clientY];
            player.setView(yaw, pitch);
            bump(n => n + 1);
          }}
          onPointerUp={() => {
            drag.current = null;
          }}
          onPointerCancel={() => {
            drag.current = null;
          }}
        />
        <div className="canvas-label">
          <span className="dot" /> <span id="stateLabel">{snap.activeMove ? 'Đang xoay ' + snap.activeMove.move : snap.step === 0 ? 'Trạng thái ban đầu' : snap.step === alg.length ? '✓ Hoàn tất' : 'Nước vừa xoay: ' + alg[snap.step - 1]}</span>
        </div>
        <Button
          id="viewReset"
          className="view-reset"
          title="Đặt lại góc nhìn"
          aria-label="Đặt lại góc nhìn"
          onClick={() => player.resetView(snap.current.stage)}
        >
          ↻ Góc nhìn
        </Button>
        <div className="canvas-hint">Kéo để xoay góc nhìn</div>
      </div>
      <div className="algorithm">
        <div className="alg-head">
          <b>CÔNG THỨC</b>
          <Button className="text-btn" variant="text" id="copy" onClick={copy}>
            {copyLabel}
          </Button>
        </div>
        <div id="tokens" className="tokens" style={{ opacity: hideTokens ? 0.12 : 1 }}>
          {alg.map((m, i) => (
            <Button
              key={i}
              variant="outline"
              className={'token h-auto min-w-[38px] px-[7px] py-[10px] font-bold ' + (i === (snap.activeMove?.index ?? snap.step - 1) ? 'current' : i < snap.step ? 'passed' : '')}
              data-step={i + 1}
              aria-label={'Xem nước ' + (i + 1) + ': ' + m}
              onClick={() => player.go(i + 1)}
            >
              {m}
            </Button>
          ))}
        </div>
        <div className="playline">
          <div id="stepText">
            {snap.step} / {alg.length} nước
          </div>
          <Slider
            id="seek"
            min={0}
            max={alg.length}
            step={1}
            value={[snap.step]}
            aria-label="Tiến độ xoay"
            onValueChange={v => player.go(v[0] ?? 0)}
          />
        </div>
        <div className="controls flex flex-wrap items-center gap-2">
          <Button className="h-11" id="reset" title="Về đầu" aria-label="Về đầu" disabled={snap.step === 0 && !snap.animatorActive} onClick={() => player.reset()}>
            |◀
          </Button>
          <Button className="h-11" id="prev" title="Bước trước" aria-label="Bước trước" disabled={snap.animatorActive || snap.step === 0} onClick={() => player.prev()}>
            ◀
          </Button>
          <Button className="primary h-11" variant="primary" id="play" onClick={() => player.playToggle()}>
            {snap.playing ? '⏸ Tạm dừng' : '▶ Chạy'}
          </Button>
          <Button className="h-11" id="next" title="Bước sau" aria-label="Bước sau" disabled={snap.animatorActive || snap.step === alg.length} onClick={() => player.next()}>
            ▶
          </Button>
          <Button className="h-11" id="end" title="Đến cuối" aria-label="Đến cuối" disabled={snap.step === alg.length && !snap.animatorActive} onClick={() => player.end()}>
            ▶|
          </Button>
          <Select
            value={speed}
            onValueChange={v => {
              setSpeed(v);
              speedRef.current = Number(v);
            }}
          >
            <SelectTrigger id="speed" className="h-11 w-24" aria-label="Tốc độ">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="900">0.5×</SelectItem>
              <SelectItem value="450">1×</SelectItem>
              <SelectItem value="230">2×</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Collapsible className="setup-help">
          <CollapsibleTrigger className="setup-help-trigger">Cách tạo lại trường hợp để tập trên Rubik thật</CollapsibleTrigger>
          <CollapsibleContent>
            <p>Từ khối đã giải hoàn toàn, thực hiện chuỗi ngược sau:</p>
            <code id="reverse">{inverse(snap.current.alg).join(' ')}</code>
          </CollapsibleContent>
        </Collapsible>
      </div>
    </article>
  );
}

export function stopLibraryPlayback(player: ReturnType<typeof createLibraryPlayer> | null) {
  player?.stop();
}
