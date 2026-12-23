import { compile, contains, maxSize, validate, type Level, type Rect } from './level.ts';

export function resizeLevel(level: Level, width: number, height: number) {
  if (![width, height].every(n => Number.isInteger(n) && n >= 1 && n <= maxSize)) {
    throw new Error('Use 1–500 tiles per side.');
  }
  const bounds = { x: 0, y: 0, width, height };
  function crop<T extends Rect>(rect: T) {
    return { ...rect, width: Math.min(rect.width, width - rect.x), height: Math.min(rect.height, height - rect.y) };
  }
  const areas = level.areas.filter(area => contains(bounds, area)).map(crop).filter(area => {
    if (area.surface !== 'stairs') return true;
    const length = ['up', 'down'].includes(area.uphill) ? area.height : area.width;
    return length >= area.high - area.low;
  });
  const walls = level.walls.filter(wall => contains(bounds, wall)).map(crop);
  const objects = level.objects.filter(object => contains(bounds, object));
  const next = { ...level, width, height, areas, walls, objects };
  const changes: string[] = [];
  if (level.links) {
    next.links = level.links.filter(link => contains(bounds, link));
    const count = level.links.length - next.links.length;
    if (count) changes.push('Scene links removed: ' + count);
  }
  if (level.npcs) {
    next.npcs = level.npcs.filter(npc => contains(bounds, npc));
    const count = level.npcs.length - next.npcs.length;
    if (count) changes.push('NPCs removed: ' + count);
  }
  const removed = level.objects.length - objects.length;
  if (removed) changes.push('Objects removed: ' + removed);
  const lost = level.areas.length - areas.length + level.walls.length - walls.length;
  if (lost) changes.push('Areas or walls removed: ' + lost);
  if (!contains(bounds, level.spawn)) {
    const world = compile(next);
    let distance = Infinity;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const d = Math.hypot(level.spawn.x - x, level.spawn.y - y);
        if (d < distance && !world.blocked({ x, y })) {
          next.spawn = { x, y };
          distance = d;
        }
      }
    }
    if (!Number.isFinite(distance)) throw new Error('No clear spawn tile remains. Clear a tile or choose a larger size.');
    changes.push('Spawn moves to X ' + next.spawn.x + ', Y ' + next.spawn.y);
  }
  return { level: validate(next), changes };
}
