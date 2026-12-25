import rooms from './chiefs-house.json' with { type: 'json' };
import { compile, frontDoor, stairLanding, type SceneLink } from '../editor/level.ts';
import { readProject, type Project } from '../editor/project.ts';
import { chief, nearby } from './dialogue.ts';
import { allowed, elevation, start, type Point } from './map.ts';

// The editor project contains only the two interiors. Reserve game index 0 for Icarel.
const interiors = readProject(rooms).scenes.map(scene => ({
  ...scene, links: scene.links!.map(link => ({ ...link, to: link.to + 1 })),
}));
interiors[0].links.push({ ...frontDoor, to: 0 });
const doorstep = { x: 7.4, y: 3.55 };
const entrance: SceneLink = { ...doorstep, to: 1 };

export function locationAt(index: number, project?: Project) {
  const level = project ? project.scenes[index] : interiors[index - 1];
  const world = level ? compile(level) : undefined;
  // Runtime-only village destinations keep the return house even in merged projects.
  const sceneCount = project?.scenes.length ?? 0;
  const links = level ? [...(level.links ?? [])] : [{ ...entrance, to: project ? index - sceneCount : 1 }];
  if (project && level?.interior === 'house' && !world!.blocked(frontDoor) &&
      !links.some(link => link.x === frontDoor.x && link.y === frontDoor.y)) {
    links.push({ ...frontDoor, to: sceneCount + index });
  }
  const height = world?.elevation ?? elevation;
  return {
    name: level?.name ?? 'Icarel',
    decorations: level?.decorations,
    indoor: !!level?.interior,
    interior: level?.interior,
    spawn: level?.spawn ?? start,
    npcs: world?.npcs ?? [chief],
    world, links, height,
    markedLinks: links.filter(link => {
      if (!level) return false;
      if (!level.interior) return true;
      if (link.x === stairLanding.x + 1 && link.y === stairLanding.y) return false;
      return level.interior !== 'house' || link.x !== frontDoor.x || link.y !== frontDoor.y;
    }),
    arrival(from: 'house' | 'cellar' | undefined, outside: Point) {
      if (project) return level?.spawn ?? doorstep;
      if (!level) return outside;
      return from === 'cellar' ? stairLanding : level.spawn;
    },
    canMove: world?.allowed ?? ((from: Point, to: Point) => allowed(from, to) &&
      Math.hypot(to.x - chief.x, to.y - chief.y) >= .75),
    destination(link: SceneLink) {
      return project ? project.scenes[link.to]?.name ?? 'Icarel' : interiors[link.to - 1]?.name ?? 'Icarel';
    },
    exit(player: Point, unlocked: boolean) {
      if (!level && !project && !unlocked) return;
      return nearby(links, player, height, level ? 1.15 : 1.8);
    },
  };
}

export type Location = ReturnType<typeof locationAt>;
