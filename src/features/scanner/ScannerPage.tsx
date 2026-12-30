import { useEffect, useMemo, useRef, useState } from 'react';
import { palette, type Face } from '@/core/cube';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useCamera } from '@/hooks/useCamera';
import { setPwaCameraOn } from '@/pwaBusy';
import { SolutionView } from '@/features/player/SolutionView';
import {
  AUTO_COOLDOWN_MS,
  classify,
  frameRecognition,
  resetLive,
  sampleFace,
  type LiveState,
  type PreviewQuality,
  type RGB,
} from './recognition';
import {
  colorCountsOK,
  correctionSummary,
  emptyScanColors,
  findScanSolutions,
  gridIndices,
  scanColor,
  scanNames,
  scanOrder,
  shouldAutoOpen,
  swapSide,
  upNeighbor,
  type ScanCandidate,
  type ScanColors,
} from './scanLogic';
import { resolveScanPaste, resolveScanSearch, scanColorsToSymbols, scanShareLink } from './scanCodec';
import { clearScanState, isBlankScan, loadScanState, saveScanState, serializeScanState, storedToRuntime } from './scanStorage';

type Props = {
  active: boolean;
  importedSearch: string;
};

export function ScannerPage({ active, importedSearch }: Props) {
  const camera = useCamera();
  const videoRef = useRef<HTMLVideoElement>(null);
  const cameraBoxRef = useRef<HTMLDivElement>(null);
  const sampleCanvas = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 300;
    return c;
  }, []);
  const boot = useMemo(() => {
    const imported = resolveScanSearch(importedSearch);
    if (imported.ok) {
      return {
        scanColors: imported.parsed.scanColors,
        savedFaces: imported.parsed.savedFaces,
        scanFace: 'F' as Face,
        scanRaw: {} as Partial<Record<Face, RGB[]>>,
        manualEdits: {} as Partial<Record<Face, Set<number>>>,
        fromUrl: true,
        fromStorage: false,
        importError: '',
      };
    }
    if (!imported.absent) {
      return {
        scanColors: emptyScanColors(),
        savedFaces: new Set<Face>(),
        scanFace: 'F' as Face,
        scanRaw: {} as Partial<Record<Face, RGB[]>>,
        manualEdits: {} as Partial<Record<Face, Set<number>>>,
        fromUrl: false,
        fromStorage: false,
        importError: imported.error,
      };
    }
    const stored = loadScanState();
    if (stored) {
      const runtime = storedToRuntime(stored);
      return { ...runtime, fromUrl: false, fromStorage: true, importError: '' };
    }
    return {
      scanColors: emptyScanColors(),
      savedFaces: new Set<Face>(),
      scanFace: 'F' as Face,
      scanRaw: {} as Partial<Record<Face, RGB[]>>,
      manualEdits: {} as Partial<Record<Face, Set<number>>>,
      fromUrl: false,
      fromStorage: false,
      importError: '',
    };
  }, [importedSearch]);
  const [scanColors, setScanColors] = useState<ScanColors>(() => boot.scanColors);
  const [scanRaw, setScanRaw] = useState<Partial<Record<Face, RGB[]>>>(() => boot.scanRaw);
  const [manualEdits, setManualEdits] = useState<Partial<Record<Face, Set<number>>>>(() => boot.manualEdits);
  const [savedFaces, setSavedFaces] = useState<Set<Face>>(() => boot.savedFaces);
  const [scanFace, setScanFace] = useState<Face>(() => boot.scanFace);
  const [paint, setPaint] = useState<Face>(() => boot.scanFace);
  const [autoCapture, setAutoCapture] = useState(true);
  const [cameraStatus, setCameraStatus] = useState(() =>
    boot.fromUrl
      ? 'Đã nạp dữ liệu 6 mặt từ liên kết. Kiểm tra rồi tính lời giải.'
      : boot.fromStorage
        ? 'Đã khôi phục dữ liệu quét đã lưu trên thiết bị.'
        : 'Ảnh chỉ được xử lý trên thiết bị, không tải lên máy chủ.',
  );
  const [scanError, setScanError] = useState(() => boot.importError);
  const [pasteValue, setPasteValue] = useState('');
  const [copyFeedback, setCopyFeedback] = useState('');
  const [manualCopy, setManualCopy] = useState('');
  const manualCopyRef = useRef<HTMLTextAreaElement>(null);
  const [candidates, setCandidates] = useState<ScanCandidate[] | null>(null);
  const [solution, setSolution] = useState<ScanCandidate | null>(null);
  const [solving, setSolving] = useState(false);
  const [liveColors, setLiveColors] = useState<Face[] | null>(null);
  const [liveLabel, setLiveLabel] = useState('Đang nhận diện…');
  const [liveStable, setLiveStable] = useState(false);
  const liveRef = useRef<LiveState>(resetLive());
  const qualityRef = useRef<PreviewQuality | null>(null);
  const scanFaceRef = useRef(scanFace);
  const scanRawRef = useRef(scanRaw);
  const scanColorsRef = useRef(scanColors);
  const savedRef = useRef(savedFaces);
  const autoRef = useRef(autoCapture);
  const manualRef = useRef(manualEdits);
  scanFaceRef.current = scanFace;
  scanRawRef.current = scanRaw;
  scanColorsRef.current = scanColors;
  savedRef.current = savedFaces;
  autoRef.current = autoCapture;
  manualRef.current = manualEdits;

  const resetScan = () => {
    liveRef.current = resetLive();
    setCandidates(null);
    setScanColors(emptyScanColors());
    setScanRaw({});
    setManualEdits({});
    setSavedFaces(new Set());
    setScanFace('F');
    setPaint('F');
    setScanError('');
    setSolution(null);
    clearScanState();
  };

  useEffect(() => {
    const imported = resolveScanSearch(importedSearch);
    if (!imported.ok) {
      if (!imported.absent) setScanError(imported.error);
      return;
    }
    setScanColors(imported.parsed.scanColors);
    setSavedFaces(imported.parsed.savedFaces);
    setScanRaw({});
    setManualEdits({});
    setScanError('');
    setCameraStatus('Đã nạp dữ liệu 6 mặt từ liên kết. Kiểm tra rồi tính lời giải.');
    saveScanState(
      serializeScanState({
        scanColors: imported.parsed.scanColors,
        savedFaces: imported.parsed.savedFaces,
        scanFace: 'F',
        manualEdits: {},
        scanRaw: {},
      }),
    );
  }, [importedSearch]);

  useEffect(() => {
    if (boot.fromUrl || !boot.fromStorage || boot.savedFaces.size !== 6) return;
    if (Object.values(boot.scanColors).flat().some(x => !x)) return;
    try {
      if (!colorCountsOK(boot.scanColors)) return;
      const found = findScanSolutions(boot.scanColors);
      if (!found.length) {
        setScanError('Đủ 9 ô mỗi màu nhưng không tạo thành khối Rubik hợp lệ, kể cả sau khi thử mọi hướng xoay ảnh. Hãy kiểm tra lại màu hoặc quét lại các mặt.');
        return;
      }
      setCandidates(found);
    } catch (e) {
      setScanError(e instanceof Error ? e.message : String(e));
    }
  }, [boot]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (isBlankScan({ scanColors, savedFaces, scanRaw, manualEdits })) {
        clearScanState();
        return;
      }
      saveScanState(
        serializeScanState({
          scanColors,
          savedFaces,
          scanFace,
          manualEdits,
          scanRaw,
        }),
      );
    }, 200);
    return () => window.clearTimeout(timer);
  }, [scanColors, savedFaces, scanFace, manualEdits, scanRaw]);

  const stopScanner = () => {
    camera.stop();
    liveRef.current = resetLive();
    setLiveColors(null);
    setLiveLabel('Đang nhận diện…');
    setLiveStable(false);
    if (videoRef.current) videoRef.current.srcObject = null;
  };

  const openSolution = (candidate: ScanCandidate) => {
    stopScanner();
    setSolution(candidate);
  };

  useEffect(() => {
    if (!active) stopScanner();
  }, [active]);

  useEffect(() => {
    setPwaCameraOn(!!camera.stream);
    return () => setPwaCameraOn(false);
  }, [camera.stream]);

  useEffect(() => {
    if (!camera.stream || !videoRef.current) return;
    const video = videoRef.current;
    video.srcObject = camera.stream;
    void video.play();
  }, [camera.stream]);

  const captured = (raw: RGB[]) => {
    const face = scanFaceRef.current;
    const nextRaw = { ...scanRawRef.current, [face]: raw };
    const nextEdits = { ...manualRef.current, [face]: new Set<number>() };
    const nextSaved = new Set(savedRef.current);
    nextSaved.delete(face);
    let nextColors = { ...scanColorsRef.current, [face]: raw.map((rgb, i) => (i === 4 ? face : classify(rgb, face, nextRaw))) };
    if (Object.keys(nextRaw).length === 6) {
      for (const f of scanOrder) {
        if (nextRaw[f]) {
          nextColors = {
            ...nextColors,
            [f]: nextRaw[f]!.map((rgb, i) => (i === 4 ? f : nextEdits[f]?.has(i) ? nextColors[f][i] : classify(rgb, f, nextRaw))),
          };
        }
      }
      setCameraStatus('Đã hiệu chỉnh theo màu tâm cả 6 mặt. Kiểm tra lại tất cả màu trước khi giải.');
    } else setCameraStatus('Đã nhận diện 9 ô. Kiểm tra màu, chỉnh nếu cần rồi lưu mặt.');
    setScanRaw(nextRaw);
    setManualEdits(nextEdits);
    setSavedFaces(nextSaved);
    setScanColors(nextColors);
  };

  const advanceFace = (auto = false) => {
    const face = scanFaceRef.current;
    if (scanColorsRef.current[face].some(x => !x)) return;
    const nextSaved = new Set(savedRef.current);
    nextSaved.add(face);
    setSavedFaces(nextSaved);
    const next = scanOrder.find(f => !nextSaved.has(f));
    liveRef.current = resetLive(Date.now() + AUTO_COOLDOWN_MS);
    setScanError('');
    if (next) {
      setScanFace(next);
      setPaint(next);
      setCameraStatus('✓ Đã lưu ' + scanNames[face] + '. Đưa tâm ' + scanNames[next].toLowerCase() + ' vào lưới, đúng hướng chỉ dẫn.');
      if (auto && navigator.vibrate) navigator.vibrate(65);
    } else {
      stopScanner();
      setCameraStatus('✓ Đã lưu đủ 6 mặt. Kiểm tra lại 54 ô rồi tính lời giải CFOP.');
      if (auto && navigator.vibrate) navigator.vibrate([65, 60, 65]);
    }
  };

  useEffect(() => {
    if (!camera.stream) return;
    const timer = window.setInterval(() => {
      const v = videoRef.current;
      if (!v || v.readyState < 2) return;
      try {
        const sampled = sampleFace(v, v.videoWidth, v.videoHeight, false, sampleCanvas, cameraBoxRef.current, scanFaceRef.current, scanRawRef.current);
        qualityRef.current = sampled.quality;
        const now = Date.now();
        const r = frameRecognition(sampled.raw, sampled.quality, now, scanFaceRef.current, scanRawRef.current, liveRef.current);
        liveRef.current = r.live;
        setLiveColors(r.colors);
        const auto = autoRef.current && !savedRef.current.has(scanFaceRef.current);
        const label =
          now < liveRef.current.waitUntil
            ? 'Đổi sang tâm ' + scanNames[scanFaceRef.current]
            : !r.match
              ? 'Chờ đúng tâm ' + scanNames[scanFaceRef.current]
              : !r.valid
                ? 'Căn đủ 9 ô vào lưới'
                : r.ready
                  ? auto
                    ? '✓ Đã nhận diện'
                    : '✓ Màu ổn định · Có thể chụp'
                  : auto
                    ? 'Giữ yên… ' + Math.min(99, Math.floor(r.elapsed / 1250 * 100)) + '%'
                    : 'Đang nhận diện màu';
        setLiveLabel(label);
        setLiveStable(r.ready);
        if (auto && r.ready) {
          captured(sampled.raw);
          advanceFace(true);
        }
      } catch {
        setLiveLabel('Đang chờ hình ảnh rõ nét');
      }
    }, 180);
    return () => clearInterval(timer);
  }, [camera.stream, sampleCanvas]);

  const startCamera = async () => {
    const stream = await camera.start();
    if (!stream) {
      if (camera.error) setCameraStatus(camera.error);
      else if (!navigator.mediaDevices?.getUserMedia) setCameraStatus('Camera không khả dụng. Hãy mở liên kết HTTPS trong Safari/Chrome hoặc chọn ảnh.');
      return;
    }
    if (!active) {
      stopScanner();
      return;
    }
    setCameraStatus('Camera đã bật. Căn đúng tâm và hướng mặt; giữ yên để tự chụp.');
  };

  useEffect(() => {
    if (camera.error) setCameraStatus(camera.error);
  }, [camera.error]);

  useEffect(() => {
    if (!manualCopy) return;
    const node = manualCopyRef.current;
    if (!node) return;
    node.focus();
    node.select();
  }, [manualCopy]);

  const flat = Object.values(scanColors).flat();
  const cameraLive = !!camera.stream;
  const scanComplete = savedFaces.size === 6 && !flat.some(x => !x);
  const currentScan = scanComplete ? scanColorsToSymbols(scanColors) : null;

  const copyText = async (text: string) => {
    try {
      if (!navigator.clipboard?.writeText) throw Error('clipboard unavailable');
      await navigator.clipboard.writeText(text);
      setCopyFeedback('Đã sao chép');
      window.setTimeout(() => setCopyFeedback(''), 1200);
    } catch {
      setManualCopy(text);
    }
  };

  const applyImportedScan = (input: string) => {
    const resolved = resolveScanPaste(input);
    if (!resolved.ok) {
      setScanError(resolved.error);
      return;
    }
    setScanColors(resolved.parsed.scanColors);
    setSavedFaces(resolved.parsed.savedFaces);
    setScanRaw({});
    setManualEdits({});
    setCandidates(null);
    setSolution(null);
    setScanError('');
    setCameraStatus('Đã nạp dữ liệu 6 mặt từ liên kết. Kiểm tra rồi tính lời giải.');
    saveScanState(
      serializeScanState({
        scanColors: resolved.parsed.scanColors,
        savedFaces: resolved.parsed.savedFaces,
        scanFace,
        manualEdits: {},
        scanRaw: {},
      }),
    );
  };

  if (solution) {
    return <SolutionView candidate={solution} active={active} onBack={() => setSolution(null)} />;
  }

  return (
    <>
      <div className="section-head">
        <div>
          <h2>Giải khối Rubik của bạn</h2>
          <p>Quét đủ 6 mặt, kiểm tra màu, rồi thực hiện lời giải theo CFOP.</p>
        </div>
        <div className="scan-head-actions flex flex-wrap items-center gap-2">
          <Button
            className="h-11"
            id="clearScan"
            onClick={() => {
              stopScanner();
              resetScan();
              setCameraStatus('Ảnh chỉ được xử lý trên thiết bị, không tải lên máy chủ.');
            }}
          >
            Quét lại tất cả
          </Button>
          <Button
            className="h-11"
            id="clearScanStorage"
            aria-label="Xoá dữ liệu quét"
            onClick={() => {
              stopScanner();
              resetScan();
              setCameraStatus('Ảnh chỉ được xử lý trên thiết bị, không tải lên máy chủ.');
            }}
          >
            Xoá dữ liệu quét
          </Button>
        </div>
      </div>
      <div id="scanEditor" className="scan-layout">
        <div className="scan-card">
          <div className="scan-card-head">
            <div>
              <span className="case-tag" id="scanProgress">
                {savedFaces.size} / 6 mặt đã lưu
              </span>
              <h3 id="scanFaceTitle">Mặt {scanNames[scanFace].toLowerCase()}</h3>
              <p id="scanGuide">
                Hướng tâm {scanNames[scanFace].toLowerCase()} về camera, tâm {scanNames[upNeighbor[scanFace]].toLowerCase()} ở cạnh trên.
              </p>
            </div>
            <span className="center-swatch" id="centerSwatch" style={{ background: palette[scanFace] }} />
          </div>
          <div className="camera-box" ref={cameraBoxRef}>
            <video id="camera" ref={videoRef} playsInline muted autoPlay className={cameraLive ? 'live' : ''} />
            {!cameraLive && (
              <div id="cameraPlaceholder">
                <span className="camera-icon">◎</span>
                <b>Quét bằng camera sau</b>
                <p>Đưa đúng mặt Rubik vào lưới 3×3. Khi màu ổn định, máy sẽ tự chụp.</p>
                <Button className="primary" variant="primary" id="startCamera" onClick={() => void startCamera()}>
                  Bật camera
                </Button>
              </div>
            )}
            {cameraLive && (
              <div id="cameraGrid" className="camera-grid">
                {Array.from({ length: 9 }, (_, i) => (
                  <span key={i} className={liveColors ? 'detected' : ''} style={liveColors ? { ['--detected' as string]: palette[liveColors[i]] } : undefined}>
                    {liveColors ? liveColors[i] : ''}
                  </span>
                ))}
              </div>
            )}
            {cameraLive && (
              <div id="liveBadge" className={'live-badge' + (liveStable ? ' stable' : '')} aria-live="polite">
                {liveLabel}
              </div>
            )}
          </div>
          <div className="auto-scan-controls">
            <label className="auto-switch">
              <Checkbox
                id="autoCapture"
                checked={autoCapture}
                aria-label="Tự động chụp và chuyển mặt"
                onCheckedChange={checked => {
                  setAutoCapture(checked === true);
                  liveRef.current = resetLive(Date.now() + 400);
                }}
              />
              <span>Tự động chụp và chuyển mặt</span>
            </label>
            <span id="autoHint" className="scan-small">
              {autoCapture ? 'Giữ yên khoảng 1–2 giây' : 'Bấm nút Chụp mặt này'}
            </span>
          </div>
          <div className="camera-actions flex flex-wrap items-center gap-2">
            <Button
              id="captureFace"
              className="primary h-11"
              variant="primary"
              disabled={!cameraLive}
              onClick={() => {
                try {
                  const v = videoRef.current;
                  if (!v) throw Error('Chưa có ảnh camera.');
                  setAutoCapture(false);
                  const sampled = sampleFace(v, v.videoWidth, v.videoHeight, false, sampleCanvas, cameraBoxRef.current, scanFace, scanRaw);
                  captured(sampled.raw);
                } catch (e) {
                  setCameraStatus(e instanceof Error ? e.message : String(e));
                }
              }}
            >
              Chụp mặt này
            </Button>
            <Button className="h-11" id="stopCamera" disabled={!cameraLive} onClick={stopScanner}>
              Tắt camera
            </Button>
            <label className="file-action inline-flex h-11 items-center">
              Chọn ảnh
              <Input
                id="photoFace"
                type="file"
                accept="image/*"
                capture="environment"
                aria-label="Chọn ảnh mặt Rubik"
                onChange={async e => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const url = URL.createObjectURL(f);
                  const img = new Image();
                  try {
                    img.src = url;
                    await img.decode();
                    setAutoCapture(false);
                    const sampled = sampleFace(img, img.naturalWidth, img.naturalHeight, true, sampleCanvas, cameraBoxRef.current, scanFace, scanRaw);
                    captured(sampled.raw);
                  } catch {
                    setCameraStatus('Không đọc được ảnh. Chọn ảnh khác hoặc nhập màu thủ công.');
                  } finally {
                    URL.revokeObjectURL(url);
                    e.target.value = '';
                  }
                }}
              />
            </label>
          </div>
          <p id="cameraStatus" className="scan-status" role="status">
            {cameraStatus}
          </p>
          <p className="scan-small">Căn mặt vuông góc với camera, tránh ánh sáng phản chiếu. Nếu không cấp quyền camera, bạn vẫn có thể nhập màu bên cạnh hoặc chọn ảnh vuông cận mặt Rubik.</p>
          <div className="scan-share flex flex-wrap items-center gap-2">
            <Button
              className="h-11"
              id="copyScanCode"
              disabled={!scanComplete}
              aria-label="Sao chép mã"
              onClick={() => currentScan && void copyText(currentScan)}
            >
              Sao chép mã
            </Button>
            <Button
              className="h-11"
              id="copyScanLink"
              disabled={!scanComplete}
              aria-label="Sao chép liên kết"
              onClick={() => {
                if (!currentScan) return;
                const link = scanShareLink(currentScan, location.origin, location.pathname);
                if (link.ok) void copyText(link.href);
              }}
            >
              Sao chép liên kết
            </Button>
            {!scanComplete ? <span className="scan-small">Cần quét đủ 6 mặt</span> : null}
            {copyFeedback ? <span className="scan-small">{copyFeedback}</span> : null}
            <div className="scan-paste flex flex-wrap items-center gap-2">
              <Input
                id="pasteScan"
                className="h-11 min-w-[12rem] flex-1"
                value={pasteValue}
                onChange={e => setPasteValue(e.target.value)}
                placeholder="Dán mã hoặc liên kết quét"
                aria-label="Dán mã hoặc liên kết quét"
              />
              <Button className="h-11" id="loadScanCode" aria-label="Nạp mã" onClick={() => applyImportedScan(pasteValue)}>
                Nạp mã
              </Button>
            </div>
          </div>
        </div>
        <div className="scan-card">
          <div className="scan-card-head">
            <div>
              <span className="case-tag">KIỂM TRA MÀU</span>
              <h3>Chọn mặt để quét</h3>
            </div>
          </div>
          <div id="scanFaces" className="scan-faces">
            {scanOrder.map(f => (
              <Button
                key={f}
                variant="outline"
                className={'scan-face h-auto min-w-0 justify-start whitespace-normal font-medium ' + (f === scanFace ? 'selected' : '')}
                data-face={f}
                aria-pressed={f === scanFace}
                onClick={() => {
                  setScanFace(f);
                  setPaint(f);
                  liveRef.current = resetLive(Date.now() + 400);
                  if (savedFaces.has(f)) setAutoCapture(false);
                }}
              >
                <span className="face-mini">
                  {scanColors[f].map((c, i) => (
                    <i key={i} style={{ background: scanColor(c) }} />
                  ))}
                </span>
                <span>
                  {scanNames[f]} {savedFaces.has(f) ? '✓' : ''}
                </span>
              </Button>
            ))}
          </div>
          <div className="edit-face">
            <div>
              <h4 id="editTitle">Mặt {scanNames[scanFace].toLowerCase()}</h4>
              <div id="editGrid" className="edit-grid">
                {scanColors[scanFace].map((c, i) => (
                  <Button
                    key={i}
                    type="button"
                    variant="ghost"
                    disabled={i === 4}
                    className="h-auto min-w-0 rounded-[5px] p-0 disabled:opacity-100"
                    style={{ background: scanColor(c) }}
                    aria-label={'Ô ' + (i + 1) + ': ' + (c ? scanNames[c] : 'chưa nhập')}
                    data-cell={i}
                    onClick={() => {
                      setAutoCapture(false);
                      setScanColors(prev => {
                        const next = { ...prev, [scanFace]: prev[scanFace].slice() };
                        next[scanFace][i] = paint;
                        return next;
                      });
                      setManualEdits(prev => {
                        const set = new Set(prev[scanFace] ?? []);
                        set.add(i);
                        return { ...prev, [scanFace]: set };
                      });
                    }}
                  >
                    {i === 4 ? '●' : c ? '' : '?'}
                  </Button>
                ))}
              </div>
            </div>
            <div className="edit-how">
              <p>Chọn màu bên dưới, rồi chạm vào ô cần sửa.</p>
              <div id="colorChoices" className="color-choices">
                {scanOrder.map(f => (
                  <Button
                    key={f}
                    variant="ghost"
                    className={'h-auto min-w-0 flex-col gap-[5px] whitespace-normal px-[2px] py-[9px] text-xs font-medium ' + (paint === f ? 'active' : '')}
                    data-paint={f}
                    aria-pressed={paint === f}
                    aria-label={'Tô màu ' + scanNames[f]}
                    onClick={() => setPaint(f)}
                  >
                    <i style={{ background: palette[f] }} />
                    {scanNames[f]}
                  </Button>
                ))}
              </div>
              <p id="colorCounts" className="scan-small">
                {scanOrder.map(f => scanNames[f] + ': ' + flat.filter(c => c === f).length + '/9').join(' · ')}
              </p>
            </div>
          </div>
          <div className="scan-footer flex flex-wrap items-center gap-2">
            <Button className="h-11" id="nextFace" disabled={scanColors[scanFace].some(x => !x)} onClick={() => advanceFace()}>
              Lưu mặt & tiếp tục
            </Button>
            <Button
              id="solveScanned"
              className="primary h-11"
              variant="primary"
              disabled={savedFaces.size !== 6 || solving}
              onClick={() => {
                setSolving(true);
                setScanError('');
                setCandidates(null);
                window.setTimeout(() => {
                  try {
                    if (!colorCountsOK(scanColors)) throw Error('Mỗi màu cần đúng 9 ô. Hãy sửa màu nhận diện bị sai.');
                    const found = findScanSolutions(scanColors);
                    if (!found.length) {
                      setScanError('Đủ 9 ô mỗi màu nhưng không tạo thành khối Rubik hợp lệ, kể cả sau khi thử mọi hướng xoay ảnh. Hãy kiểm tra lại màu hoặc quét lại các mặt.');
                      return;
                    }
                    if (shouldAutoOpen(found)) openSolution(found[0]);
                    else setCandidates(found);
                  } catch (e) {
                    setScanError(e instanceof Error ? e.message : String(e));
                  } finally {
                    setSolving(false);
                  }
                }, 30);
              }}
            >
              {solving ? 'Đang kiểm tra hướng…' : 'Tính lời giải CFOP'}
            </Button>
          </div>
          <p id="scanError" className="scan-error" role="alert">
            {scanError}
          </p>
          {candidates && (
            <div id="scanRepair" className="scan-repair">
              <h4>{candidates.length === 1 ? 'Đã tìm được trạng thái hợp lệ' : 'Có nhiều cách hiệu chỉnh hợp lệ'}</h4>
              <p>
                {candidates.length === 1
                  ? 'Hướng các mặt hoặc quy ước màu đã được hiệu chỉnh. So khớp với Rubik thật trước khi giải.'
                  : 'Không thể tự xác định chính xác hướng quét. So sánh các mặt bên dưới với Rubik thật và chọn trạng thái khớp, hoặc quét lại.'}
              </p>
              {candidates.map((c, i) => (
                <div className="repair-candidate" key={i}>
                  <b>{correctionSummary(c)}</b>
                  <div className="candidate-faces">
                    {scanOrder.map(f => (
                      <div key={f}>
                        <small>{scanNames[swapSide(f, c.swap) as Face]}</small>
                        <div className="candidate-grid">
                          {gridIndices(f).map(idx => (
                            <i key={idx} style={{ background: palette[swapSide(c.state[idx], c.swap) as Face] }} />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                  <Button className="primary" variant="primary" data-candidate={i} onClick={() => openSolution(c)}>
                    Dùng trạng thái này
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <Dialog open={!!manualCopy} onOpenChange={open => { if (!open) setManualCopy(''); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Sao chép thủ công</DialogTitle>
            <DialogDescription>Trình duyệt không cho phép sao chép tự động. Hãy sao chép nội dung bên dưới.</DialogDescription>
          </DialogHeader>
          <Textarea
            ref={manualCopyRef}
            id="manualCopyScan"
            readOnly
            value={manualCopy}
            aria-label="Nội dung để sao chép thủ công"
            onFocus={e => e.currentTarget.select()}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
