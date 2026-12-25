import type { Point } from './map.ts';

export function walkCrab(ctx: CanvasRenderingContext2D, atlas: HTMLImageElement, feet: Point, stride: number) {
  ctx.save();
  ctx.translate(Math.round(feet.x), Math.round(feet.y));
  const lift = Math.abs(stride) % 2;
  for (const side of [-1, 1]) {
    for (let leg = 0; leg < 3; leg++) {
      const phase = stride * Math.PI / 2 + (leg + side * .5) * Math.PI;
      const spread = Math.round(Math.sin(phase) * 2);
      const toe = side * (11 + leg * 2) + spread;
      const knee = side * (9 + leg * 2) + spread;
      ctx.beginPath();
      ctx.moveTo(side * 5, -6 - lift);
      ctx.lineTo(knee, -7 - leg);
      ctx.lineTo(toe, -leg - Math.max(0, Math.round(Math.cos(phase) * 3)));
      ctx.lineJoin = 'round';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#351523';
      ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#c36430';
      ctx.stroke();
      ctx.fillStyle = '#ffae4c';
      ctx.fillRect(knee - 1, -8 - leg, 2, 1);
    }
  }
  // Keep the shell, eyes and pincers from the attack frame, omitting its static legs.
  const cell = atlas.height;
  ctx.translate(0, -lift);
  ctx.beginPath();
  ctx.rect(-16, -31, 32, 21);
  ctx.rect(-10, -10, 20, 11);
  ctx.clip();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(atlas, 2 * cell, 0, cell, cell, -16, -31, 32, 32);
  ctx.restore();
}
