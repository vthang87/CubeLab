import { apply, inverse, solved } from '@/core/cube';

export const SUNE = "R U R' U R U2 R'";
export const SEXY = "R U R' U'";
export const CORNER_SHORTCUT = "F' U' F";
export const ANTISUNE = "R U2 R' U' R U' R'";
export const YELLOW_CROSS_ALG = "F R U R' U' F'";
export const OCLL_H = "R U R' U R U' R' U R U2 R'";
export const OCLL_PI = "R U2 R2 U' R2 U' R2 U2 R";
export const UA_PERM = "R U' R U R U R U' R' U' R2";
export const RIGHT_INSERT = "U R U' R' U' F' U F";
export const LEFT_INSERT = "U' L' U L U F U' F'";

// Plan mục 1.3 gợi ý R' D' R D. Đó là biến thể cầm trắng ở trên.
// Giáo trình này giữ trắng ở D, góc ở UFR, và lặp R U R' U' tối đa 5 lần.
export const CORNER_PLAN_VARIANT = "R' D' R D";

export type CaseStep = {
  auf: string;
  formula: string;
};

export type CaseProcedure = 'repeat-corner' | 'sune' | 'second-layer';

export type LearnCase = {
  id: string;
  lessonId: string;
  title: string;
  initial: string;
  formula: string;
  auf: string;
  iterations: number;
  steps: CaseStep[];
  holding: { up: 'U'; front: 'F' };
  procedure?: CaseProcedure;
  maxRepeats?: number;
  optionalShortcut?: string;
  setupMoves?: string;
  demo?: boolean;
  targetCubie?: string[];
  targetSlot?: string;
  recognition?: string;
};

export type LearnLesson = {
  id: string;
  layerId: string;
  title: string;
  goal: string;
  caseIds: string[];
};

export type LearnLayer = {
  id: string;
  title: string;
  lessonIds: string[];
};

const HOLDING = { up: 'U' as const, front: 'F' as const };

function fromSolved(alg: string) {
  return alg.trim() ? apply(solved, alg) : solved;
}

function inverseSetup(alg: string) {
  return apply(solved, inverse(alg));
}

function makeCase(
  partial: Omit<LearnCase, 'holding' | 'steps' | 'iterations' | 'auf' | 'formula'> &
    Partial<
      Pick<
        LearnCase,
        | 'holding'
        | 'steps'
        | 'iterations'
        | 'auf'
        | 'formula'
        | 'procedure'
        | 'maxRepeats'
        | 'optionalShortcut'
        | 'setupMoves'
        | 'demo'
        | 'recognition'
      >
    >,
): LearnCase {
  const steps = partial.steps ?? [{ auf: partial.auf ?? '', formula: partial.formula ?? '' }];
  return {
    holding: HOLDING,
    auf: partial.auf ?? steps[0]?.auf ?? '',
    formula: partial.formula ?? steps[0]?.formula ?? '',
    iterations: partial.iterations ?? steps.length,
    steps,
    ...partial,
  };
}

const daisy = fromSolved('F2 R2 B2 L2');
const daisyTwisted = apply(daisy, 'U');
const yellowCrossState = solved;
const lineState = inverseSetup(YELLOW_CROSS_ALG);
const ellState = fromSolved(YELLOW_CROSS_ALG);
const dotState = fromSolved(`${YELLOW_CROSS_ALG} ${YELLOW_CROSS_ALG} U ${YELLOW_CROSS_ALG}`);

const suneOneUp = fromSolved(SUNE);
const suneNoUp = fromSolved(`${SUNE} ${SUNE}`);
const suneTwoUp = fromSolved(`${inverse(SUNE).join(' ')} U ${SUNE}`);

function remapAlg(alg: string, map: Record<string, string>) {
  return alg
    .trim()
    .split(/\s+/)
    .map(token => (map[token[0]] ?? token[0]) + token.slice(1))
    .join(' ');
}

