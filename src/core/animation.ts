/* Geometric turn animations. Each of the 26 visible cubies is a small solid.
   The same axis/direction convention as cube.ts drives both visuals and state. */
import { faces, id, idx, palette, stickers, type Face, type Vec3 } from './cube';

export type TurnTransform = { axis: number; sign: number; angle: number };

export function turnTransform(move: string | null | undefined, fraction: number): TurnTransform | null {
  if (!move) return null;
  const [axis, sign] = faces[move[0] as Face],
    dir = move.endsWith("'") ? sign : -sign;
  return { axis, sign, angle: dir * (move.endsWith('2') ? Math.PI : Math.PI / 2) * fraction };
}

export function rotateAngle(v: number[], axis: number, angle: number): Vec3 {
  const [x, y, z] = v,
    c = Math.cos(angle),
    s = Math.sin(angle);
  return axis === 0 ? [x, y * c - z * s, y * s + z * c] : axis === 1 ? [x * c + z * s, y, z * c - x * s] : [x * c - y * s, x * s + y * c, z];
}

export type CubieFace = {
  p: Vec3;
  n: Vec3;
  outer: Vec3[];
  inner: Vec3[] | null;
  colorIndex: number | undefined;
};

export const cubieGeometry: CubieFace[] = [];
for (let x = -1; x <= 1; x++)
  for (let y = -1; y <= 1; y++)
    for (let z = -1; z <= 1; z++) {
      if (x === 0 && y === 0 && z === 0) continue;
      const p: Vec3 = [x, y, z];
      for (let a = 0; a < 3; a++)
        for (const sign of [-1, 1]) {
          const n: Vec3 = [0, 0, 0];
          n[a] = sign;
          const axes = [0, 1, 2].filter(k => k !== a),
            colorIndex = p[a] === sign ? idx.get(id(p, n)) : undefined;
          const points = (half: number, depth: number): Vec3[] =>
            (
              [
                [-1, -1],
                [1, -1],
                [1, 1],
                [-1, 1],
              ] as [number, number][]
            ).map(([r, t]) => {
              const v = p.slice() as Vec3;
              v[a] += sign * depth;
              v[axes[0]] += r * half;
              v[axes[1]] += t * half;
              return v;
            });
          // Internal faces are dark plastic, visible between slices during a turn.
          cubieGeometry.push({ p, n, outer: points(0.487, 0.487), inner: colorIndex === undefined ? null : points(0.425, 0.489), colorIndex });
        }
    }

export type CanvasLike = {
  clientWidth: number;
  clientHeight: number;
  width: number;
  height: number;
  getContext: (id: '2d') => CanvasRenderingContext2D | null;
};

export function drawCubeAnimated(
  canvas: CanvasLike,
  state: string,
  yaw = 0.65,
  pitch = 0.48,
  move: string | null = null,
  fraction = 0,
  dpr = 1,
) {
  const w = canvas.clientWidth || 60,
    h = canvas.clientHeight || 60,
    ratio = Math.min(dpr || 1, 2);
  if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch),
    scale = Math.min(w, h) * (w > 100 ? 0.165 : 0.195),
    twist = turnTransform(move, fraction);
  const trans = ([x, y, z]: number[]) => {
    const a = x * cy - z * sy,
      b = x * sy + z * cy;
    return [a, y * cp - b * sp, y * sp + b * cp] as Vec3;
  };
  const proj = (v: number[]) => {
    const p = trans(v);
    return [w / 2 + p[0] * scale, h / 2 - p[1] * scale, p[2]] as Vec3;
  };
  const items: { outer: Vec3[]; inner: Vec3[] | undefined; depth: number; normal: Vec3; color: string | null }[] = [];
  for (const face of cubieGeometry) {
    const active = twist && face.p[twist.axis] === twist.sign;
    const tf = active ? (v: number[]) => rotateAngle(v, twist!.axis, twist!.angle) : (v: number[]) => v as Vec3;
    const normal = trans(tf(face.n));
    if (normal[2] <= 0.008) continue;
    const outer = face.outer.map(v => proj(tf(v))),
      inner = face.inner?.map(v => proj(tf(v)));
    items.push({
      outer,
      inner,
      depth: outer.reduce((sum, p) => sum + p[2], 0) / 4,
      normal,
      color: face.colorIndex === undefined ? null : palette[state[face.colorIndex] as Face],
    });
  }
  items.sort((a, b) => a.depth - b.depth);
  const path = (points: Vec3[]) => {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath();
  };
  for (const it of items) {
    path(it.outer);
    ctx.fillStyle = '#10191e';
    ctx.fill();
    if (it.inner && it.color) {
      path(it.inner);
      ctx.fillStyle = it.color;
      ctx.fill();
      path(it.inner);
      ctx.fillStyle = 'rgba(0,0,0,' + 0.075 * (1 - Math.max(0, it.normal[1])) + ')';
      ctx.fill();
    }
  }
}

export { stickers };
