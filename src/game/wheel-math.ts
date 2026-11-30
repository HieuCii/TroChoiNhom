export const TAU = Math.PI * 2;

export function modTau(angle: number): number {
  return ((angle % TAU) + TAU) % TAU;
}

/** Index of the slice centered under the top pointer. */
export function indexAtRotation(rotation: number, count: number): number {
  if (count <= 0) return 0;
  const seg = TAU / count;
  const start0 = -Math.PI / 2 - seg / 2;
  const localPointer = -Math.PI / 2 - rotation;
  const delta = modTau(localPointer - start0);
  return Math.min(count - 1, Math.floor(delta / seg));
}

/** Absolute rotation that lands `index` under the pointer after at least `turns` spins. */
export function targetRotation(
  current: number,
  index: number,
  count: number,
  turns: number,
): number {
  const seg = TAU / Math.max(1, count);
  const desired = modTau(-index * seg);
  const delta = modTau(desired - modTau(current));
  return current + delta + Math.max(1, turns) * TAU;
}

/** Equal odds, never the same person twice in a row when there is a choice. */
export function pickIndex(count: number, last: number | null, rng: () => number): number {
  if (count <= 1) return 0;
  let index = Math.floor(rng() * count);
  if (index >= count) index = count - 1;
  if (last != null && last >= 0 && last < count && index === last) {
    const hop = 1 + Math.floor(rng() * (count - 1));
    index = (index + hop) % count;
  }
  return index;
}

/** Slice color indexes with no two neighbors (including wrap) sharing a color. */
export function colorIndexes(count: number, paletteSize: number): number[] {
  const size = Math.max(2, paletteSize);
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    let color = i % size;
    if (i > 0 && color === out[i - 1]) color = (color + 1) % size;
    out.push(color);
  }
  if (count > 1 && out[0] === out[count - 1]) {
    const prev = out[count - 2] ?? 0;
    let color = (out[count - 1]! + 1) % size;
    if (color === prev || color === out[0]) color = (color + 1) % size;
    if (color === prev) color = (prev + 2) % size;
    out[count - 1] = color;
  }
  return out;
}