const Y_HOLD = { F: 'R', R: 'B', B: 'L', L: 'F', U: 'U', D: 'D' };
const YP_HOLD = { F: 'L', L: 'B', B: 'R', R: 'F', U: 'U', D: 'D' };
const extractFR = inverse(RIGHT_INSERT).join(' ');
const extractFL = inverse(LEFT_INSERT).join(' ');
const extractBR = remapAlg(extractFR, Y_HOLD);
const extractBL = remapAlg(extractFL, YP_HOLD);
const fourMiddleUnsolved = fromSolved(`${extractFR} U ${extractFL} U ${extractBR} U ${extractBL}`);

export const learnCases: LearnCase[] = [
  makeCase({
    id: '1.1-down',
    lessonId: '1.1',
    title: 'Cạnh trắng tầng dưới, mặt trắng hướng xuống',
    initial: fromSolved("B R2 D L' F"),
    formula: 'U R2',
    steps: [{ auf: 'U', formula: 'R2' }],
    targetCubie: ['D', 'F'],
    targetSlot: '1,1,0',
    recognition:
      'Cạnh trắng–xanh lá đang ở tầng dưới, mặt trắng hướng xuống. Đã có một cánh hoa trên mặt vàng. Xoay U để đưa cánh hoa cũ ra khỏi chỗ trống, rồi xoay mặt bên 180° để đưa cạnh trắng lên.',
  }),
  makeCase({
    id: '1.1-middle',
    lessonId: '1.1',
    title: 'Cạnh trắng ở tầng giữa',
    initial: fromSolved("B R2 B2 D' L2 U2 L F2"),
    formula: 'U R',
    steps: [{ auf: 'U', formula: 'R' }],
    targetCubie: ['D', 'R'],
    targetSlot: '1,1,0',
    recognition:
      'Cạnh trắng–đỏ đang ở tầng giữa, mặt trắng quay sang mặt trước. Cánh hoa trắng–xanh lá đã nằm trên mặt vàng, đúng chỗ cạnh này cần lên. Xoay U để đưa cánh hoa cũ sang chỗ khác, rồi xoay R một lần để mặt trắng hướng lên.',
  }),
  makeCase({
    id: '1.1-flip',
    lessonId: '1.1',
    title: 'Cạnh trắng trên mặt vàng nhưng bị lật',
    initial: fromSolved("R B L' F' R U"),
    formula: "F U' R",
    targetCubie: ['D', 'F'],
    targetSlot: '1,1,0',
    recognition:
      'Cạnh trắng–xanh lá đã ở tầng trên nhưng mặt trắng quay sang bên. Dùng F U\' R để lật cạnh, giữ mặt trắng hướng lên quanh tâm vàng.',
  }),
  makeCase({
    id: '1.1-side',
    lessonId: '1.1',
    title: 'Cạnh trắng tầng dưới, mặt trắng quay ngang',
    initial: fromSolved("B2 D R F L'"),
    formula: "F' R",
    targetCubie: ['D', 'F'],
    targetSlot: '1,1,0',
    recognition:
      'Cạnh trắng–xanh lá ở tầng dưới nhưng mặt trắng quay ngang. Xoay F\' để đưa cạnh lên, rồi xoay R để mặt trắng hướng lên. Cánh hoa đã có phải còn nguyên.',
  }),
  makeCase({
    id: '1.1-last',
    lessonId: '1.1',
    title: 'Cánh hoa cuối',
    initial: fromSolved("F2 R2 B2 L D L' U"),
    formula: "U' L2",
    steps: [{ auf: "U'", formula: 'L2' }],
    targetCubie: ['D', 'L'],
    targetSlot: '-1,1,0',
    recognition:
      'Ba cánh hoa đã nằm quanh tâm vàng. Cạnh trắng–cam còn ở tầng dưới. Xoay U\' để trống chỗ, rồi L2 đưa cánh hoa cuối lên mà không làm mất ba cánh cũ.',
  }),
  makeCase({
    id: '1.2-matched',
    lessonId: '1.2',
    title: 'Hạ chữ thập từ bông hoa đã khớp màu',
    initial: daisy,
    formula: 'F2 R2 B2 L2',
    targetCubie: ['D', 'F'],
    targetSlot: '0,-1,1',
  }),
  makeCase({
    id: '1.2-align',
    lessonId: '1.2',
    title: 'Căn màu rồi hạ chữ thập',
    initial: daisyTwisted,
    steps: [
      { auf: "U'", formula: 'F2' },
      { auf: '', formula: 'R2 B2 L2' },
    ],
    formula: "U' F2 R2 B2 L2",
    targetCubie: ['D', 'F'],
    targetSlot: '0,-1,1',
  }),
  makeCase({
    id: '1.3-white-right',
    lessonId: '1.3',
    title: 'Góc trắng mặt phải',
    initial: fromSolved("R U' R'"),
    formula: SEXY,
    procedure: 'repeat-corner',
    maxRepeats: 5,
    targetCubie: ['D', 'F', 'R'],
    targetSlot: '1,-1,1',
  }),
  makeCase({
    id: '1.3-white-front',
    lessonId: '1.3',
    title: 'Góc trắng mặt trước',
    initial: fromSolved("F' U F"),
    formula: SEXY,
    procedure: 'repeat-corner',
    maxRepeats: 5,
    optionalShortcut: CORNER_SHORTCUT,
    targetCubie: ['D', 'F', 'R'],
    targetSlot: '1,-1,1',
  }),
  makeCase({
    id: '1.3-white-up',
    lessonId: '1.3',
    title: 'Góc trắng hướng lên',
    initial: fromSolved("R F R2 F' R'"),
    formula: SEXY,
    procedure: 'repeat-corner',
    maxRepeats: 5,
    targetCubie: ['D', 'F', 'R'],
    targetSlot: '1,-1,1',
  }),
  makeCase({
    id: '1.3-trapped',
    lessonId: '1.3',
    title: 'Góc kẹt cần đưa lên trước',
    initial: fromSolved("R U' R' U L' U' L"),
    formula: SEXY,
    procedure: 'repeat-corner',
    maxRepeats: 5,
    setupMoves: "L' U L U'",
    targetCubie: ['D', 'F', 'R'],
    targetSlot: '1,-1,1',
  }),
  makeCase({
    id: '2.1-ready',
    lessonId: '2.1',
    title: 'Cạnh giữa đã căn mặt trước',
    initial: inverseSetup(RIGHT_INSERT),
    formula: "U U'",
    demo: true,
    targetCubie: ['F', 'R'],
    targetSlot: '0,1,1',
  }),
  makeCase({
    id: '2.1-align',
    lessonId: '2.1',
    title: 'Căn cạnh giữa với tâm trước',
    initial: apply(inverseSetup(RIGHT_INSERT), 'U'),
    formula: "U'",
    targetCubie: ['F', 'R'],
    targetSlot: '0,1,1',
  }),
  makeCase({
    id: '2.2-right',
    lessonId: '2.2',
    title: 'Chèn cạnh sang phải',
    initial: inverseSetup(RIGHT_INSERT),
    formula: RIGHT_INSERT,
    targetCubie: ['F', 'R'],
    targetSlot: '1,0,1',
  }),
  makeCase({
    id: '2.3-left',
    lessonId: '2.3',
    title: 'Chèn cạnh sang trái',
    initial: inverseSetup(LEFT_INSERT),
    formula: LEFT_INSERT,
    targetCubie: ['F', 'L'],
    targetSlot: '-1,0,1',
  }),
  makeCase({
    id: '2.4-extract',
    lessonId: '2.4',
    title: 'Lấy cạnh lật khỏi khe giữa rồi chèn lại',
    initial: fromSolved(`${RIGHT_INSERT} U2 ${RIGHT_INSERT}`),
    steps: [
      { auf: '', formula: RIGHT_INSERT },
      { auf: 'U2', formula: RIGHT_INSERT },
    ],
    formula: RIGHT_INSERT,
    targetCubie: ['F', 'R'],
    targetSlot: '1,0,1',
  }),
  makeCase({
    id: '2.5-four',
    lessonId: '2.5',
    title: 'Hoàn tất cạnh tầng giữa còn lại',
    initial: fourMiddleUnsolved,
    formula: RIGHT_INSERT,
    procedure: 'second-layer',
    maxRepeats: 16,
    targetCubie: ['F', 'R'],
    targetSlot: '1,0,1',
  }),
  makeCase({
    id: '3.1-dot',
    lessonId: '3.1',
    title: 'Chấm vàng',
    initial: dotState,
    steps: [
      { auf: '', formula: YELLOW_CROSS_ALG },
      { auf: 'U2', formula: YELLOW_CROSS_ALG },
      { auf: '', formula: YELLOW_CROSS_ALG },
    ],
    formula: YELLOW_CROSS_ALG,
    iterations: 3,
  }),
  ...(['', 'U', 'U2', "U'"] as const).map((auf, index) =>
    makeCase({
      id: `3.1-L-${index}`,
      lessonId: '3.1',
      title: `Chữ L xoay ${index}`,
      initial: apply(ellState, auf),
      steps: [
        { auf: auf === '' ? '' : inverse(auf).join(' '), formula: YELLOW_CROSS_ALG },
        { auf: '', formula: YELLOW_CROSS_ALG },
      ],
      formula: YELLOW_CROSS_ALG,
      iterations: 2,
    }),
  ),
  makeCase({
    id: '3.1-line-h',
    lessonId: '3.1',
    title: 'Đường thẳng ngang',
    initial: lineState,
    formula: YELLOW_CROSS_ALG,
  }),
  makeCase({
    id: '3.1-line-v',
    lessonId: '3.1',
    title: 'Đường thẳng dọc',
    initial: apply(lineState, 'U'),
    auf: 'U',
    formula: YELLOW_CROSS_ALG,
    steps: [{ auf: 'U', formula: YELLOW_CROSS_ALG }],
  }),
  makeCase({
    id: '3.1-cross',
    lessonId: '3.1',
    title: 'Chữ thập vàng',
    initial: yellowCrossState,
    formula: "U U'",
    demo: true,
  }),
  makeCase({
    id: '3.2-oriented',
    lessonId: '3.2',
    title: 'Mặt vàng đã xong',
    initial: solved,
    formula: "U U'",
    demo: true,
  }),
  makeCase({
    id: '3.2-one',
    lessonId: '3.2',
    title: 'Một góc vàng hướng lên',
    initial: suneOneUp,
    formula: SUNE,
    procedure: 'sune',
    maxRepeats: 6,
  }),
  makeCase({
    id: '3.2-none',
    lessonId: '3.2',
    title: 'Không góc vàng hướng lên',
    initial: suneNoUp,
    formula: SUNE,
    procedure: 'sune',
    maxRepeats: 6,
  }),
  makeCase({
    id: '3.2-two',
    lessonId: '3.2',
    title: 'Hai góc vàng hướng lên',
    initial: suneTwoUp,
    formula: SUNE,
    procedure: 'sune',
    maxRepeats: 6,
  }),
  makeCase({
    id: '3.3-cycle',
    lessonId: '3.3',
    title: 'Xoay vòng ba góc',
    initial: inverseSetup("R' F R' B2 R F' R' B2 R2"),
    formula: "R' F R' B2 R F' R' B2 R2",
  }),
  makeCase({
    id: '3.4-ua',
    lessonId: '3.4',
    title: 'U-perm thuận',
    initial: inverseSetup(UA_PERM),
    formula: UA_PERM,
  }),
  makeCase({
    id: '3.4-ub',
    lessonId: '3.4',
    title: 'U-perm nghịch',
    initial: inverseSetup("R2 U R U R' U' R' U' R' U R'"),
    formula: "R2 U R U R' U' R' U' R' U R'",
  }),
];

