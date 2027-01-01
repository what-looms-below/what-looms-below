import { project } from '../icarel/map.ts';

// The scribe sheets show the desk on the right in both rows. The preacher's
// rear view faces the opposite way. All three residents face world +Y.
export function residentView(angle: number, priest: boolean) {
  const facing = project({ x: 0, y: 1 }, 0, angle);
  const rear = facing.y < 0;
  const sourceFacesLeft = priest && rear;
  return { rear, mirror: (facing.x < 0) !== sourceFacesLeft };
}

export function moonView(angle: number) {
  const tips = project({ x: 1, y: 0 }, 0, angle);
  return { right: Math.sign(tips.x), down: Math.sign(tips.y) };
}

// These positions also define the collision footprints. The case extends
// six plan units into the room, with clearance for the hero's feet.
export const shelfDepth = 6;
export const bookcases = [
  { x: 0, y: 29, size: 44, index: 0 },
  { x: 100, y: 24, size: 34, index: 1 },
  ...[0, 100].map(x => ({ x, y: 85, size: 17, index: x ? 0 : 2 })),
  { x: 21, y: 0, size: 28, index: 1 },
  { x: 79, y: 0, size: 28, index: 0 },
  { x: 25, y: 100, size: 36, index: 2 },
  { x: 75, y: 100, size: 36, index: 1 },
];

export function besideBookcase(x: number, y: number) {
  return bookcases.some(shelf => {
    const side = shelf.x === 0 || shelf.x === 100;
    const dx = Math.abs(x - shelf.x);
    const dy = Math.abs(y - shelf.y);
    return (side ? dx : dy) < shelfDepth + 4 && (side ? dy : dx) < shelf.size / 2 + 1;
  });
}
