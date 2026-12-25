import { validDecorations, type Decorations, type Interior } from '../icarel/decor.ts';
import { looks, type Npc } from '../icarel/dialogue.ts';
import { dimensions, type Point, type Prop, type Kind } from '../icarel/map.ts';

export const maxSize = 500;
export const maxHeight = 4;
export const directions = ['left', 'right', 'up', 'down'] as const;
export type Direction = typeof directions[number];
export type ObjectKind = Exclude<Kind, 'boat'>;
export const catalog = {
  table: 'Table', chair: 'Chair', chairBack: 'Chair (reverse)', chest: 'Chest',
  bin: 'Coconut bin', dresser: 'Wine dresser', workbench: 'Coconut workbench', wreck: 'Broken boat', coconut: 'Coconut', crab: 'Coconut crab',
  stall: 'Market stall', hall: 'Sun hall', house: 'House', well: 'Well', crates: 'Crates',
  palm: 'Palm', banana: 'Banana tree', bush: 'Bush', tree: 'Tree',
} satisfies Record<ObjectKind, string>;

export type Surface = 'grass' | 'sand' | 'pier';
export type Brush = { surface: Surface; z: number } | { kind: ObjectKind };

export interface Rect extends Point { width: number; height: number }
export type Area = Rect & (
  { surface: Surface; z: number } |
  { surface: 'stairs'; low: number; high: number; uphill: Direction }
);
export interface SceneLink extends Point { to: number }
export const stairLanding = { x: 8, y: 3 };
export const frontDoor = { x: 9, y: 6 };
export const stairwell = { x: 8, y: 0, width: 2, height: 3 };
export interface Level {
  interior?: Interior;
  decorations?: Decorations;
  links?: SceneLink[];
  version: 1;
  name: string;
  width: number;
  height: number;
  spawn: Point;
  npcs?: Npc[];
  areas: Area[];
  walls: Rect[];
  objects: (Point & { kind: ObjectKind })[];
}

export function blank(width: number, height: number, name: string): Level {
  return { version: 1, name, width, height, spawn: { x: 0, y: 0 }, areas: [], walls: [], objects: [] };
}

export function example(): Level {
  const level = blank(16, 12, 'Sun market');
  level.spawn = { x: 12, y: 8 };
  level.areas = [
    { x: 0, y: 0, width: 5, height: 12, surface: 'grass', z: 2 },
    { x: 0, y: 5, width: 5, height: 3, surface: 'sand', z: 2 },
    { x: 5, y: 5, width: 3, height: 3, surface: 'stairs', low: 0, high: 2, uphill: 'left' },
    { x: 8, y: 0, width: 8, height: 1, surface: 'grass', z: 0 },
  ];
  level.objects = [
    { x: 2, y: 6, kind: 'hall' }, { x: 12, y: 2, kind: 'stall' },
    { x: 14, y: 2, kind: 'crates' }, { x: 9, y: 9, kind: 'well' },
    { x: 1, y: 1, kind: 'palm' }, { x: 3, y: 1, kind: 'tree' },
  ];
  level.walls = [{ x: 14, y: 5, width: 1, height: 4 }];
  return level;
}

export function contains(rect: Rect, point: Point) {
  return point.x >= rect.x && point.x < rect.x + rect.width
    && point.y >= rect.y && point.y < rect.y + rect.height;
}

function slope(area: Extract<Area, { surface: 'stairs' }>) {
  const vertical = area.uphill === 'up' || area.uphill === 'down';
  const sign = area.uphill === 'up' || area.uphill === 'left' ? -1 : 1;
  const rate = sign * (area.high - area.low) / (vertical ? area.height : area.width);
  return { vertical, rate };
}

export interface Cell { surface: string; z: number; vertical?: boolean; rate?: number }

export function compile(level: Level) {
  const { width, height } = level;
  // Resolve only the cells visited by the camera. Later areas cover earlier ones.
  const cells = new Map<number, Cell>();
  const sand = { surface: 'sand', z: 0 };
  function resolve(x: number, y: number): Cell {
    for (let i = level.areas.length - 1; i >= 0; i--) {
      const area = level.areas[i];
      if (!contains(area, { x, y })) continue;
      if (area.surface !== 'stairs') return { surface: area.surface, z: area.z };
      const { vertical, rate } = slope(area);
      const offset = (vertical ? y - area.y : x - area.x) + .5;
      const z = (rate > 0 ? area.low : area.high) + rate * offset;
      return { surface: 'stairs', z, rate, vertical };
    }
    return sand;
  }
  function tile(x: number, y: number): Cell | undefined {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const key = y * width + x;
    if (!cells.has(key)) cells.set(key, resolve(x, y));
    return cells.get(key);
  }
  function elevation(point: Point) {
    const x = Math.round(point.x), y = Math.round(point.y);
    const cell = tile(x, y);
    if (!cell) return -1;
    return cell.z + (cell.rate ?? 0) * (cell.vertical ? point.y - y : point.x - x);
  }
  const objects: Prop[] = level.objects.map(object => {
    const { width, radius } = dimensions(object.kind);
    return { ...object, width, radius };
  });
  function obstructed(point: Point) {
    const rounded = { x: Math.round(point.x), y: Math.round(point.y) };
    return (!!level.interior && contains(stairwell, rounded)) || level.walls.some(wall => contains(wall, rounded)) ||
      objects.some(prop => prop.radius > 0 && Math.abs(prop.x - point.x) < prop.radius + .18 &&
        Math.abs(prop.y - point.y) < prop.radius + .18);
  }
  const npcs = level.npcs ?? [];
  function blocked(point: Point) {
    return obstructed(point) || npcs.some(npc => Math.hypot(npc.x - point.x, npc.y - point.y) < .75);
  }
  function allowed(from: Point, to: Point) {
    const z = elevation(to);
    return z >= 0 && Math.abs(z - elevation(from)) <= .12 && !blocked(to);
  }
  return { width, height, tile, elevation, objects, npcs, obstructed, blocked, allowed };
}
export type World = ReturnType<typeof compile>;

