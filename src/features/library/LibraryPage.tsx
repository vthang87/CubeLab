import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LibraryViewer } from '@/features/player/LibraryViewer';
import { MiniCube } from './MiniCube';
import { getLibraryData, meta, type LibraryStage, type NamedCase } from './libraryData';
import type { LibraryCase } from '@/features/player/playback';

type Props = {
  stage: LibraryStage;
  current: LibraryCase;
  learned: Set<string>;
  hideTokens: boolean;
  caseDescOverride: string | null;
  onSelect: (c: LibraryCase) => void;
  onMark: () => void;
};

export function LibraryPage({ stage, current, learned, hideTokens, caseDescOverride, onSelect, onMark }: Props) {
  const data = useMemo(() => getLibraryData(), []);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const cases = data[stage].filter(
    c => (!query || (c.name + ' ' + c.alg).toUpperCase().includes(query.toUpperCase().trim())) && (filter === 'all' || learned.has(c.id) === (filter === 'done')),
  );

  return (
    <section id="learn" className="page">
      <div className="section-head">
        <div>
          <h2 id="stageTitle">{meta[stage].title}</h2>
          <p id="stageDesc">{meta[stage].desc}</p>
        </div>
        <div className="filters flex flex-wrap items-center gap-2">
          <Input id="search" className="h-11 min-w-[12rem] flex-1" placeholder="Tìm công thức..." aria-label="Tìm công thức" value={query} onChange={e => setQuery(e.target.value)} />
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger id="filter" className="h-11 w-40" aria-label="Lọc tiến độ">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả</SelectItem>
              <SelectItem value="new">Chưa thuộc</SelectItem>
              <SelectItem value="done">Đã thuộc</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="workspace">
        <aside className="case-panel">
          <div className="list-head">
            <b>TRƯỜNG HỢP</b>
            <span id="caseCount">{cases.length} mẫu</span>
          </div>
          <div id="cases" className="cases">
            {cases.length ? (
              cases.map(c => (
                <Button
                  key={c.id}
                  variant="ghost"
                  className={'case-item h-auto w-full justify-start whitespace-normal font-medium ' + (current.id === c.id ? 'active' : '')}
                  data-id={c.id}
                  aria-pressed={current.id === c.id}
                  onClick={() => onSelect(c)}
                >
                  <MiniCube state={c.state} pitch={stage === 'cross' ? -0.5 : 0.53} />
                  <div>
                    <b>{c.name}</b>
                    <small>{c.alg}</small>
                  </div>
                  <span className="check">{learned.has(c.id) ? '✓' : ''}</span>
                </Button>
              ))
            ) : (
              <p style={{ padding: 12 }}>Không có trường hợp phù hợp.</p>
            )}
          </div>
        </aside>
        <LibraryViewer current={current} learned={learned} hideTokens={hideTokens} caseDescOverride={caseDescOverride} onMark={onMark} />
      </div>
      <div className="note">
        <strong>Lưu ý:</strong> Các trường hợp F2L, OLL và PLL được sinh và kiểm tra bằng mô hình khối Rubik. Số thứ tự của CubeLab là riêng, không phải mã trường hợp CFOP chuẩn; công thức ưu tiên dễ phân tích theo phép ghép, chưa tối ưu số nước.
      </div>
    </section>
  );
}

export function firstCase(stage: LibraryStage): NamedCase {
  return getLibraryData()[stage][0];
}
