import { useEffect, useMemo, useState } from 'react';
import { apply, inverse, moves, seq, solved } from '@/core/cube';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { LibraryPage, firstCase } from '@/features/library/LibraryPage';
import { getLibraryData, loadLearned, saveLearned, stageIcons, type LibraryStage } from '@/features/library/libraryData';
import { ScannerPage } from '@/features/scanner/ScannerPage';
import { resolveScanSearch } from '@/features/scanner/scanCodec';
import type { LibraryCase } from '@/features/player/playback';
import { LearnHome } from '@/features/learn/LearnHome';
import { LessonScreen } from '@/features/learn/LessonScreen';
import { loadLearnProgress, markLessonPractice, saveLearnProgress, type LearnProgress } from '@/learn/progress';

type Area = 'learn' | 'advanced';
type AdvancedTab = 'scan' | 'library' | 'practice' | 'notation';

export default function App() {
  const data = useMemo(() => getLibraryData(), []);
  const imported = resolveScanSearch(location.search);
  const scanLanding = imported.ok || (!imported.ok && !imported.absent);
  const [area, setArea] = useState<Area>(scanLanding ? 'advanced' : 'learn');
  const [advancedTab, setAdvancedTab] = useState<AdvancedTab>('scan');
  const [stage, setStage] = useState<LibraryStage>('cross');
  const [current, setCurrent] = useState<LibraryCase>(() => firstCase('cross'));
  const [learned, setLearned] = useState<Set<string>>(() => loadLearned());
  const [hideTokens, setHideTokens] = useState(false);
  const [caseDescOverride, setCaseDescOverride] = useState<string | null>(null);
  const [practiceStage, setPracticeStage] = useState<LibraryStage>('cross');
  const [scramble, setScramble] = useState('');
  const [scrambleError, setScrambleError] = useState('');
  const [learnProgress, setLearnProgress] = useState<LearnProgress>(() => loadLearnProgress());
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [openLessonId, setOpenLessonId] = useState<string | null>(null);
  const total = Object.values(data).flat().length;

  useEffect(() => {
    saveLearned(learned);
  }, [learned]);

  const switchStage = (k: LibraryStage) => {
    setStage(k);
    setArea('advanced');
    setAdvancedTab('library');
    setCurrent(data[k][0]);
    setHideTokens(false);
    setCaseDescOverride(null);
  };

  return (
    <>
      <header>
        <div className="brand">
          <picture>
            <source media="(max-width: 420px)" srcSet="./symbol.svg" />
            <img className="brand-logo" src="./logo-primary.svg" alt="CubeLab" />
          </picture>
        </div>
        <Tabs value={area} onValueChange={value => setArea(value as Area)}>
          <TabsList>
            <TabsTrigger value="learn" className="nav min-h-11" data-area="learn">
              Học Rubik
            </TabsTrigger>
            <TabsTrigger value="advanced" className="nav min-h-11" data-area="advanced">
              Nâng cao
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <span className="header-label">
          <span className="dot" /> Học từng tầng
        </span>
      </header>
      <main>
        {area === 'learn' && !openLessonId && (
          <LearnHome
            progress={learnProgress}
            selectedLayerId={selectedLayerId}
            onSelectLayer={setSelectedLayerId}
            onOpenLesson={lessonId => {
              const next = { ...learnProgress, currentLessonId: lessonId };
              setLearnProgress(next);
              saveLearnProgress(next);
              setOpenLessonId(lessonId);
            }}
          />
        )}
        {area === 'learn' && openLessonId && (
          <LessonScreen
            key={openLessonId}
            lessonId={openLessonId}
            progress={learnProgress}
            onBack={() => setOpenLessonId(null)}
            onSelectCase={caseId => {
              setLearnProgress(prev => {
                if (prev.currentCaseId === caseId && prev.currentLessonId === openLessonId) return prev;
                const next = { ...prev, currentLessonId: openLessonId, currentCaseId: caseId };
                saveLearnProgress(next);
                return next;
              });
            }}
            onPracticeSuccess={() => {
              setLearnProgress(prev => {
                const next = markLessonPractice(prev, openLessonId, true);
                saveLearnProgress(next);
                return next;
              });
            }}
            onOpenLesson={lessonId => {
              const next = { ...learnProgress, currentLessonId: lessonId };
              setLearnProgress(next);
              saveLearnProgress(next);
              setOpenLessonId(lessonId);
            }}
          />
        )}
        {area === 'advanced' && (
          <>
            <Tabs value={advancedTab} onValueChange={value => setAdvancedTab(value as AdvancedTab)}>
              <TabsList className="advanced-tabs">
                <TabsTrigger value="scan" className="nav min-h-11" data-page="scan">
                  Giải tự động
                </TabsTrigger>
                <TabsTrigger value="library" className="nav min-h-11" data-page="learn">
                  Thư viện CFOP
                </TabsTrigger>
                <TabsTrigger value="practice" className="nav min-h-11" data-page="practice">
                  Luyện tập
                </TabsTrigger>
                <TabsTrigger value="notation" className="nav min-h-11" data-page="notation">
                  Ký hiệu
                </TabsTrigger>
              </TabsList>
            </Tabs>
            {advancedTab !== 'scan' && (
              <section className="intro">
                <div>
                  <div className="eyebrow">PHƯƠNG PHÁP CFOP</div>
                  <h1>
                    Hiểu cách xoay.
                    <br />
                    <span>Giải nhanh hơn.</span>
                  </h1>
                  <p>Khám phá từng trường hợp, xem thuật toán hoạt động trên Rubik 3D và luyện tập theo nhịp của bạn.</p>
                </div>
                <div className="progress">
                  <div>
                    <span>Tiến độ học tập</span>
                    <b id="progressText">
                      {learned.size} / {total}
                    </b>
                  </div>
                  <div className="track">
                    <i id="progressBar" style={{ width: (learned.size / total) * 100 + '%' }} />
                  </div>
                  <small>Công thức đã đánh dấu thuộc</small>
                </div>
              </section>
            )}
            {advancedTab === 'library' && (
              <section className="stages" id="stages">
                {(Object.entries(data) as [LibraryStage, typeof data.cross][]).map(([k, list]) => (
                  <Button
                    key={k}
                    variant="outline"
                    className={'stage h-auto justify-start whitespace-normal font-[650] ' + (stage === k ? 'active' : '')}
                    data-stage={k}
                    aria-pressed={stage === k}
                    onClick={() => switchStage(k)}
                  >
                    <span className="stage-icon">
                      {stageIcons(k).map((c, i) => (
                        <span key={i} style={{ background: c }} />
                      ))}
                    </span>
                    <span>
                      <b>{k.toUpperCase()}</b>
                      <small>
                        {getLibraryData()[k] && (k === 'cross' ? 'Chữ thập trắng' : k === 'f2l' ? 'Ghép cặp góc – cạnh' : k === 'oll' ? 'Làm vàng mặt trên' : 'Đưa về đúng vị trí')} · {list.length}
                      </small>
                    </span>
                  </Button>
                ))}
              </section>
            )}
          </>
        )}
        <section id="scan" className={'page' + (area === 'advanced' && advancedTab === 'scan' ? '' : ' hidden')}>
          <ScannerPage active={area === 'advanced' && advancedTab === 'scan'} importedSearch={location.search} />
        </section>
        {area === 'advanced' && advancedTab === 'library' && (
          <LibraryPage
            stage={stage}
            current={current}
            learned={learned}
            hideTokens={hideTokens}
            caseDescOverride={caseDescOverride}
            onSelect={c => {
              setCurrent(c);
              setHideTokens(false);
              setCaseDescOverride(null);
            }}
            onMark={() => {
              setLearned(prev => {
                const next = new Set(prev);
                if (next.has(current.id)) next.delete(current.id);
                else next.add(current.id);
                return next;
              });
            }}
          />
        )}
        {area === 'advanced' && advancedTab === 'notation' && (
          <section id="notation" className="page">
            <h2>Ký hiệu xoay</h2>
            <p className="muted">Nhìn thẳng vào mặt được chọn. Một chữ cái là xoay 90° theo chiều kim đồng hồ; dấu ' là ngược chiều, và 2 là 180°.</p>
            <div className="notation-grid" id="notationGrid">
              {Object.entries({ R: 'Mặt phải', L: 'Mặt trái', U: 'Mặt trên', D: 'Mặt dưới', F: 'Mặt trước', B: 'Mặt sau' }).map(([k, v]) => (
                <div className="notation-card" key={k}>
                  <strong>{k}</strong>
                  <div>
                    <b>{v}</b>
                    <p>
                      {k} · {k}' · {k}2
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
        {area === 'advanced' && advancedTab === 'practice' && (
          <section id="practice" className="page">
            <Card className="practice-box">
              <h2>Luyện công thức ngẫu nhiên</h2>
              <p id="practiceDesc">Chọn nhóm và thử nhận dạng trước khi xem lời giải.</p>
              <div className="flex flex-wrap items-center gap-3">
                <Select value={practiceStage} onValueChange={v => setPracticeStage(v as LibraryStage)}>
                  <SelectTrigger id="practiceStage" className="h-11 w-40" aria-label="Chọn nhóm luyện tập">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cross">Cross</SelectItem>
                    <SelectItem value="f2l">F2L</SelectItem>
                    <SelectItem value="oll">OLL</SelectItem>
                    <SelectItem value="pll">PLL</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  className="primary h-11"
                  variant="primary"
                  id="random"
                  onClick={() => {
                    const list = data[practiceStage];
                    const c = list[Math.floor(Math.random() * list.length)];
                    switchStage(practiceStage);
                    setCurrent(c);
                    setHideTokens(true);
                    setCaseDescOverride('Thử nhận dạng trường hợp trước khi xem công thức.');
                    window.setTimeout(() => setHideTokens(false), 3500);
                    requestAnimationFrame(() => document.getElementById('viewer')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
                  }}
                >
                  Chọn trường hợp
                </Button>
              </div>
              <div id="practiceResult" />
            </Card>
            <Card className="practice-box">
              <h2>Kiểm tra chuỗi xáo trộn</h2>
              <p>Nhập một chuỗi xoay từ khối đã giải. CubeLab sẽ mô phỏng và đưa ra chuỗi đảo ngược để giải lại (không phải bộ giải CFOP tự động cho trạng thái màu nhập tay).</p>
              <Textarea id="scramble" placeholder="R U R' U' F2 D" value={scramble} onChange={e => setScramble(e.target.value)} />
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  className="primary h-11"
                  variant="primary"
                  id="solveScramble"
                  onClick={() => {
                    const a = seq(scramble.replaceAll('’', "'").toUpperCase());
                    if (!a.length || a.some(m => !moves[m])) {
                      setScrambleError("Nhập chuỗi hợp lệ bằng R, L, U, D, F, B và dấu ' hoặc 2.");
                      return;
                    }
                    setScrambleError('');
                    setArea('advanced');
                    setAdvancedTab('library');
                    setCurrent({ stage: 'custom', id: 'custom', name: 'Giải chuỗi xáo trộn', state: apply(solved, a), alg: inverse(a).join(' ') });
                    requestAnimationFrame(() => document.getElementById('viewer')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
                  }}
                >
                  Mô phỏng chuỗi giải
                </Button>
              </div>
              <p id="scrambleError">{scrambleError}</p>
            </Card>
          </section>
        )}
      </main>
      <footer>
        CubeLab <span>·</span> Học Rubik theo cách trực quan
      </footer>
    </>
  );
}
