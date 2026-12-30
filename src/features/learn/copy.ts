import type { LearnCase } from '@/learn/data';

export const COLOR_NAME: Record<string, string> = {
  U: 'vàng',
  D: 'trắng',
  R: 'đỏ',
  L: 'cam',
  F: 'xanh lá',
  B: 'xanh dương',
};

export const FACE_NAME: Record<string, string> = {
  R: 'mặt phải',
  L: 'mặt trái',
  U: 'mặt trên',
  D: 'mặt dưới',
  F: 'mặt trước',
  B: 'mặt sau',
};

const SLOT_LABEL: Record<string, string> = {
  '0,1,1': 'cạnh trên mặt trước',
  '1,1,0': 'cạnh trên mặt phải',
  '0,1,-1': 'cạnh trên mặt sau',
  '-1,1,0': 'cạnh trên mặt trái',
  '0,-1,1': 'cạnh dưới mặt trước',
  '1,-1,1': 'góc dưới trước phải',
  '1,0,1': 'khe giữa trước phải',
  '-1,0,1': 'khe giữa trước trái',
};

export function describeMove(move: string) {
  const face = FACE_NAME[move[0]] ?? move[0];
  if (move.endsWith('2')) return `Xoay ${face} 180°`;
  if (move.endsWith("'")) return `Xoay ${face} 90° ngược chiều kim đồng hồ`;
  return `Xoay ${face} 90° theo chiều kim đồng hồ`;
}

export function describePiece(colors?: string[]) {
  if (!colors?.length) return 'Các viên thuộc mục tiêu của bài này';
  const kind = colors.length === 2 ? 'cạnh' : colors.length === 3 ? 'góc' : 'viên';
  return `Viên ${kind} ${colors.map(color => COLOR_NAME[color] ?? color).join('–')}`;
}

export function describeSlot(slot?: string) {
  if (!slot) return 'Theo mục tiêu của bài';
  return SLOT_LABEL[slot] ?? `Vị trí ${slot}`;
}

export function holdingText() {
  return 'Giữ mặt trên màu vàng và mặt trước màu xanh lá. Xoay góc nhìn không đổi hướng cầm.';
}

export function repetitionNote(learnCase: LearnCase) {
  if (learnCase.procedure === 'repeat-corner') {
    return `Lặp lại R U R' U' đến khi góc trắng vào đúng chỗ, tối đa ${learnCase.maxRepeats ?? 5} lần.`;
  }
  if (learnCase.procedure === 'sune') {
    return 'Căn hướng cầm rồi lặp công thức đến khi cả mặt vàng hướng lên.';
  }
  if (learnCase.procedure === 'second-layer') {
    return 'Nhận diện lại cạnh giữa sau mỗi lần chèn, lặp đến khi đủ bốn cạnh.';
  }
  if (learnCase.iterations > 1) {
    return `Lặp công thức ${learnCase.iterations} lần và nhận diện lại trạng thái giữa các lần.`;
  }
  return null;
}

export function prefersReducedMotion() {
  try {
    return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
  } catch {
    return false;
  }
}