function requireValid(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function integer(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}

function validateDialogue(npc: Npc) {
  const filled = (text: unknown) => typeof text === 'string' && text.trim();
  requireValid(filled(npc.name) && typeof npc.look === 'string' && Object.hasOwn(looks, npc.look),
    'Choose a name and appearance.');
  requireValid(Array.isArray(npc.lines) && npc.lines.length, 'Add a greeting.');
  const valid = (index: unknown) => integer(index, 0, npc.lines.length - 1);
  for (const line of npc.lines) {
    requireValid(filled(line?.text) && Array.isArray(line.replies), 'Enter dialogue for each line.');
    for (const reply of line.replies) {
      requireValid(filled(reply?.label) && (reply.next === null || valid(reply.next)) &&
        (reply.revisit === undefined || valid(reply.revisit)) &&
        (reply.disabled === undefined || typeof reply.disabled === 'boolean'), 'Invalid reply or destination.');
    }
  }
}

// Validate edits and JSON at the same boundary, before allocating the tile grid.
export function validate(value: unknown): Level {
  const level = value as Level;
  requireValid(level?.version === 1, 'Expected a version 1 level file.');
  requireValid(typeof level.name === 'string' && level.name.trim() && level.name.length <= 80,
    'Enter a level name of 1–80 characters.');
  const { width, height } = level;
  requireValid(integer(width, 1, maxSize) && integer(height, 1, maxSize), 'Use 1–500 tiles per side.');
  function checkPoint(point: Point) {
    requireValid(integer(point?.x, 0, width - 1) && integer(point.y, 0, height - 1), 'Position outside the level.');
  }
  function checkRect(rect: Rect) {
    checkPoint(rect);
    requireValid(integer(rect.width, 1, width - rect.x) && integer(rect.height, 1, height - rect.y),
      'Rectangle outside the level.');
  }
  if (level.interior !== undefined) {
    requireValid(level.interior === 'house' || level.interior === 'cellar', 'Unknown room.');
    requireValid(width === 10 && height === 10 && level.areas?.length === 0,
      'The house and cellar use fixed 10×10 floors. Edit objects, walls and links instead.');
  }
  requireValid(level.decorations === undefined || (level.interior && validDecorations(level.interior, level.decorations)),
    'Invalid wall decorations for this room.');
  checkPoint(level.spawn);
  for (const list of [level.areas, level.objects, level.walls]) {
    requireValid(Array.isArray(list) && list.length <= 1024, 'Expected arrays of up to 1024 areas, walls and objects each.');
  }
  level.walls.forEach(checkRect);
  for (const area of level.areas) {
    checkRect(area);
    if (area.surface === 'stairs') {
      requireValid(directions.includes(area.uphill) && integer(area.low, 0, maxHeight)
        && integer(area.high, area.low + 1, maxHeight), 'Choose a higher ramp end (up to 4).');
      requireValid(Math.abs(slope(area).rate) <= 1, 'Extend the ramp by at least one tile per height step.');
    } else {
      requireValid(['sand', 'grass', 'pier'].includes(area.surface) && integer(area.z, 0, maxHeight),
        'Choose a surface and a height from 0 to 4.');
    }
  }
  const occupied = new Set<number>();
  for (const object of level.objects) {
    checkPoint(object);
    requireValid(!level.interior || !contains(stairwell, object), 'Keep the stairwell clear.');
    const index = object.y * width + object.x;
    requireValid(typeof object.kind === 'string' && Object.hasOwn(catalog, object.kind), 'Unknown object.');
    requireValid(!occupied.has(index), 'There is already an object here.');
    occupied.add(index);
  }
  requireValid(level.npcs === undefined || (Array.isArray(level.npcs) && level.npcs.length <= 1024),
    'Expected up to 1024 NPCs.');
  const world = compile(level);
  for (const npc of world.npcs) {
    checkPoint(npc);
    const index = npc.y * width + npc.x;
    requireValid(!occupied.has(index) && !world.obstructed(npc), 'Place NPCs on separate, clear tiles.');
    occupied.add(index);
    validateDialogue(npc);
  }
  requireValid(level.links === undefined || (Array.isArray(level.links) && level.links.length <= 1024),
    'Expected up to 1024 scene links.');
  for (const link of level.links ?? []) {
    checkPoint(link);
    const index = link.y * width + link.x;
    requireValid(Number.isSafeInteger(link.to) && link.to >= 0, 'Invalid scene destination.');
    requireValid(!occupied.has(index) && !world.blocked(link), 'Place scene links on separate, clear tiles.');
    occupied.add(index);
  }
  requireValid(!world.blocked(level.spawn), 'Keep the spawn clear of walls and objects. Move it first.');
  return level;
}
