import { halfHeight, halfWidth, project, turn, type Point } from '../icarel/map.ts';
import { maxSize } from './level.ts';

// Freeze the original scale while dragging. The map fits the viewport again on release.
export function resizeGrid(width: number, height: number, scale: Point, angle?: number) {
  function offset(x: number, y: number) {
    const point = angle === undefined ? { x, y } : project({ x, y }, 0, angle);
    return { x: point.x * scale.x, y: point.y * scale.y };
  }
  function dimensions(dx: number, dy: number) {
    const x = dx / scale.x, y = dy / scale.y;
    const change = angle === undefined ? { x, y } : turn({
      x: (y / halfHeight + x / halfWidth) / 2,
      y: (y / halfHeight - x / halfWidth) / 2,
    }, -angle);
    const clamp = (n: number) => Math.min(maxSize, Math.max(1, Math.round(n)));
    return { width: clamp(width + change.x), height: clamp(height + change.y) };
  }
  return { offset, dimensions };
}
