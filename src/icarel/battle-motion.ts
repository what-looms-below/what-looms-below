import type { Participant } from './battle.ts';
import type { Point } from './map.ts';

export interface Motion {
  kind: 'walk' | 'slash' | 'shoot';
  actor: Participant;
  from: Point;
  to: Point;
  progress: number;
}

// Logical movement is tile-based. Only the displayed feet travel between centers.
export function footPosition(motion: Motion) {
  const { from, to, progress, kind } = motion;
  const amount = kind === 'walk' ? progress : kind === 'shoot' ? 0 :
    progress < .25 ? -.1 * Math.sin(progress * Math.PI * 4) :
      .38 * Math.sin((progress - .25) * Math.PI / .75);
  return { x: from.x + (to.x - from.x) * amount, y: from.y + (to.y - from.y) * amount };
}

export function paintStrike(ctx: CanvasRenderingContext2D, motion: Motion, start: Point, end: Point) {
  const ranged = motion.kind === 'shoot';
  const t = (motion.progress - (ranged ? .58 : .3)) / (ranged ? .36 : .5);
  if (t <= 0 || t >= 1) return;
  const dx = end.x - start.x, dy = end.y - start.y;
  ctx.save();
  ctx.translate(start.x, start.y);
  ctx.rotate(Math.atan2(dy, dx));
  ctx.lineCap = 'round';
  if (ranged) {
    ctx.translate(Math.hypot(dx, dy) * t, 0);
    ctx.strokeStyle = '#fff3bb';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-17, 0);
    ctx.lineTo(0, 0);
    ctx.lineTo(-4, -3);
    ctx.moveTo(0, 0);
    ctx.lineTo(-4, 3);
    ctx.stroke();
  } else {
    ctx.translate(Math.hypot(dx, dy), 0);
    ctx.globalAlpha = Math.sin(t * Math.PI);
    const claw = !!motion.actor.home;
    ctx.strokeStyle = claw ? '#ffb17a' : '#fff3b3';
    ctx.lineWidth = claw ? 2 : 3;
    for (const offset of claw ? [-4, 0, 4] : [0]) {
      ctx.beginPath();
      ctx.arc(-14 + offset, 0, 18, -1.55 + t * 1.65, -1.45 + t * 3.2);
      ctx.stroke();
    }
  }
  ctx.restore();
}
