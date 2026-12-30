import { apply, f2, inverse, oll, pll, seq, solved, type CaseEntry } from '@/core/cube';

export type LibraryStage = 'cross' | 'f2l' | 'oll' | 'pll';

export const meta: Record<LibraryStage, { title: string; short: string; desc: string; color: string }> = {
  cross: { title: 'Cross · Tạo chữ thập', short: 'Chữ thập trắng', desc: 'Đưa 4 cạnh trắng về mặt dưới và khớp màu với các tâm bên. Luyện các tình huống mẫu.', color: 'var(--brand-soft)' },
  f2l: { title: 'F2L · Hai tầng đầu', short: 'Ghép cặp góc – cạnh', desc: 'Ghép góc trắng và cạnh tương ứng, đưa vào khe trước-phải. 41 trường hợp khác nhau (bỏ qua xoay U).', color: 'var(--cube-green)' },
  oll: { title: 'OLL · Định hướng tầng cuối', short: 'Làm vàng mặt trên', desc: '57 trường hợp định hướng mặt vàng; giữ nguyên hai tầng đầu.', color: 'var(--cube-yellow)' },
  pll: { title: 'PLL · Hoán vị tầng cuối', short: 'Đưa về đúng vị trí', desc: '21 trường hợp hoán vị tầng cuối, hoàn tất khối Rubik.', color: 'var(--cube-blue)' },
};

const crossAlgs = ["F2", "R2", "B2", "L2", "F R' F'", "R U R' F2", "U F2", "U' R2", "F2 U R2", "L2 U' B2", "R F' D R'", "D' F2 U R2"];
const cross = crossAlgs.map(a => ({ state: apply(solved, inverse(a)), alg: a }));

export type NamedCase = CaseEntry & { id: string; name: string; stage: string };

let cached: Record<LibraryStage, NamedCase[]> | null = null;

export function getLibraryData() {
  if (cached) return cached;
  const data: Record<LibraryStage, CaseEntry[]> = { cross, f2l: f2(), oll: oll(), pll: pll() };
  for (const [stage, list] of Object.entries(data) as [LibraryStage, CaseEntry[]][]) {
    list.sort((a, b) => seq(a.alg).length - seq(b.alg).length);
    list.forEach((c, i) => {
      c.id = stage + '-' + (i + 1);
      c.name = stage.toUpperCase() + ' ' + String(i + 1).padStart(2, '0');
      c.stage = stage;
    });
  }
  cached = data as Record<LibraryStage, NamedCase[]>;
  return cached;
}

export function stageIcons(key: LibraryStage) {
  let colors = Array(9).fill('var(--brand-border)');
  if (key === 'cross') for (const i of [1, 3, 4, 5, 7]) colors[i] = 'var(--cube-white)';
  if (key === 'f2l') colors = colors.map((_, i) => (i < 3 ? 'var(--brand-border)' : 'var(--cube-green)'));
  if (key === 'oll') colors = colors.map(() => 'var(--cube-yellow)');
  if (key === 'pll') colors = colors.map((_, i) => (i < 3 ? 'var(--cube-yellow)' : i % 3 === 0 ? 'var(--cube-red)' : i % 3 === 1 ? 'var(--cube-green)' : 'var(--cube-blue)'));
  return colors;
}

export function loadLearned() {
  try {
    return new Set<string>(JSON.parse(localStorage.getItem('cubelab-learned') || '[]'));
  } catch {
    return new Set<string>();
  }
}

export function saveLearned(learned: Set<string>) {
  localStorage.setItem('cubelab-learned', JSON.stringify([...learned]));
}
