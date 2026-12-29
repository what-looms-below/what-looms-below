import type { Point } from './map.ts';

export const coverObjects = {
  crate: { name: 'Crate', cover: 2, frame: 0 },
  barrel: { name: 'Barrel', cover: 5, frame: 1 },
  pillar: { name: 'Pillar', cover: 'total', frame: 2 },
} as const;
export type CoverObject = Point & { kind: keyof typeof coverObjects };
export type Cover = 0 | 2 | 5 | 'total';
export const coverLabel = { 0: '', 2: 'Half cover (+2)', 5: 'Three-quarters cover (+5)', total: 'Total cover' };

// Trace between tile centers. A corner touch alone doesn't cross a tile.
function intervenes(from: Point, to: Point, tile: Point) {
  const dx = to.x - from.x, dy = to.y - from.y;
  const x = tile.x - from.x, y = tile.y - from.y;
  if ((!x && !y) || (x === dx && y === dy)) return false;
  if (x * (x - dx) > 0 || y * (y - dy) > 0) return false;
  // The line intersects the open unit square when its projection onto the
  // line's normal is within half the projected width of the square.
  return 2 * Math.abs(x * dy - y * dx) < Math.abs(dx) + Math.abs(dy);
}

export function coverBetween(from: Point, to: Point, objects: readonly CoverObject[],
  creatures: readonly { position: Point }[]): Cover {
  let best: Cover = 0;
  for (const object of objects) {
    if (!intervenes(from, to, object)) continue;
    const degree = coverObjects[object.kind].cover;
    if (degree === 'total') return degree;
    if (degree > best) best = degree;
  }
  return best || (creatures.some(actor => intervenes(from, to, actor.position)) ? 2 : 0);
}
