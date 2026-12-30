import { apply, inverse, solved, stageOK } from '@/core/cube';
import {
  ANTISUNE,
  LEFT_INSERT,
  OCLL_H,
  OCLL_PI,
  RIGHT_INSERT,
  SEXY,
  SUNE,
  UA_PERM,
  YELLOW_CROSS_ALG,
  type CaseStep,
  type LearnCase,
} from './data';
import {
  classifyYellowCross,
  earlierLayerPredicates,
  firstLayer,
  flEdgePlaced,
  frEdgePlaced,
  middleEdgeExtracted,
  middleEdgeReady,
  secondLayer,
  solvedCube,
  whiteCross,
  whiteDaisy,
  yellowCornersPlaced,
  yellowCross,
  yellowFace,
  type YellowCrossShape,
} from './predicates';

export const CORNER_CYCLE = "R' F R' B2 R F' R' B2 R2";
export const UB_PERM = "R2 U R U R' U' R' U' R' U R'";
export type { CaseStep, LearnCase };
export { ANTISUNE, LEFT_INSERT, OCLL_H, OCLL_PI, RIGHT_INSERT, SEXY, SUNE, UA_PERM, YELLOW_CROSS_ALG };

const AUF = ['', 'U', 'U2', "U'"] as const;

export type LessonPredicate = (state: string) => boolean;

export type HintLevel = 1 | 2 | 3;

export const lessonGoals: Record<string, LessonPredicate> = {
  '1.1': whiteDaisy,
  '1.2': whiteCross,
  '1.3': firstLayer,
  '2.1': middleEdgeReady,
  '2.2': frEdgePlaced,
  '2.3': flEdgePlaced,
  '2.4': middleEdgeExtracted,
  '2.5': secondLayer,
  '3.1': state => secondLayer(state) && yellowCross(state),
  '3.2': state => secondLayer(state) && yellowFace(state),
  '3.3': state => secondLayer(state) && yellowFace(state) && yellowCornersPlaced(state),
  '3.4': solvedCube,
};

export function classify(state: string): YellowCrossShape {
  return classifyYellowCross(state);
}

export function applyMoves(state: string, moves: string) {
  return moves.trim() ? apply(state, moves) : state;
}

function applyStep(state: string, states: string[], moves: string[], alg: string) {
  if (!alg.trim()) return state;
  const next = apply(state, alg);
  states.push(next);
  moves.push(alg);
  return next;
}

export function executeCase(learnCase: LearnCase, start = learnCase.initial) {
  let state = start;
  const states = [state];
  const moves: string[] = [];
  const goal = lessonGoals[learnCase.lessonId];

  if (learnCase.setupMoves) state = applyStep(state, states, moves, learnCase.setupMoves);

  if (learnCase.procedure === 'repeat-corner') {
    const limit = learnCase.maxRepeats ?? 5;
    let repeats = 0;
    for (let i = 0; i < limit && goal && !goal(state); i++) {
      state = applyStep(state, states, moves, SEXY);
      repeats++;
    }
    return { state, states, moves: moves.join(' '), repeats };
  }

  if (learnCase.procedure === 'sune') {
    const solvedRun = solveOcll(state);
    for (const chunk of solvedRun.moves) state = applyStep(state, states, moves, chunk);
    return { state, states, moves: moves.join(' '), repeats: solvedRun.repeats };
  }

  if (learnCase.procedure === 'second-layer') {
    const solvedRun = solveSecondLayer(state);
    for (const chunk of solvedRun.moves) state = applyStep(state, states, moves, chunk);
    return { state, states, moves: moves.join(' '), repeats: solvedRun.repeats };
  }

  const steps = learnCase.steps.length
    ? learnCase.steps
    : Array.from({ length: Math.max(learnCase.iterations, 1) }, () => ({
        auf: learnCase.auf,
        formula: learnCase.formula,
      }));
  for (const step of steps) {
    state = applyStep(state, states, moves, step.auf);
    state = applyStep(state, states, moves, step.formula);
  }
  return { state, states, moves: moves.join(' '), repeats: learnCase.iterations };
}

export function caseSequence(learnCase: LearnCase) {
  return executeCase(learnCase).moves;
}

export function verifyCase(learnCase: LearnCase) {
  const goal = lessonGoals[learnCase.lessonId];
  if (!goal) return { ok: false, reason: 'missing-goal', final: learnCase.initial };
  const { state, moves } = executeCase(learnCase);
  if (!goal(state)) return { ok: false, reason: 'goal', final: state };
  for (const predicate of earlierLayerPredicates(learnCase.lessonId)) {
    if (!predicate(state)) return { ok: false, reason: 'earlier-layer', final: state };
  }
  const restored = moves ? apply(state, inverse(moves)) : state;
  if (restored !== learnCase.initial) return { ok: false, reason: 'inverse', final: state, restored };
  return { ok: true, reason: 'ok', final: state };
}

