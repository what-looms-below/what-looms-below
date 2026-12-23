import type { Point } from '../icarel/map.ts';
import { contains, type Level, type Rect } from './level.ts';

export const viewSize = 32;

export function intersection(a: Rect, b: Rect): Rect | undefined {
  const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y);
  const width = Math.min(a.x + a.width, b.x + b.width) - x;
  const height = Math.min(a.y + a.height, b.y + b.height) - y;
  if (width > 0 && height > 0) return { x, y, width, height };
}

export function local<T extends Point>(point: T, view: Rect): T {
  return { ...point, x: point.x - view.x, y: point.y - view.y };
}

// Keep the full ramp length and origin, even when only part of it is visible.
export function visibleLevel(level: Level, view: Rect): Level {
  if (view.width === level.width && view.height === level.height) return level;
  return { ...level, width: view.width, height: view.height, spawn: local(level.spawn, view),
    links: level.links?.filter(link => contains(view, link)).map(link => local(link, view)),
    npcs: level.npcs?.filter(npc => contains(view, npc)).map(npc => local(npc, view)),
    areas: level.areas.filter(area => intersection(area, view)).map(area => local(area, view)),
    walls: level.walls.filter(wall => intersection(wall, view)).map(wall => local(wall, view)),
    objects: level.objects.filter(object => contains(view, object)).map(object => local(object, view)) };
}
