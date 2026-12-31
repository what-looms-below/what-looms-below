import type { Motion } from './battle-motion.ts';
import { project, type Point } from './map.ts';

export const harpyFrameSize = 128;
export const harpyFrames = 4;

// The two rows contain aligned idle and flight loops. Movement completes one
// wingbeat per tile; idle runs independently, including while other actors act.
export function harpyPose(time: number, motion?: Pick<Motion, 'kind' | 'progress'>, grounded = false) {
  const flying = motion?.kind === 'walk' || motion?.kind === 'jump';
  if (!grounded && motion?.kind === 'slash') {
    const t = motion.progress;
    if (t < .25) return { row: 0, frame: 2, lift: 18 };
    if (t < .75) return { row: 1, frame: 3, lift: 5 };
    return { row: 0, frame: 1, lift: 12 };
  }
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
  const dx = motion ? project({ x: motion.to.x - motion.from.x, y: motion.to.y - motion.from.y }, 0, angle).x : 0;
  // The hover art faces left and the extended flight poses face right.
  const faceRight = dx ? dx > 0 : angle % 2 === 1;
  if (faceRight !== (row === 1)) ctx.scale(-1, 1);
  ctx.imageSmoothingEnabled = true;
  const column = row === 1 && frame === 3 && motion?.kind !== 'slash' ? 1 : frame;
  ctx.drawImage(atlas, column * harpyFrameSize, row * harpyFrameSize, harpyFrameSize, harpyFrameSize,
    -34, -66, 68, 68);
  ctx.restore();
}