export const learnLessons: LearnLesson[] = [
  {
    id: '1.1',
    layerId: '1',
    title: 'Tạo bông hoa trắng',
    goal: 'Bốn cạnh trắng quanh tâm vàng',
    caseIds: ['1.1-down', '1.1-middle', '1.1-flip', '1.1-side', '1.1-last'],
  },
  { id: '1.2', layerId: '1', title: 'Tạo chữ thập trắng', goal: 'Cạnh trắng khớp tâm bên', caseIds: ['1.2-matched', '1.2-align'] },
  {
    id: '1.3',
    layerId: '1',
    title: 'Đưa góc trắng về đúng vị trí',
    goal: 'Tầng trắng hoàn chỉnh',
    caseIds: ['1.3-white-right', '1.3-white-front', '1.3-white-up', '1.3-trapped'],
  },
  { id: '2.1', layerId: '2', title: 'Nhận diện viên cạnh tầng giữa', goal: 'Cạnh giữa căn với tâm trước', caseIds: ['2.1-ready', '2.1-align'] },
  { id: '2.2', layerId: '2', title: 'Chèn cạnh sang phải', goal: 'Cạnh vào khe F/R', caseIds: ['2.2-right'] },
  { id: '2.3', layerId: '2', title: 'Chèn cạnh sang trái', goal: 'Cạnh vào khe F/L', caseIds: ['2.3-left'] },
  { id: '2.4', layerId: '2', title: 'Lấy cạnh sai ra', goal: 'Cạnh F/R đúng khe, tầng trắng còn nguyên', caseIds: ['2.4-extract'] },
  { id: '2.5', layerId: '2', title: 'Luyện tập đủ bốn cạnh', goal: 'Hai tầng dưới hoàn chỉnh', caseIds: ['2.5-four'] },
  {
    id: '3.1',
    layerId: '3',
    title: 'Chữ thập vàng',
    goal: 'Bốn cạnh vàng hướng lên',
    caseIds: ['3.1-dot', '3.1-L-0', '3.1-L-1', '3.1-L-2', '3.1-L-3', '3.1-line-h', '3.1-line-v', '3.1-cross'],
  },
  {
    id: '3.2',
    layerId: '3',
    title: 'Hoàn thành mặt vàng',
    goal: 'Mặt vàng hoàn chỉnh',
    caseIds: ['3.2-oriented', '3.2-one', '3.2-none', '3.2-two'],
  },
  { id: '3.3', layerId: '3', title: 'Đưa góc vàng về đúng vị trí', goal: 'Góc tầng trên đúng chỗ', caseIds: ['3.3-cycle'] },
  { id: '3.4', layerId: '3', title: 'Đưa cạnh vàng về đúng vị trí', goal: 'Khối Rubik hoàn chỉnh', caseIds: ['3.4-ua', '3.4-ub'] },
];

export const learnLayers: LearnLayer[] = [
  { id: '1', title: 'Tầng 1 — mặt trắng', lessonIds: ['1.1', '1.2', '1.3'] },
  { id: '2', title: 'Tầng 2 — hai tầng dưới', lessonIds: ['2.1', '2.2', '2.3', '2.4', '2.5'] },
  { id: '3', title: 'Tầng 3 — hoàn thiện khối', lessonIds: ['3.1', '3.2', '3.3', '3.4'] },
];

export function getCase(id: string) {
  return learnCases.find(item => item.id === id) ?? null;
}

export function getLesson(id: string) {
  return learnLessons.find(item => item.id === id) ?? null;
}
