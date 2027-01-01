import { besideBookcase } from './geometry.ts';
import type { Speaker } from '../icarel/dialogue.ts';
import { movement, walk, type Point } from '../icarel/map.ts';

export type Room = 'bedroom' | 'library' | 'stream' | 'cliff';
export type Resident = 'scribe' | 'copyist' | 'priest' | 'varkin';
export type Interaction = Point & ({ locked: true; name: string } | { to: Room } | (Speaker & { look: Resident }));
function resident(x: number, y: number, look: Resident, name: string, text: string): Interaction {
  return { x, y, look, name, lines: [{ text, replies: [] }] };
}
type Floor = [left: number, top: number, right: number, bottom: number];
export interface Scene {
  indoor?: boolean;
  speed: number;
  name: string;
  description: string;
  spawn: Point;
  arrivals: Partial<Record<Room, Point>>;
  scale: number;
  floor: Floor[];
  points: Interaction[];
}

// Interiors use a square plan. Outdoor anchors are percentages of the painted view.
const aspect = 16 / 9;
export function nearby(scene: Scene, player: Point) {
  let closest: Interaction | undefined;
  let range = scene.indoor ? 19 : 8;
  for (const point of scene.points) {
    const distance = Math.hypot(point.x - player.x, (point.y - player.y) / (scene.indoor ? 1 : aspect));
    if (distance < range) {
      range = distance;
      closest = point;
    }
  }
  return closest;
}

export function walkable(scene: Scene, point: Point) {
  // Keep the shrine steps solid while leaving a path past the offerings.
  if (scene === scenes.cliff && point.x < 26 && point.y < 72) return false;
  if (scene === scenes.library) {
    if (besideBookcase(point.x, point.y)) return false;
    // Leave room to pass on both sides of the moon and behind the pulpit.
    if (Math.hypot(point.x - 50, point.y - 50) < 10) return false;
    if (Math.abs(point.x - 50) < 10 && Math.abs(point.y - 21) < 10) return false;
    if (Math.abs(point.y - 39) < 12 && [23, 77].some(x => Math.abs(point.x - x) < 10)) return false;
  }
  return scene.floor.some(([left, top, right, bottom]) =>
    point.x >= left && point.x <= right && point.y >= top && point.y <= bottom);
}

export function move(scene: Scene, position: Point, x: number, y: number, seconds: number, angle = 0) {
  const magnitude = Math.hypot(x, y);
  if (!magnitude) return position;
  if (scene.indoor) {
    return walk(position, movement(x, y, angle), seconds * scene.speed, (_, next) => walkable(scene, next));
  }
  return walk(position, { x: x / magnitude, y: y * aspect / magnitude },
    seconds * scene.speed, (_, next) => walkable(scene, next));
}

export const scenes: Record<Room, Scene> = {
  bedroom: {
    name: 'Shared bedroom', scale: 2.6, speed: 42, indoor: true,
    description: 'Four hammocks and footlockers. The wooden door leads to the chapel. Rotate with A or E.',
    spawn: { x: 50, y: 68 }, arrivals: { library: { x: 50, y: 22 } },
    floor: [[33, 6, 67, 94], [9, 44, 91, 56]],
    points: [{ x: 50, y: 0, to: 'library' }],
  },
  library: {
    name: 'Chapel', scale: 2.6, speed: 42, indoor: true,
    description: 'A moon monument stands before the pulpit. The carved door behind Father Pomic is locked. A long-haired blond elf and another acolyte copy books below him. Rotate with A or E.',
    spawn: { x: 22, y: 65 },
    arrivals: { bedroom: { x: 22, y: 65 }, stream: { x: 78, y: 65 } },
    floor: [[10, 10, 90, 90], [6, 56, 94, 74], [39, 5, 61, 12]],
    points: [
      { x: 0, y: 65, to: 'bedroom' },
      { x: 100, y: 65, to: 'stream' },
      { x: 50, y: 0, locked: true, name: "Father Pomic's room" },
      resident(23, 39, 'scribe', 'Acolyte', 'Mind your sleeve! The ink on that page is still wet.'),
      resident(50, 21, 'priest', 'Father Pomic', 'The gnome lifts his hands. “When the moon wanes, do we say Vula, goddess of the moon, has left us? No, my students. Even a sliver of light can guide a boat home across the bay.”'),
      resident(77, 39, 'copyist', 'Acolyte', 'Looking for Varkin? Follow the stream up past the garden. He’ll be at the cliff.'),
    ],
  },
  stream: {
    name: 'Chapel garden', scale: 1.85, speed: 20,
    description: 'Chapel to the left, crops across the footbridge. Follow the stream up to the cliff.',
    spawn: { x: 27, y: 68 },
    arrivals: { library: { x: 27, y: 68 }, cliff: { x: 51, y: 25 } },
    floor: [
      [21, 54, 28, 62], [24, 59, 30, 75], [28, 71, 47, 77],
      [37, 68, 49, 80], [41, 39, 49, 73],
      [44, 32, 50, 45], [45, 16, 52, 36], [46, 8, 55, 20],
      [46, 49, 68, 54], [66, 29, 68, 54], [67, 41, 95, 43],
      [67, 49, 95, 51], [81, 28, 82, 57],
    ],
    points: [{ x: 23, y: 54, to: 'library' }, { x: 52, y: 9, to: 'cliff' }],
  },
  cliff: {
    name: 'Bay overlook', scale: 2.2, speed: 35,
    description: 'A shrine to Vula stands on the left. Your friend Varkin, a human acolyte, watches the islands beyond the jungle. Return down the path.',
    spawn: { x: 45, y: 81 }, arrivals: { stream: { x: 45, y: 81 } },
    floor: [[42, 84, 50, 98], [34, 79, 58, 89], [20, 68, 71, 80],
      [28, 65, 60, 72], [56, 66, 73, 72], [65, 63, 70, 69]],
    points: [
      { x: 45, y: 96, to: 'stream' },
      resident(63, 64, 'varkin', 'Varkin', 'There you are, {player}. See that little island out past the bay? When the sun hits the water just right, it looks like it’s floating. Come sit with me a while.'),
    ],
  },
};
