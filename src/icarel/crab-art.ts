import type { Motion } from './battle-motion.ts';
import type { Point } from './map.ts';

export function crabFrame(time: number, motion?: Pick<Motion,'kind' | 'progress'>, scuttle?: number) {
  if (motion?.kind === 'slash') {
    return motion.progress < .32 ? 4 : motion.progress < .76 ? 5 : 0;
  }
  const step = motion?.kind === 'walk' ? Math.floor(motion.progress * 8) : scuttle;
  if (step !== undefined && time) return [0,2,0,3][Math.abs(step) % 4];
  return time && Math.sin(time * 3) > .35 ? 1 : 0;
}

export function drawCrab(ctx: CanvasRenderingContext2D, atlas: HTMLImageElement, feet: Point,
  time: number, motion?: Motion, scuttle?: number) {
  const index = crabFrame(time,motion,scuttle);
  const cell = atlas.height;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(atlas,index*cell,0,cell,cell,Math.round(feet.x)-18,Math.round(feet.y)-35,36,36);
}
