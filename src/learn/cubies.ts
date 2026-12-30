import { stickers, type Face, type Vec3 } from '@/core/cube';

export type CubieKind = 'center' | 'edge' | 'corner';

export type CubieSlot = {
  id: string;
  kind: CubieKind;
  position: Vec3;
  indices: number[];
};

export type LocatedCubie = {
  slot: CubieSlot;
  colors: Face[];
  id: string;
};

const FACE_ORDER: Face[] = ['U', 'D', 'R', 'L', 'F', 'B'];

function positionKey(p: Vec3) {
  return p.join(',');
}

function kindOf(indices: number[]): CubieKind {
  if (indices.length === 1) return 'center';
  if (indices.length === 2) return 'edge';
  return 'corner';
}

function buildSlots(): CubieSlot[] {
  const groups = new Map<string, number[]>();
  stickers.forEach((sticker, index) => {
    const key = positionKey(sticker.p);
    const list = groups.get(key);
    if (list) list.push(index);
    else groups.set(key, [index]);
  });
  return [...groups.entries()].map(([id, indices]) => ({
    id,
    kind: kindOf(indices),
    position: id.split(',').map(Number) as Vec3,
    indices,
  }));
}

export const cubieSlots: CubieSlot[] = buildSlots();

export const cubieSlotById = new Map(cubieSlots.map(slot => [slot.id, slot]));

export function cubieId(colors: readonly string[]) {
  return [...colors].sort().join('');
}

export function readCubie(state: string, slot: CubieSlot): LocatedCubie {
  const colors = slot.indices.map(index => state[index] as Face);
  return { slot, colors, id: cubieId(colors) };
}

export function locateCubie(state: string, colors: readonly string[]): LocatedCubie | null {
  const id = cubieId(colors);
  for (const slot of cubieSlots) {
    if (slot.kind === 'center') continue;
    const cubie = readCubie(state, slot);
    if (cubie.id === id) return cubie;
  }
  return null;
}

export function cubieAt(state: string, slotId: string): LocatedCubie | null {
  const slot = cubieSlotById.get(slotId);
  return slot ? readCubie(state, slot) : null;
}

export function trackCubie(states: string[], colors: readonly string[]) {
  return states.map(state => locateCubie(state, colors));
}

export function solvedCubieId(slot: CubieSlot) {
  return cubieId(slot.indices.map(index => stickers[index].c));
}

export function canonicalCenters(state: string) {
  return cubieSlots
    .filter(slot => slot.kind === 'center')
    .every(slot => state[slot.indices[0]] === stickers[slot.indices[0]].c);
}

export function allCubieIds(state: string) {
  return cubieSlots.filter(slot => slot.kind !== 'center').map(slot => readCubie(state, slot).id);
}

export function expectedCubieIds() {
  return cubieSlots.filter(slot => slot.kind !== 'center').map(solvedCubieId);
}

export function faceOrder() {
  return FACE_ORDER.slice();
}
