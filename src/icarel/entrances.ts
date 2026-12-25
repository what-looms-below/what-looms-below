import { frontDoor, stairLanding, stairwell } from '../editor/level.ts';
import { rise, project, type Point } from './map.ts';
import type { Interior } from './decor.ts';

export const cellarHeight = 94;
export const stairPitch = cellarHeight / (stairwell.height * rise);

export function entrancePath(room: Interior | undefined, target: Point, angle: number, height: number) {
  const at = (x: number, y: number, z = 0) => project({ x, y }, z, angle);
  if (room === 'house' && target.x === frontDoor.x && target.y === frontDoor.y) {
    if (angle === 2 || angle === 3) {
      return [at(9.36, 5.2), at(9.36, 5.2, 2.35), at(9.36, 6.8, 2.35), at(9.36, 6.8)];
    }
    return [at(8.57, 5.24), at(9.52, 5.24), at(9.52, 6.76), at(8.57, 6.76)];
  }
  if (room && target.x === stairLanding.x + 1 && target.y === stairLanding.y) {
    const l = stairwell.x - .5, r = l + stairwell.width;
    const end = stairwell.height - .5;
    // The full-height flight hides its treads from behind. Mark the landing there.
    if (room === 'cellar' && (angle === 1 || angle === 2)) {
      return [at(l, end), at(r, end), at(r, end + .9), at(l, end + .9)];
    }
    const top = room === 'cellar' ? stairwell.height * stairPitch : 0;
    return [at(l, end), at(r, end), at(r, -.5, top), at(l, -.5, top)];
  }
  return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y]) =>
    at(target.x + x * .58, target.y + y * .58, height));
}

export function outline(ctx: CanvasRenderingContext2D, points: Point[]) {
  ctx.save();
  ctx.beginPath();
  for (const point of points) ctx.lineTo(point.x, point.y);
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#123442';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = '#87ffdc';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}
