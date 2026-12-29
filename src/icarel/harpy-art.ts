import type { Motion } from './battle-motion.ts';
import { project, type Point } from './map.ts';

export const harpyFrameSize = 64;
export const harpyFrames = 4;

// The two rows contain aligned idle and flight loops. Movement completes one
// wingbeat per tile; idle runs independently, including while other actors act.
export function harpyPose(time: number, motion?: Pick<Motion, 'kind' | 'progress'>, grounded = false) {
  const flying = motion?.kind === 'walk' || motion?.kind === 'jump';
  const phase = flying ? motion.progress : time * 1.5;
  const fraction = phase - Math.floor(phase);
  return {
    row: flying && !grounded ? 1 : 0,
    frame: grounded ? 0 : Math.floor(fraction * harpyFrames),
    lift: grounded ? 0 : 14 + Math.round(3 * Math.sin(fraction * Math.PI * 2)),
  };
}

export function drawHarpy(ctx: CanvasRenderingContext2D, atlas: HTMLImageElement, point: Point,
  time: number, angle: number, motion?: Motion, grounded = false, prone = false) {
  const { row, frame, lift } = harpyPose(time, motion, grounded);
  ctx.save();
  ctx.translate(Math.round(point.x), Math.round(point.y));
  ctx.fillStyle = '#381e4366';
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(0, -lift);
  if (prone) { ctx.translate(0, -18); ctx.rotate(Math.PI); ctx.translate(0, 18); }
  const travel = motion?.kind === 'walk' || motion?.kind === 'jump';
  const dx = travel ? project({ x: motion.to.x - motion.from.x, y: motion.to.y - motion.from.y }, 0, angle).x : 0;
  if (dx ? dx > 0 : angle % 2) ctx.scale(-1, 1);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(atlas, frame * harpyFrameSize, row * harpyFrameSize, harpyFrameSize, harpyFrameSize,
    -34, -66, 68, 68);
  ctx.restore();
}
