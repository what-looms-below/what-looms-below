import { coverBetween, type CoverObject } from './cover.ts';
import type { Point } from './map.ts';

export type Light = 'bright' | 'dim' | 'dark';
export type Lighting = (tile: Point) => Light;
export const hideDC = 15;

// Fixed pools of darkness with a dim fringe. The caster and creature lights
// are applied separately by the battle so the preview follows moving sources.
export const arenaLight: Lighting = ({ x, y }) => {
  const across = Math.abs(x % 14 - 9), down = Math.abs(y % 14 - 6);
  const gap = Math.min(Math.hypot(across, down), Math.hypot(x % 14 - 3, y % 14 - 10));
  return gap <= 1.5 ? 'dark' : gap <= 3 ? 'dim' : 'bright';
};

export function cellarLight(width: number, height: number): Lighting {
  return ({ x, y }) => {
    const gap = Math.min(Math.hypot(x - width + 1, y - height + 1), Math.hypot(x, y));
    return gap <= 2 ? 'dark' : gap <= 3.5 ? 'dim' : 'bright';
  };
}

// A hiding creature can duck behind a barrel. For ordinary attacks it still
// provides three-quarters cover, unlike a solid pillar.
export function sightLine(from: Point, to: Point, objects: readonly CoverObject[], light: Light) {
  const cover = coverBetween(from, to, objects, []);
  if (cover === 'total' || cover === 5) return 'cover';
  if (light === 'dark') return 'dark';
  return 'seen';
}