function yellowCrossHold(state: string) {
  const shape = classifyYellowCross(state);
  if (shape === 'dot' || shape === 'cross') return '';
  if (shape === 'L') {
    for (const auf of AUF) {
      const held = applyMoves(state, auf);
      if (held[1] === 'U' && held[3] === 'U' && held[5] !== 'U' && held[7] !== 'U') return auf;
    }
  }
  if (shape === 'line') {
    for (const auf of AUF) {
      const held = applyMoves(state, auf);
      if (held[1] === 'U' && held[7] === 'U' && held[3] !== 'U' && held[5] !== 'U') return auf;
    }
  }
  return '';
}

export function solveYellowCross(start: string) {
  let state = start;
  const moves: string[] = [];
  for (let i = 0; i < 4 && classifyYellowCross(state) !== 'cross'; i++) {
    const auf = yellowCrossHold(state);
    if (auf) {
      state = apply(state, auf);
      moves.push(auf);
    }
    state = apply(state, YELLOW_CROSS_ALG);
    moves.push(YELLOW_CROSS_ALG);
  }
  return { state, moves: moves.join(' '), ok: classifyYellowCross(state) === 'cross' && secondLayer(state) };
}

function yellowUpCount(state: string) {
  return [state[0], state[2], state[6], state[8]].filter(color => color === 'U').length;
}

function suneHold(state: string) {
  const ups = yellowUpCount(state);
  if (ups === 1) {
    return AUF.find(auf => applyMoves(state, auf)[2] === 'U') ?? '';
  }
  if (ups === 0) {
    return AUF.find(auf => applyMoves(state, auf)[35] === 'U') ?? '';
  }
  return (
    AUF.find(auf => {
      const held = applyMoves(state, auf);
      return held[2] !== 'U' && held[35] === 'U';
    }) ??
    AUF.find(auf => applyMoves(state, auf)[2] === 'U') ??
    ''
  );
}

function remapAlg(alg: string, map: Record<string, string>) {
  return alg
    .trim()
    .split(/\s+/)
    .map(token => (map[token[0]] ?? token[0]) + token.slice(1))
    .join(' ');
}

const HOLD_Y = { F: 'R', R: 'B', B: 'L', L: 'F', U: 'U', D: 'D' };
const HOLD_Y2 = { F: 'B', R: 'L', B: 'F', L: 'R', U: 'U', D: 'D' };
const HOLD_YP = { F: 'L', L: 'B', B: 'R', R: 'F', U: 'U', D: 'D' };

const SECOND_LAYER_INSERTS = [
  RIGHT_INSERT,
  LEFT_INSERT,
  remapAlg(RIGHT_INSERT, HOLD_Y),
  remapAlg(LEFT_INSERT, HOLD_Y),
  remapAlg(RIGHT_INSERT, HOLD_Y2),
  remapAlg(LEFT_INSERT, HOLD_Y2),
  remapAlg(RIGHT_INSERT, HOLD_YP),
  remapAlg(LEFT_INSERT, HOLD_YP),
];

const SECOND_LAYER_EXTRACTS = [
  inverse(RIGHT_INSERT).join(' '),
  inverse(LEFT_INSERT).join(' '),
  remapAlg(inverse(RIGHT_INSERT).join(' '), HOLD_Y),
  remapAlg(inverse(LEFT_INSERT).join(' '), HOLD_YP),
];

function placedMiddleEdges(state: string) {
  return [
    state[43] === 'F' && state[23] === 'R',
    state[37] === 'F' && state[32] === 'L',
    state[52] === 'B' && state[21] === 'R',
    state[46] === 'B' && state[30] === 'L',
  ].filter(Boolean).length;
}

export function solveSecondLayer(start: string) {
  let state = start;
  const moves: string[] = [];
  let repeats = 0;
  for (let i = 0; i < 16 && !secondLayer(state); i++) {
    const before = placedMiddleEdges(state);
    let inserted = false;
    for (const auf of AUF) {
      const held = applyMoves(state, auf);
      for (const alg of SECOND_LAYER_INSERTS) {
        const next = apply(held, alg);
        if (firstLayer(next) && placedMiddleEdges(next) > before) {
          if (auf) {
            state = apply(state, auf);
            moves.push(auf);
          }
          state = next;
          moves.push(alg);
          repeats++;
          inserted = true;
          break;
        }
      }
      if (inserted) break;
    }
    if (inserted) continue;
    const extract = SECOND_LAYER_EXTRACTS.find(alg => {
      const next = apply(state, alg);
      return firstLayer(next) && placedMiddleEdges(next) < before;
    });
    if (!extract) return { state, moves, repeats, ok: false };
    state = apply(state, extract);
    moves.push(extract);
    repeats++;
  }
  return { state, moves, repeats, ok: secondLayer(state) };
}

