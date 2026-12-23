import { halfHeight, halfWidth, turn, type Point } from '../icarel/map.ts';
import type { Rect } from './level.ts';

interface Size { width: number; height: number }
export interface Camera extends Size {
  center: Point;
  angle?: number;
  scale: number;
}

export function fitCamera(map: Size, screen: Size, angle?: number): Camera {
  const diagonal = map.width + map.height;
  const iso = angle !== undefined;
  const width = iso ? diagonal + 5 : map.width;
  const height = iso ? diagonal / 2 + 11 : map.height;
  const scale = Math.max(.01, Math.min(iso ? 64 : 80, (screen.width - 64) / width, (screen.height - 72) / height));
  const center = { x: (map.width - 1) / 2, y: (map.height - 1) / 2 };
  // Leave headroom for raised land and buildings.
  const shift = iso ? turn({ x: -3, y: -3 }, -angle) : { x: 0, y: 0 };
  return { ...screen, angle, scale, center: { x: center.x + shift.x, y: center.y + shift.y } };
}

export function projectTile(camera: Camera, point: Point): Point {
  const { center, angle, scale, width, height } = camera;
  const delta = { x: point.x - center.x, y: point.y - center.y };
  const { x, y } = turn(delta, angle ?? 0);
  return { x: width / 2 + scale * (angle === undefined ? x : x - y),
    y: height / 2 + scale * (angle === undefined ? y : (x + y) * halfHeight / halfWidth) };
}

export function unproject(camera: Camera, point: Point): Point {
  const { center, angle, scale } = camera;
  const x = (point.x - camera.width / 2) / scale;
  const y = (point.y - camera.height / 2) / scale;
  const delta = angle === undefined ? { x, y } :
    turn({ x: (x + y * halfWidth / halfHeight) / 2, y: (y * halfWidth / halfHeight - x) / 2 }, -angle);
  return { x: center.x + delta.x, y: center.y + delta.y };
}

export function navigate(camera: Camera, from: Point, to: Point, scale: number): Camera {
  const before = unproject(camera, from);
  const after = unproject({ ...camera, scale }, to);
  return { ...camera, scale, center: {
    x: camera.center.x + before.x - after.x, y: camera.center.y + before.y - after.y,
  } };
}

const cacheBlock = 8;
const cacheMargin = 10;

// Pick one detail level per zoom so dragging past an edge never changes the artwork.
export function useOverview(camera: Camera, level: Size) {
  const { angle, scale, width, height } = camera;
  const span = (width / 2 + height) / scale + 2 * (cacheBlock + cacheMargin);
  const columns = Math.min(level.width, angle === undefined ? width / scale + 4 : span);
  const rows = Math.min(level.height, angle === undefined ? height / scale + 4 : span);
  return columns > 72 || rows > 72;
}

export function visibleBounds(camera: Camera, level: Size): Rect {
  const { width, height } = camera;
  const points = [{ x: 0, y: 0 }, { x: width, y: 0 }, { x: 0, y: height }, { x: width, y: height }]
    .map(p => unproject(camera, p));
  // Snap the cached region to blocks so panning doesn't rebuild it on every pixel.
  const block = camera.angle === undefined ? 1 : cacheBlock;
  const margin = camera.angle === undefined ? 1 : cacheMargin;
  function bounds(axis: 'x' | 'y', max: number) {
    const values = points.map(p => p[axis]);
    const start = Math.max(0, Math.min(max - 1, Math.floor((Math.min(...values) - margin) / block) * block));
    const end = Math.min(max, Math.ceil((Math.max(...values) + margin) / block) * block);
    return { start, length: Math.max(1, end - start) };
  }
  const x = bounds('x', level.width), y = bounds('y', level.height);
  return { x: x.start, y: y.start, width: x.length, height: y.length };
}
