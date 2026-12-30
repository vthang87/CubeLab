import { useEffect, useMemo, useRef, useState } from 'react';
import { seq } from '@/core/cube';
import { CubeCanvas } from '@/components/CubeCanvas';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { createSolutionPlayer } from './playback';
import { correctionSummary, describeTurn, displaySolutionState, type ScanCandidate } from '@/features/scanner/scanLogic';
import { useTurnAnimator } from '@/hooks/useTurnAnimator';
import { setPwaSolutionPlaying } from '@/pwaBusy';

type Props = {
  candidate: ScanCandidate;
  active: boolean;
  onBack: () => void;
};

export function SolutionView({ candidate, active, onBack }: Props) {
  const speedRef = useRef(1);
  const [speed, setSpeed] = useState('1');
  const [, bump] = useState(0);
  const animRef = useRef<{ state: string; move: string | null; fraction: number } | null>(null);
  const tokensRef = useRef<HTMLDivElement>(null);
  const animator = useTurnAnimator((state, move, fraction) => {
    animRef.current = { state, move, fraction };
    bump(n => n + 1);
  });
  const player = useMemo(
    () =>
      createSolutionPlayer({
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
    player.openSolution(candidate);
    animRef.current = null;
  }, [candidate, player]);

  useEffect(() => {
    if (!active) player.stopSolution();
  }, [active, player]);

  useEffect(() => {
    const onHide = () => {
      player.stopSolution();
    };
    const onVis = () => {
      if (document.hidden && player.snapshot().solutionPlaying) player.stopSolution(false);
    };
    window.addEventListener('pagehide', onHide);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('pagehide', onHide);
      document.removeEventListener('visibilitychange', onVis);
      player.stopSolution();
    };
  }, [player]);

  const snap = player.snapshot();
  useEffect(() => {
    setPwaSolutionPlaying(!!snap.solutionPlaying);
    return () => setPwaSolutionPlaying(false);
  }, [snap.solutionPlaying]);
  const a = snap.solutionMoves;
  const cur = a[snap.solutionStep];
  const shown = snap.activeSolutionMove || cur;
  const anim = snap.animatorActive ? animRef.current : null;
  const committed = snap.solutionStates[snap.solutionStep] ? displaySolutionState(snap.solutionStates[snap.solutionStep], snap.solutionSwap) : displaySolutionState(candidate.state, candidate.swap);
  const drag = useRef<[number, number] | null>(null);
  const tokenIndex = snap.activeSolutionMove?.index ?? snap.solutionStep;

  useEffect(() => {
    const selected = tokensRef.current?.querySelector('.current') as HTMLElement | null;
    const p = tokensRef.current;
    if (!selected || !p) return;
    const r = selected.getBoundingClientRect(),
      pr = p.getBoundingClientRect();
    if (r.top < pr.top) p.scrollTop -= pr.top - r.top;
    else if (r.bottom > pr.bottom) p.scrollTop += r.bottom - pr.bottom;
  }, [tokenIndex]);

  return (
    <div id="scanSolution" className="scan-card">
      <div className="scan-card-head">
        <div>
          <span className="case-tag">LỜI GIẢI CFOP</span>
          <h3>Thực hiện từng nước xoay</h3>
          <p id="solveOrientation">Giữ tâm xanh lá hướng về bạn, vàng ở trên và {candidate.swap ? 'cam' : 'đỏ'} bên phải. Không đổi hướng cầm giữa các nước.</p>
          <p id="solveCorrection" className="scan-small">
            {correctionSummary(candidate)}
          </p>
        </div>
        <Button
          id="backScan"
          onClick={() => {
            player.stopSolution();
            onBack();
          }}
        >
          Sửa màu / quét lại
        </Button>
      </div>
      <div className="solve-layout">
        <div className="canvas-wrap solve-canvas">
          <CubeCanvas
            id="solveCube"
            state={anim ? displaySolutionState(anim.state, snap.solutionSwap) : committed}
            yaw={snap.solutionYaw}
            pitch={snap.solutionPitch}
            move={anim?.move ?? null}
            fraction={anim?.fraction ?? 0}
            ariaLabel="Rubik 3D theo trạng thái đã quét; kéo để đổi góc nhìn"
            onPointerDown={e => {
              drag.current = [e.clientX, e.clientY];
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={e => {
              if (!drag.current || !snap.solutionStates.length) return;
              player.setView(snap.solutionYaw - (e.clientX - drag.current[0]) * 0.012, Math.max(-1.5, Math.min(1.5, snap.solutionPitch + (e.clientY - drag.current[1]) * 0.012)));
              drag.current = [e.clientX, e.clientY];
              bump(n => n + 1);
            }}
            onPointerUp={() => {
              drag.current = null;
            }}
            onPointerCancel={() => {
              drag.current = null;
            }}
          />
          <Button id="solveViewReset" className="view-reset" onClick={() => player.resetView()}>
            ↻ Góc nhìn
          </Button>
          <span className="canvas-hint">Kéo để xoay góc nhìn</span>
        </div>
        <div className="solve-panel">
          <div id="solveStage" className="case-tag">
            {shown ? shown.stage : 'ĐÃ GIẢI XONG'}
          </div>
          <div id="solveMove" className="solve-move">
            {shown ? shown.move : '✓'}
          </div>
          <p id="solveMoveDesc">{shown ? (snap.activeSolutionMove ? 'Đang xoay: ' : '') + describeTurn(shown.move) : 'Tất cả 6 mặt đã cùng màu.'}</p>
          <div id="solveStep" className="scan-small">
            {snap.solutionStep} / {a.length} nước đã thực hiện
          </div>
          <div className="track">
            <i id="solveBar" style={{ width: (a.length ? (snap.solutionStep / a.length) * 100 : 100) + '%' }} />
          </div>
          <div className="solve-controls flex flex-wrap items-center gap-2">
            <Button className="h-11" id="solvePrev" disabled={snap.animatorActive || snap.solutionStep === 0} onClick={() => player.prev()}>
              Lùi
            </Button>
            <Button id="solveNext" className="primary h-11" variant="primary" disabled={snap.animatorActive || snap.solutionStep === a.length} onClick={() => player.next()}>
              Bước tiếp
            </Button>
          </div>
          <div className="solve-autoplay flex flex-wrap items-center gap-2">
            <Button id="solveAuto" className="primary h-11" variant="primary" disabled={!a.length} onClick={() => player.playToggle()}>
              {snap.solutionPlaying ? '⏸ Tạm dừng' : snap.solutionStep === a.length ? '▶ Chạy lại' : '▶ Tự chạy'}
            </Button>
            <label htmlFor="solveSpeed">Tốc độ</label>
            <Select
              value={speed}
              onValueChange={v => {
                setSpeed(v);
                speedRef.current = Number(v) || 1;
              }}
            >
              <SelectTrigger id="solveSpeed" className="h-11 w-24">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0.25">0.25×</SelectItem>
                <SelectItem value="0.5">0.5×</SelectItem>
                <SelectItem value="1">1×</SelectItem>
                <SelectItem value="2">2×</SelectItem>
              </SelectContent>
            </Select>
            <Button className="h-11" id="solveReset" title="Về bước đầu" disabled={snap.solutionStep === 0 && !snap.animatorActive && !snap.solutionPlaying} onClick={() => player.reset()}>
              Về đầu
            </Button>
          </div>
          <div id="solutionStages" className="solution-stages">
            {snap.solutionParts.map(x => (
              <span key={x.name} className={x.name === shown?.stage ? 'active' : ''}>
                {x.name} · {seq(x.alg).length}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div id="solutionTokens" className="tokens" ref={tokensRef}>
        {a.map((x, i) => (
          <Button
            key={i}
            variant="outline"
            className={'token h-auto min-w-[32px] px-2 py-2 font-bold ' + (i === tokenIndex ? 'current' : i < snap.solutionStep ? 'passed' : '')}
            data-index={i}
            aria-label={'Xem trước bước ' + (i + 1) + ': ' + x.move}
            aria-current={i === tokenIndex ? 'step' : undefined}
            onClick={() => player.jump(i)}
          >
            {x.move}
          </Button>
        ))}
      </div>
      <p className="scan-small">Bấm Bước tiếp để xem từng nước xoay hoặc Tự chạy để mô phỏng liên tục toàn bộ lời giải. Nếu xoay khối thật nhầm, hãy sửa hoặc quét lại 6 mặt.</p>
    </div>
  );
}
