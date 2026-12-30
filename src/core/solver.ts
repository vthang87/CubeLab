import {
  apply,
  faces,
  macros,
  moves,
  okey,
  ring,
  simplify,
  solved,
  stageOK,
  stickers,
  type Face,
} from './cube';

export type SolutionPart = { name: string; alg: string; state: string };

const pieceGroups = [
  ...stickers
    .reduce((m, t, i) => {
      const k = t.p.join(',');
      (m.get(k) || m.set(k, []).get(k)!).push(i);
      return m;
    }, new Map<string, number[]>())
    .values(),
];
const pieceID = (s: string, g: number[]) => g.map(i => s[i]).sort().join('');
const allMoves = Object.keys(moves);
const edgeStickers = pieceGroups.filter(g => g.length === 2).flat();
const edgeIndex = new Map(edgeStickers.map((i, j) => [i, j]));
const crossGoalGroups = ring.map(f => pieceGroups.find(g => g.length === 2 && pieceID(solved, g) === ['D', f].sort().join(''))!);
const crossGoal = crossGoalGroups.map(g => edgeIndex.get(g.find(i => solved[i] === 'D')!)!);
const edgeMove = allMoves.map(m => edgeStickers.map(i => edgeIndex.get(moves[m][i])!));
const encodeCross = (v: number[]) => ((v[0] * 24 + v[1]) * 24 + v[2]) * 24 + v[3];
const decodeCross = (k: number) => [Math.floor(k / 13824), Math.floor(k / 576) % 24, Math.floor(k / 24) % 24, k % 24];
let crossDist: Uint8Array | null = null;

function prepareCross() {
  if (crossDist) return;
  crossDist = new Uint8Array(24 ** 4);
  crossDist.fill(255);
  const queue = new Int32Array(24 ** 4),
    g = encodeCross(crossGoal);
  let head = 0,
    tail = 1;
  queue[0] = g;
  crossDist[g] = 0;
  while (head < tail) {
    const k = queue[head++],
      p = decodeCross(k),
      d = crossDist[k] + 1;
    for (const t of edgeMove) {
      const u = encodeCross(p.map(x => t[x]));
      if (crossDist[u] === 255) {
        crossDist[u] = d;
        queue[tail++] = u;
      }
    }
  }
}

function getCross(s: string) {
  return ring.map(f => {
    const g = pieceGroups.find(g => g.length === 2 && pieceID(s, g) === ['D', f].sort().join(''))!;
    return edgeIndex.get(g.find(i => s[i] === 'D')!)!;
  });
}

export function solveCross(s: string) {
  prepareCross();
  let p = getCross(s),
    k = encodeCross(p),
    a: string[] = [];
  if (crossDist![k] === 255) throw Error('Không tìm được chữ thập hợp lệ.');
  while (crossDist![k] > 0) {
    const i = edgeMove.findIndex(t => crossDist![encodeCross(p.map(x => t[x]))] === crossDist![k] - 1);
    if (i < 0) throw Error('Lỗi trạng thái Cross.');
    a.push(allMoves[i]);
    p = p.map(x => edgeMove[i][x]);
    k = encodeCross(p);
  }
  return a;
}

const sideRotate = (a: string[], j: number) => a.map(m => (ring.includes(m[0] as Face) ? ring[(ring.indexOf(m[0] as Face) + j) % 4] + m.slice(1) : m));
const slotGenerators = ring.map((_, j) => macros(["R U R'", "R U' R'", "F' U F", "F' U' F"]).map(a => sideRotate(a, j)));
const slotGoals = ring.map((f, j) => {
  const r = ring[(j + 1) % 4];
  return [['D', f, r].sort().join(''), [f, r].sort().join('')];
});

function slotKey(s: string, j: number) {
  const ids = slotGoals[j];
  return ids
    .map(k => {
      const g = pieceGroups.find(g => pieceID(s, g) === k)!;
      return g.map(i => i + ':' + s[i]).join(',');
    })
    .join('|');
}

function searchMacros(state: string, gens: string[][], key: (s: string) => string, goal: (s: string) => boolean, limit = 3000) {
  if (goal(state)) return [];
  const q = [{ s: state, a: [] as string[] }],
    seen = new Set([key(state)]);
  for (let i = 0; i < q.length && i < limit; i++) {
    const { s, a } = q[i];
    for (const g of gens) {
      const n = apply(s, g),
        k = key(n);
      if (seen.has(k)) continue;
      const p = [...a, ...g];
      if (goal(n)) return simplify(p);
      seen.add(k);
      q.push({ s: n, a: p });
    }
  }
  throw Error('Không tìm được lời giải cho trạng thái này. Hãy kiểm tra màu và hướng quét từng mặt.');
}

export function validateColors(s: string) {
  if (typeof s !== 'string' || s.length !== 54 || [...s].some(x => !ring.includes(x as Face) && x !== 'U' && x !== 'D')) throw Error('Hãy nhập đủ 54 ô màu.');
  for (const f of Object.keys(faces)) if ([...s].filter(x => x === f).length !== 9) throw Error('Mỗi màu phải có đúng 9 ô. Kiểm tra lại màu đã quét.');
  for (const g of pieceGroups.filter(g => g.length === 1)) if (s[g[0]] !== solved[g[0]]) throw Error('Màu tâm không khớp.');
  const keys = pieceGroups.map(g => pieceID(s, g)).sort(),
    target = pieceGroups.map(g => pieceID(solved, g)).sort();
  if (keys.join('|') !== target.join('|')) throw Error('Có cạnh hoặc góc không tồn tại trên Rubik thật. Kiểm tra hướng mặt hoặc chỉnh lại màu.');
}

export function solveCFOP(initial: string) {
  validateColors(initial);
  let state = initial;
  const parts: SolutionPart[] = [];
  function part(name: string, alg: string[]) {
    state = apply(state, alg);
    parts.push({ name, alg: alg.join(' '), state });
  }
  part('Cross', solveCross(state));
  for (let j = 0; j < 4; j++) {
    const goal = slotKey(solved, j),
      gen = [...macros(['U']), ...slotGenerators.slice(j).flat()];
    part('F2L ' + (j + 1), searchMacros(state, gen, s => slotKey(s, j), s => slotKey(s, j) === goal));
  }
  if (!stageOK(state, 'f2l')) throw Error('Hai tầng đầu không hợp lệ.');
  part('OLL', searchMacros(state, macros(["U", "R U R' U R U2 R'", "F R U R' U' F'", "R U2 R' U' R U' R'", "F U R U' R' F'"]), okey, s => stageOK(s, 'oll')));
  part('PLL', searchMacros(state, macros(["U", "R U R' U' R' F R2 U' R' U' R U R' F'", "R U' R U R U R U' R' U' R2", "R' U L' U2 R U' R' U2 R L"]), s => s, s => s === solved));
  if (state !== solved) throw Error('Trạng thái không thể giải. Kiểm tra lại màu.');
  return parts;
}
