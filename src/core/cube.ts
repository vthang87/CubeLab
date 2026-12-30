export type Face = 'U' | 'D' | 'R' | 'L' | 'F' | 'B';
export type Vec3 = [number, number, number];
export type Sticker = { p: Vec3; n: Vec3; c: Face };
export type StageName = 'cross' | 'f2l' | 'oll' | 'pll';
export type CaseEntry = { state: string; alg: string; id?: string; name?: string; stage?: string };

export const faces: Record<Face, [number, number]> = {
  U: [1, 1],
  D: [1, -1],
  R: [0, 1],
  L: [0, -1],
  F: [2, 1],
  B: [2, -1],
};

export const palette: Record<Face, string> = {
  U: '#fbd849',
  D: '#f7f7f3',
  R: '#ed4c53',
  L: '#ff893d',
  F: '#22b887',
  B: '#367ce9',
};

export const stickers: Sticker[] = [];
for (const [f, [axis, sign]] of Object.entries(faces) as [Face, [number, number]][]) {
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const p: Vec3 = [0, 0, 0];
    const n: Vec3 = [0, 0, 0];
    p[axis] = sign;
    n[axis] = sign;
    const j = [0, 1, 2].filter(x => x !== axis);
    p[j[0]] = a;
    p[j[1]] = b;
    stickers.push({ p, n, c: f });
  }
}

export const id = (p: number[], n: number[]) => p.join(',') + '|' + n.join(',');
export const idx = new Map(stickers.map((s, i) => [id(s.p, s.n), i]));
export const solved = stickers.map(s => s.c).join('');

export const rotation = (v: number[], a: number, d: number): Vec3 => {
  const [x, y, z] = v;
  return a === 0 ? [x, -d * z, d * y] : a === 1 ? [d * z, y, -d * x] : [-d * y, d * x, z];
};

export const moves: Record<string, number[]> = {};
for (const [f, [axis, sign]] of Object.entries(faces) as [Face, [number, number]][]) {
  for (const suffix of ['', "'", '2']) {
    const count = suffix === '2' ? 2 : 1;
    const d = suffix === "'" ? sign : -sign;
    moves[f + suffix] = stickers.map(({ p, n }, i) => {
      if (p[axis] !== sign) return i;
      let rp: number[] = p;
      let rn: number[] = n;
      for (let t = 0; t < count; t++) {
        rp = rotation(rp, axis, d);
        rn = rotation(rn, axis, d);
      }
      return idx.get(id(rp, rn))!;
    });
  }
}

export function turn(state: string, m: string) {
  const r = state.split('');
  moves[m].forEach((to, from) => {
    r[to] = state[from];
  });
  return r.join('');
}

export function seq(s: string) {
  return s.trim().split(/\s+/).filter(Boolean);
}

export function apply(state: string, alg: string | string[]) {
  for (const m of Array.isArray(alg) ? alg : seq(alg)) state = turn(state, m);
  return state;
}

export function inverse(alg: string | string[]) {
  return (Array.isArray(alg) ? alg : seq(alg)).slice().reverse().map(m => (m.endsWith('2') ? m : m.endsWith("'") ? m[0] : m + "'"));
}

export function val(m: string) {
  return m.endsWith('2') ? 2 : m.endsWith("'") ? 3 : 1;
}

export function simplify(alg: string[]) {
  const o: string[] = [];
  for (const m of alg) {
    const p = o.at(-1);
    if (p && p[0] === m[0]) {
      o.pop();
      const k = (val(p) + val(m)) % 4;
      if (k) o.push(m[0] + ['', '', '2', "'"][k]);
    } else o.push(m);
  }
  return o;
}

export function stageOK(s: string, stage: StageName) {
  return stickers.every((t, i) =>
    stage === 'cross'
      ? t.p[1] === -1 && Math.abs(t.p[0]) + Math.abs(t.p[2]) <= 1
        ? s[i] === t.c
        : true
      : stage === 'f2l'
        ? t.p[1] < 1
          ? s[i] === t.c
          : true
        : stage === 'oll'
          ? t.p[1] < 1 || t.n[1] === 1
            ? s[i] === t.c
            : true
          : s[i] === t.c,
  );
}

export function canonical(s: string, key: (state: string) => string) {
  const a: string[] = [];
  for (let i = 0; i < 4; i++) {
    a.push(key(s));
    s = turn(s, 'U');
  }
  return a.sort()[0];
}

export const okey = (s: string) => Array.from(s).map(c => (c === 'U' ? '1' : '0')).join('');
export const ring: Face[] = ['F', 'R', 'B', 'L'];
export const pkey = (s: string) => {
  const a: string[] = [];
  for (let i = 0; i < 4; i++)
    a.push(
      Array.from(s)
        .map((c, j) => (stickers[j].p[1] === 1 ? (ring.includes(c as Face) ? ring[(ring.indexOf(c as Face) + i) % 4] : c) : '-'))
        .join(''),
    );
  return a.sort()[0];
};

export const cornerIndices = stickers.map((t, i) => (t.p.join(',') === '1,-1,1' ? i : -1)).filter(i => i >= 0);

export function pairkey(s: string) {
  const found: Record<string, [string, string][]> = {};
  for (let i = 0; i < 54; i++) {
    const t = stickers[i],
      p = t.p.join(',');
    (found[p] ??= []).push([s[i], t.n.join(',')]);
  }
  const k: string[] = [];
  for (const [p, list] of Object.entries(found)) {
    const colors = list
      .map(x => x[0])
      .sort()
      .join('');
    if (colors === 'DFR' || colors === 'FR') k.push(colors + ':' + p + ':' + list.sort().map(x => x.join('=')).join(';'));
  }
  return k.sort().join('|');
}

export function enumerate(
  gens: string[][],
  key: (state: string) => string,
  canonicalKey: (state: string) => string,
  condition: (state: string) => boolean,
  max = 10000,
) {
  const queue = [{ state: solved, alg: [] as string[] }];
  const seen = new Set([key(solved)]);
  const out = new Map<string, { state: string; alg: string[] }>();
  for (let i = 0; i < queue.length && i < max; i++) {
    const cur = queue[i];
    const k = canonicalKey(cur.state);
    if (condition(cur.state) && !out.has(k)) out.set(k, cur);
    for (const g of gens) {
      const state = apply(cur.state, g);
      const kk = key(state);
      if (!seen.has(kk)) {
        seen.add(kk);
        queue.push({ state, alg: simplify([...cur.alg, ...g]) });
      }
    }
  }
  return [...out.values()].map(c => ({ state: c.state, alg: inverse(c.alg).join(' ') }));
}

export const macros = (arr: string[]) => arr.flatMap(a => [seq(a), inverse(a)]);

export const f2 = () =>
  enumerate(
    macros(["U", "R U R'", "R U' R'", "F' U F", "F' U' F"]),
    pairkey,
    s => canonical(s, pairkey),
    s => pairkey(s) !== pairkey(solved) && canonical(s, pairkey) !== canonical(solved, pairkey),
  );

export const oll = () =>
  enumerate(
    macros(["U", "R U R' U R U2 R'", "F R U R' U' F'", "R U2 R' U' R U' R'", "F U R U' R' F'"]),
    okey,
    s => canonical(s, okey),
    s => !stageOK(s, 'oll'),
  );

export const pll = () =>
  enumerate(
    macros(["U", "R U R' U' R' F R2 U' R' U' R U R' F'", "R U' R U R U R U' R' U' R2", "R' U L' U2 R U' R' U2 R L"]),
    s => s,
    s => canonical(s, pkey),
    s => canonical(s, pkey) !== canonical(solved, pkey),
  );
