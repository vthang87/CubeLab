import { faces, stickers, turn, type Face } from '@/core/cube';
import { solveCFOP } from '@/core/solver';
import { canonicalCenters, locateCubie } from './cubies';

export type YellowCrossShape = 'dot' | 'L' | 'line' | 'cross' | 'other';
export type OcllCase = 'oriented' | 'sune' | 'antisune' | 'h' | 'pi' | 't' | 'l' | 'u';

const FACE_SET = new Set<string>(Object.keys(faces));

const U_EDGE = { UL: 1, UB: 3, UF: 5, UR: 7 } as const;
const D_EDGE = {
  DF: { d: 14, side: 39, color: 'F' as Face },
  DR: { d: 16, side: 19, color: 'R' as Face },
  DB: { d: 12, side: 48, color: 'B' as Face },
  DL: { d: 10, side: 28, color: 'L' as Face },
};

const CORNER_TWISTS = [
  { u: 0, a: 33 },
  { u: 2, a: 35 },
  { u: 6, a: 24 },
  { u: 8, a: 26 },
];

function cornerTwist(state: string, corner: { u: number; a: number }) {
  if (state[corner.u] === 'U' || state[corner.u] === 'D') return 0;
  if (state[corner.a] === 'U' || state[corner.a] === 'D') return 1;
  return 2;
}

export function isValidCube(state: string) {
  if (typeof state !== 'string' || state.length !== 54) return false;
  if ([...state].some(color => !FACE_SET.has(color))) return false;
  for (const face of Object.keys(faces) as Face[]) {
    if ([...state].filter(color => color === face).length !== 9) return false;
  }
  if (!canonicalCenters(state)) return false;
  try {
    return solveCFOP(state).at(-1)?.state === stickers.map(sticker => sticker.c).join('');
  } catch {
    return false;
  }
}

export function whiteDaisy(state: string) {
  return state[U_EDGE.UL] === 'D' && state[U_EDGE.UB] === 'D' && state[U_EDGE.UF] === 'D' && state[U_EDGE.UR] === 'D';
}

const WHITE_EDGES = [
  ['D', 'F'],
  ['D', 'R'],
  ['D', 'B'],
  ['D', 'L'],
] as const;

export function whiteEdgeUp(state: string, colors: readonly string[]) {
  const cubie = locateCubie(state, colors);
  if (!cubie || cubie.slot.kind !== 'edge' || cubie.slot.position[1] !== 1) return false;
  const upIndex = cubie.slot.indices.find(index => index < 9);
  return upIndex !== undefined && state[upIndex] === 'D';
}

export function whitePetalIds(state: string) {
  return WHITE_EDGES.filter(colors => whiteEdgeUp(state, colors)).map(colors => colors.join(''));
}

export function flowerCaseReached(state: string, target: readonly string[], initial: string) {
  if (!whiteEdgeUp(state, target)) return false;
  const kept = whitePetalIds(initial);
  const now = new Set(whitePetalIds(state));
  return kept.every(id => now.has(id));
}

export function whiteCross(state: string) {
  return Object.values(D_EDGE).every(edge => state[edge.d] === 'D' && state[edge.side] === edge.color);
}

export function firstLayer(state: string) {
  if (state.slice(9, 18) !== 'DDDDDDDDD') return false;
  return (
    state[36] === 'F' &&
    state[39] === 'F' &&
    state[42] === 'F' &&
    state[18] === 'R' &&
    state[19] === 'R' &&
    state[20] === 'R' &&
    state[45] === 'B' &&
    state[48] === 'B' &&
    state[51] === 'B' &&
    state[27] === 'L' &&
    state[28] === 'L' &&
    state[29] === 'L'
  );
}

export function secondLayer(state: string) {
  return (
    firstLayer(state) &&
    state[37] === 'F' &&
    state[43] === 'F' &&
    state[21] === 'R' &&
    state[23] === 'R' &&
    state[46] === 'B' &&
    state[52] === 'B' &&
    state[30] === 'L' &&
    state[32] === 'L'
  );
}

export function yellowCross(state: string) {
  return state[U_EDGE.UL] === 'U' && state[U_EDGE.UB] === 'U' && state[U_EDGE.UF] === 'U' && state[U_EDGE.UR] === 'U';
}

export function yellowFace(state: string) {
  return state.slice(0, 9) === 'UUUUUUUUU';
}

export function yellowCornersPlaced(state: string) {
  return (
    state[38] === state[40] &&
    state[44] === state[40] &&
    state[26] === state[22] &&
    state[24] === state[22] &&
    state[53] === state[49] &&
    state[47] === state[49] &&
    state[33] === state[31] &&
    state[35] === state[31]
  );
}

export function solvedCube(state: string) {
  return stickers.every((sticker, index) => state[index] === sticker.c);
}

export function middleEdgeReady(state: string) {
  const colors = [state[5], state[41]];
  return firstLayer(state) && !colors.includes('U') && !colors.includes('D') && state[41] === state[40];
}

export function frEdgePlaced(state: string) {
  return firstLayer(state) && state[43] === 'F' && state[23] === 'R';
}

export function flEdgePlaced(state: string) {
  return firstLayer(state) && state[37] === 'F' && state[32] === 'L';
}

export function middleEdgeExtracted(state: string) {
  const colors = [state[5], state[41]];
  return firstLayer(state) && !colors.includes('U') && !colors.includes('D');
}

export function targetEdgeExtracted(state: string, colors: readonly string[]) {
  if (!firstLayer(state)) return false;
  const cubie = locateCubie(state, colors);
  return Boolean(cubie && cubie.slot.kind === 'edge' && cubie.slot.position[1] === 1);
}

export function classifyYellowCross(state: string): YellowCrossShape {
  const edges = [state[U_EDGE.UL] === 'U', state[U_EDGE.UB] === 'U', state[U_EDGE.UF] === 'U', state[U_EDGE.UR] === 'U'];
  const count = edges.filter(Boolean).length;
  if (count === 0) return 'dot';
  if (count === 4) return 'cross';
  if (count === 2) {
    const line = (edges[2] && edges[1]) || (edges[0] && edges[3]);
    return line ? 'line' : 'L';
  }
  return 'other';
}

export function cornerTwists(state: string) {
  return CORNER_TWISTS.map(corner => cornerTwist(state, corner));
}

export function classifyOcll(state: string): OcllCase | null {
  if (!yellowCross(state)) return null;
  const twists = cornerTwists(state);
  const oriented = twists.filter(twist => twist === 0).length;
  if (oriented === 4) return 'oriented';
  const key = canonicalTwistKey(state);
  if (key === '0112') return 'sune';
  if (key === '0221') return 'antisune';
  if (key === '1111') return 'h';
  if (key === '1122') return 'pi';
  if (key === '0120') return 't';
  if (key === '0022') return 'l';
  if (key === '0011') return 'u';
  return null;
}

export function canonicalTwistKey(state: string) {
  let best = '';
  let current = state;
  for (let i = 0; i < 4; i++) {
    const key = cornerTwists(current).join('');
    if (!best || key < best) best = key;
    current = turn(current, 'U');
  }
  return best;
}

export function earlierLayerPredicates(lessonId: string) {
  if (lessonId.startsWith('2.')) return [firstLayer];
  if (lessonId.startsWith('3.')) return [firstLayer, secondLayer];
  if (lessonId === '1.2') return [];
  if (lessonId === '1.3') return [whiteCross];
  return [];
}
