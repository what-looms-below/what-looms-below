import type { Point } from './map.ts';
import type { CoverObject } from './cover.ts';

export interface StoneGate {
  lever: Point;
  doorway: Point;
}

export function gateObstacles({ lever, doorway }: StoneGate, open: boolean): CoverObject[] {
  const { x, y } = doorway;
  const objects: CoverObject[] = [
    { ...lever, kind: 'crate' },
    { x, y: y - 1, kind: 'pillar' },
    { x, y: y + 1, kind: 'pillar' },
  ];
  if (!open) objects.push({ x, y, kind: 'pillar' });
  return objects;
}