export function solveOcll(start: string) {
  let state = start;
  const moves: string[] = [];
  let repeats = 0;
  const limit = 6;
  for (let i = 0; i < limit && !yellowFace(state); i++) {
    const auf = suneHold(state);
    if (auf) {
      state = apply(state, auf);
      moves.push(auf);
    }
    state = apply(state, SUNE);
    moves.push(SUNE);
    repeats++;
  }
  return { state, moves, repeats, ok: yellowFace(state) && secondLayer(state) };
}

function headlights(state: string) {
  return [state[38] === state[44], state[26] === state[24], state[53] === state[47], state[33] === state[35]].filter(Boolean)
    .length;
}

function cornersMatch(state: string) {
  return yellowCornersPlaced(state);
}

const EDGE_SEQUENCES: Record<string, string> = {
  FRBL: '',
  LFBR: `${UA_PERM} ${UA_PERM}`,
  RLBF: UA_PERM,
  LRFB: `${UB_PERM} U ${UA_PERM} U'`,
  FLRB: `${UA_PERM} U ${UB_PERM} U'`,
  RFLB: `${UA_PERM} U' ${UA_PERM} U`,
  BFRL: `${UB_PERM} U2 ${UB_PERM} U2`,
  LBRF: `${UA_PERM} U2 ${UB_PERM} U2`,
  BLFR: `${UA_PERM} U ${UA_PERM} U'`,
  BRLF: `${UA_PERM} U2 ${UA_PERM} U2`,
  FBLR: `${UB_PERM} U' ${UA_PERM} U`,
  RBFL: `${UA_PERM} U' ${UB_PERM} U`,
};

export function solvePll(start: string) {
  let state = start;
  const moves: string[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < 10 && !cornersMatch(state); i++) {
    const aligned = AUF.find(auf => cornersMatch(applyMoves(state, auf)));
    if (aligned !== undefined) {
      if (aligned) {
        state = apply(state, aligned);
        moves.push(aligned);
      }
      break;
    }
    if (seen.has(state)) break;
    seen.add(state);
    const choice = AUF.find(auf => {
      const next = apply(applyMoves(state, auf), CORNER_CYCLE);
      return cornersMatch(next) || headlights(next) > headlights(state) || AUF.some(extra => cornersMatch(applyMoves(next, extra)));
    });
    const auf = choice ?? '';
    if (auf) {
      state = apply(state, auf);
      moves.push(auf);
    }
    state = apply(state, CORNER_CYCLE);
    moves.push(CORNER_CYCLE);
  }
  const aligned = AUF.find(auf => cornersMatch(applyMoves(state, auf)));
  if (aligned) {
    state = apply(state, aligned);
    moves.push(aligned);
  }
  if (!cornersMatch(state)) return { state, moves: moves.join(' '), ok: false };
  const signature = [state[41], state[25], state[50], state[34]].join('');
  const edgeSeq = EDGE_SEQUENCES[signature];
  if (edgeSeq === undefined) return { state, moves: moves.join(' '), ok: false };
  if (edgeSeq) {
    state = apply(state, edgeSeq);
    moves.push(edgeSeq);
  }
  return { state, moves: moves.join(' '), ok: state === solved };
}

export function hint(state: string, learnCase: LearnCase, level: HintLevel) {
  if (level === 1) return { cubie: learnCase.targetCubie ?? null, slot: null, move: null };
  if (level === 2) return { cubie: learnCase.targetCubie ?? null, slot: learnCase.targetSlot ?? null, move: null };
  const sequence = caseSequence(learnCase);
  if (state !== learnCase.initial) return { cubie: learnCase.targetCubie ?? null, slot: learnCase.targetSlot ?? null, move: null };
  const next = sequence.trim().split(/\s+/).filter(Boolean)[0] ?? null;
  return { cubie: learnCase.targetCubie ?? null, slot: learnCase.targetSlot ?? null, move: next };
}

export function enumerateF2lStates() {
  const generators = ['U', "R U R' U'", SUNE, UA_PERM, "R U R' U' R' F R2 U' R' U' R U R' F'", CORNER_CYCLE, YELLOW_CROSS_ALG];
  const queue = [solved];
  const seen = new Set([solved]);
  while (queue.length) {
    const current = queue.shift()!;
    for (const generator of generators) {
      const next = apply(current, generator);
      if (!seen.has(next) && stageOK(next, 'f2l')) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return [...seen];
}
