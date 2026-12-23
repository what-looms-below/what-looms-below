import { blank, compile, type SceneLink } from '../editor/level.ts';
import type { Project } from '../editor/project.ts';
import { chief, nearby } from './dialogue.ts';
import { allowed, elevation, start, type Point } from './map.ts';

export const bins = [
  { x: 1, y: 1 }, { x: 3, y: 1 }, { x: 5, y: 1 }, { x: 8, y: 1 },
  { x: 1, y: 4 }, { x: 1, y: 6 }, { x: 4, y: 7 }, { x: 7, y: 8 },
];
const storage = blank(10, 10, 'Coconut Storage');
storage.spawn = { x: 8, y: 5 };
storage.links = [{ x: 9, y: 5, to: 0 }];
storage.objects = bins.map(point => ({ ...point, kind: 'crates' }));
const entrance: SceneLink = { x: chief.x, y: chief.y, to: 1 };

export function locationAt(index: number, project?: Project) {
  const level = project ? project.scenes[index] : index === 1 ? storage : undefined;
  const world = level && compile(level);
  const links = level ? level.links ?? [] : [entrance];
  const height = world?.elevation ?? elevation;
  return {
    name: level?.name ?? 'Icarel',
    indoor: level === storage,
    spawn: level?.spawn ?? start,
    npcs: world?.npcs ?? [chief],
    world, links, height,
    canMove: world?.allowed ?? ((from: Point, to: Point) => allowed(from, to) &&
      Math.hypot(to.x - chief.x, to.y - chief.y) >= .75),
    destination(link: SceneLink) {
      return project ? project.scenes[link.to].name : link.to === 1 ? storage.name : 'Icarel';
    },
    exit(player: Point, unlocked: boolean) {
      if (!level && !unlocked) return;
      return nearby(links, player, height, level ? 1.15 : 1.8);
    },
  };
}

export type Location = ReturnType<typeof locationAt>;
