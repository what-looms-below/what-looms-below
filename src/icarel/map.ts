export interface Point { x: number; y: number }
export const start = { x: 12, y: 9 };
export const views = ['Southwest', 'Southeast', 'Northeast', 'Northwest'];
export const halfWidth = 28;
export const halfHeight = 14;
export const rise = 28;

export function turn({ x, y }: Point, angle: number): Point {
  switch ((angle % 4 + 4) % 4) {
    case 1: return { x: -y, y: x };
    case 2: return { x: -x, y: -y };
    case 3: return { x: y, y: -x };
    default: return { x, y };
  }
}

export function project(point: Point, height: number, angle: number) {
  const { x, y } = turn(point, angle);
  return { x: (x - y) * halfWidth, y: (x + y) * halfHeight - height * rise, depth: x + y };
}

export function behindPier(boat: Point, angle: number) {
  const end = { x: 9.5, y: -5 };
  return project(boat, -1, angle).depth < project(end, 0, angle).depth;
}

export function movement(horizontal: number, vertical: number, angle: number) {
  // Two keys follow a diamond edge, so a single chord traverses stairs or the pier.
  const x = vertical + horizontal;
  const y = vertical - horizontal;
  const length = Math.hypot(x, y) || 1;
  return turn({ x: x / length, y: y / length }, -angle);
}

export const furniture = {
  table: { width: 78, radius: .61, cell: 0 },
  chair: { width: 56, radius: .3, cell: 1 },
  chairBack: { width: 56, radius: .3, cell: 2 },
  chest: { width: 73, radius: .55, cell: 3 },
  bin: { width: 85, radius: .68, cell: 5 },
  dresser: { width: 72, radius: .72, cell: 2 },
  workbench: { width: 89, radius: .96, cell: 0 },
  wreck: { width: 110, radius: .99, cell: 6 },
  coconut: { width: 47, radius: .12, cell: 8 },
  crab: { width: 26, radius: 0, cell: 1 },
};
export function isFurniture(kind: Kind): kind is keyof typeof furniture {
  return Object.hasOwn(furniture, kind);
}

export function dimensions(kind: Kind) {
  const { width, radius } = isFurniture(kind) ? furniture[kind] : props.find(prop => prop.kind === kind)!;
  return { width, radius };
}

export type Kind = keyof typeof furniture | 'hall' | 'house' | 'stall' | 'well' | 'crates' | 'banana' | 'palm' | 'bush' | 'tree' | 'boat';
export interface Prop extends Point { kind: Kind; width: number; radius: number }
export const props: readonly Prop[] = [
  { kind: 'hall', x: 2, y: 7, width: 184, radius: 1.45 },
  { kind: 'house', x: 6, y: 3, width: 145, radius: 1.15 },
  { kind: 'well', x: 8.6, y: 10.5, width: 77, radius: .77 },
  { kind: 'stall', x: 12, y: 2, width: 110, radius: 1 },
  { kind: 'crates', x: 13.7, y: 2.4, width: 57, radius: .55 },
  { kind: 'boat', x: 9.5, y: -6.5, width: 94, radius: 0 },
  ...[8, 10, 12, 14].map(x => ({ kind: 'banana' as const, x, y: 13, width: 99, radius: .47 })),
  ...[2, 4, 6].map(x => ({ kind: 'palm' as const, x, y: 12, width: 112, radius: .5 })),
  ...[1, 3].map(x => ({ kind: 'tree' as const, x, y: 2, width: 122, radius: .65 })),
  ...[[1, 5], [3, 5], [7, 1], [6, 5], [15, 5], [15, 10], [4, 10]].map(([x, y]) =>
    ({ kind: 'bush' as const, x, y, width: 48, radius: .4 })),
];

export function tile(x: number, y: number) {
  if (y < 0 && y >= -5 && (x === 9 || x === 10)) return { surface: 'pier', z: 0 };
  if (x < 0 || y < 0 || x > 15 || y > 14) return undefined;
  if (x <= 4) return { surface: y >= 6 && y <= 8 ? 'sand' : 'grass', z: 2 };
  if (x === 8 && y >= 3 && y <= 4) return { surface: 'stairs', z: .5 };
  if (x <= 7 && y >= 6 && y <= 8) return { surface: 'stairs', z: (7.5 - x) * 2 / 3 };
  if (x <= 7 && y <= 5) return { surface: 'grass', z: 1 };
  return { surface: y >= 13 || x === 15 || (y === 0 && (x < 9 || x > 10)) ? 'grass' : 'sand', z: 0 };
}

export function elevation({ x, y }: Point) {
  const ground = tile(Math.round(x), Math.round(y));
  if (ground?.surface !== 'stairs') return ground?.z ?? -1;
  return x >= 7.5 ? 8.5 - x : (7.5 - x) * 2 / 3;
}

export function allowed(from: Point, to: Point) {
  const z = elevation(to);
  if (z < 0 || Math.abs(z - elevation(from)) > .12) return false;
  return !props.some(prop => prop.radius && Math.abs(prop.x - to.x) < prop.radius + .18
    && Math.abs(prop.y - to.y) < prop.radius + .18);
}

export function walk(position: Point, velocity: Point, distance: number, canMove = allowed) {
  // Small axis-separated steps slide along walls and cannot skip a cliff on slow frames.
  const steps = Math.ceil(distance / .08);
  let result = position;
  for (let i = 0; i < steps; i++) {
    for (const axis of ['x', 'y'] as const) {
      const next = { ...result, [axis]: result[axis] + velocity[axis] * distance / steps };
      if (canMove(result, next)) result = next;
    }
  }
  return result;
}
