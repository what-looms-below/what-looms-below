import { halfWidth, halfHeight, turn, type Point } from './icarel/map.ts';

export const size = 64;
export const inside = (p: Point) => p.x >= 0 && p.x < size && p.y >= 0 && p.y < size;

// Keep multiple crossings near the starting party and scatter others across the room.
const patches = [
  [3, 5], [6, 3], [7, 8], [2, 10], [12, 5], [16, 16], [25, 9], [36, 5],
  [49, 12], [57, 7], [5, 23], [24, 21], [40, 19], [55, 27], [13, 30],
  [30, 31], [44, 35], [6, 42], [20, 40], [33, 45], [53, 44], [11, 55],
  [26, 56], [41, 54], [57, 58],
];
export const rocks = patches.flatMap(([x, y], i) => {
  const shape = i % 2 ? [[0, 0], [1, 0], [1, 1], [2, 0]] : [[0, 0], [1, 0], [0, 1]];
  return shape.map(([dx, dy]) => ({ x: x + dx, y: y + dy }));
});
const rockyTiles = new Set(rocks.map(p => p.y * size + p.x));
export const isRocky = (p: Point) => inside(p) && rockyTiles.has(p.y * size + p.x);

export function unproject(x: number, y: number, angle: number) {
  const horizontal = x / halfWidth, vertical = y / halfHeight;
  return turn({ x: (vertical + horizontal) / 2, y: (vertical - horizontal) / 2 }, -angle);
}

export function clampPoint(p: Point) {
  const clamp = (n: number) => Math.max(0, Math.min(size - 1, n));
  return { x: clamp(p.x), y: clamp(p.y) };
}
